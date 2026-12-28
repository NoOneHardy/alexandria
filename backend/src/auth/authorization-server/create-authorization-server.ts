import type {webcrypto} from 'node:crypto'
import type {IncomingMessage} from 'node:http'
import {and, desc, eq, gt} from 'drizzle-orm'
import type {FastifyBaseLogger} from 'fastify'
import Provider, {
  errors,
  interactionPolicy,
  type KoaContextWithOIDC
} from 'oidc-provider'
import {z} from 'zod'
import {BROKEN_CONNECT_REQUEST_PAGE_PATH} from '@alexandria/common/broken-connect-request-page-path'
import type {ConnectResume} from '@alexandria/common/connect-resume-schema'
import {consentChoiceSchema} from '@alexandria/common/consent-choice-schema'
import type {Database} from '../../db/models/database.ts'
import {parsePath} from '../../shared/parse-path.ts'
import type {Auth} from '../models/auth.ts'
import {createOidcAdapter} from './create-oidc-adapter.ts'
import {describeBrokenConnectRequest} from './describe-broken-connect-request.ts'
import {describeReturnAddress} from './describe-return-address.ts'
import {dropImpliedClientScopes} from './drop-implied-client-scopes.ts'
import {InteractionNotFoundError} from './errors/interaction-not-found.error.ts'
import {InvalidAccessTokenError} from './errors/invalid-access-token.error.ts'
import {MCP_SCOPE} from './mcp-scope.ts'
import type {AuthorizationServer} from './models/authorization-server.ts'
import type {RawHttp} from './models/raw-http.ts'
import {REGISTRATION_PATH} from './registration-path.ts'
import {serializeBrokenConnectRequestCookie} from './serialize-broken-connect-request-cookie.ts'
import {oidcModels} from './tables/oidc-models.table.ts'

const UNNAMED_AGENT = 'Unnamed agent'

const MINUTE = 60
const DAY = 24 * 60 * MINUTE
const ACCESS_TOKEN_LIFETIME = 60 * MINUTE
const AUTHORIZATION_CODE_LIFETIME = 60
const REFRESH_TOKEN_LIFETIME = 30 * DAY
// A Grant outlives its refresh tokens: they are refused once it is gone, and
// saving it again doesn't extend it.
const GRANT_LIFETIME = 10 * 365 * DAY
const INTERACTION_LIFETIME = 10 * MINUTE
// oidc-provider's own browser session only carries an interaction; the web
// session says who is logged in.
const OIDC_SESSION_LIFETIME = 10 * MINUTE
// How long a tab left open still says what was answered. It changes nothing
// about the request itself, which is gone once it is answered.
const ANSWER_LIFETIME = DAY
const ANSWERED_CONNECT_REQUEST_MODEL = 'AnsweredConnectRequest'

const answeredConnectRequestSchema = z.object({
  answer: consentChoiceSchema,
  agentName: z.string().nullable(),
  accountId: z.string(),
  // The Grant that allowing this request created, which a later refusal of
  // the same request takes back.
  createdGrantId: z.string().nullable()
})

const missingResourceScopesSchema = z
  .record(z.string(), z.array(z.string()))
  .optional()

// Logs only these fields of a refused registration, never the whole body.
const loggedClientMetadataSchema = z
  .object({
    client_name: z.unknown(),
    redirect_uris: z.unknown(),
    grant_types: z.unknown(),
    scope: z.unknown()
  })
  .partial()

interface AuthorizationServerOptions {
  db: Database
  log: FastifyBaseLogger
  auth: Auth
  publicBaseUrl: string
  cookieSecret: string
  signingKey: webcrypto.JsonWebKey
  webSessionCookieName: string
}

export function createAuthorizationServer({
  db,
  log,
  auth,
  publicBaseUrl,
  cookieSecret,
  signingKey,
  webSessionCookieName
}: AuthorizationServerOptions): AuthorizationServer {
  const publicUrl = new URL(publicBaseUrl)
  const mcpResource = `${publicBaseUrl}/mcp`
  const answeredConnectRequests = createOidcAdapter(
    db,
    ANSWERED_CONNECT_REQUEST_MODEL
  )

  const policy = interactionPolicy.base()
  const loginChecks = policy.get('login')?.checks
  loginChecks?.add(
    new interactionPolicy.Check(
      'web_session_differs',
      'the web session is for another Account or gone',
      (ctx) =>
        findWebSessionAccountId(ctx) === ctx.oidc.session?.accountId
          ? interactionPolicy.Check.NO_NEED_TO_PROMPT
          : interactionPolicy.Check.REQUEST_PROMPT
    )
  )
  // oidc-provider always supports `openid`. The login checks run on every
  // authorization request, so refusing it here means no ID token is issued.
  loginChecks?.add(
    new interactionPolicy.Check(
      'openid_requested',
      'openid requested',
      (ctx) => {
        const scope = ctx.oidc.params?.['scope']
        if (typeof scope === 'string' && scope.split(' ').includes('openid')) {
          throw new errors.InvalidScope(
            'only the mcp scope is supported',
            'openid'
          )
        }
        return interactionPolicy.Check.NO_NEED_TO_PROMPT
      }
    )
  )

  function findWebSessionAccountId(
    ctx: KoaContextWithOIDC
  ): string | undefined {
    const token = ctx.cookies.get(webSessionCookieName, {signed: false})
    return auth.resumeWebSession(token)?.actor.accountId
  }

  function findGrantId(clientId: string, accountId: string): string | null {
    const row = db
      .select({id: oidcModels.id})
      .from(oidcModels)
      .where(
        and(
          eq(oidcModels.model, 'Grant'),
          eq(oidcModels.clientId, clientId),
          eq(oidcModels.accountId, accountId),
          gt(oidcModels.expiresAt, new Date())
        )
      )
      .orderBy(desc(oidcModels.expiresAt))
      .get()
    return row?.id ?? null
  }

  const provider = new Provider(publicBaseUrl, {
    adapter: (model: string) => createOidcAdapter(db, model),
    jwks: {keys: [signingKey]},
    cookies: {keys: [cookieSecret]},
    routes: {
      authorization: '/oauth/authorize',
      token: '/oauth/token',
      registration: REGISTRATION_PATH,
      revocation: '/oauth/revoke',
      jwks: '/oauth/jwks',
      end_session: '/oauth/logout',
      userinfo: '/oauth/userinfo',
      introspection: '/oauth/introspect',
      pushed_authorization_request: '/oauth/par',
      code_verification: '/oauth/device',
      device_authorization: '/oauth/device/auth',
      backchannel_authentication: '/oauth/backchannel',
      challenge: '/oauth/challenge'
    },
    // `mcp` is a scope of the /mcp resource only, never an OpenID scope.
    scopes: [],
    responseTypes: ['code'],
    pkce: {required: () => true},
    features: {
      devInteractions: {enabled: false},
      registration: {enabled: true, issueRegistrationAccessToken: false},
      revocation: {
        enabled: true,
        allowedPolicy: (_ctx, client, token) =>
          token.clientId === client.clientId
      },
      dPoP: {enabled: false},
      userinfo: {enabled: false},
      rpInitiatedLogout: {enabled: false},
      pushedAuthorizationRequests: {enabled: false},
      resourceIndicators: {
        enabled: true,
        defaultResource: () => mcpResource,
        useGrantedResource: () => true,
        getResourceServerInfo: (_ctx, resource) => {
          if (resource !== mcpResource) throw new errors.InvalidTarget()
          return {
            scope: MCP_SCOPE,
            accessTokenFormat: 'opaque',
            accessTokenTTL: ACCESS_TOKEN_LIFETIME
          }
        }
      }
    },
    clientDefaults: {
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none'
    },
    extraClientMetadata: {
      // Not a real property: its validator runs on every registration and
      // gives every client refresh tokens, whatever grant types it asked for.
      properties: ['alexandria_refresh_tokens'],
      validator(_ctx, key, _value, metadata) {
        const grantTypes = metadata.grant_types ?? ['authorization_code']
        if (
          key === 'alexandria_refresh_tokens' &&
          !grantTypes.includes('refresh_token')
        ) {
          metadata.grant_types = [...grantTypes, 'refresh_token']
        }
      }
    },
    issueRefreshToken: (_ctx, client) =>
      client.grantTypeAllowed('refresh_token'),
    rotateRefreshToken: true,
    expiresWithSession: () => false,
    ttl: {
      AccessToken: ACCESS_TOKEN_LIFETIME,
      AuthorizationCode: AUTHORIZATION_CODE_LIFETIME,
      // A number, not the default function, so every rotation gets a fresh 30
      // days.
      RefreshToken: REFRESH_TOKEN_LIFETIME,
      Grant: GRANT_LIFETIME,
      Interaction: INTERACTION_LIFETIME,
      Session: OIDC_SESSION_LIFETIME
    },
    interactions: {
      policy,
      url: async (_ctx, interaction) => {
        // Whoever logs in replaces the session the request started under, so
        // the request must not end together with that session.
        if (interaction.prompt.name === 'login') {
          interaction.session = undefined
          await interaction.persist()
        }
        return `/connect/${interaction.uid}`
      }
    },
    // A request that can't go back to the Agent ends on a page of the app. What
    // it shows travels in a cookie, never in the address, which anyone could
    // write.
    renderError: (ctx, out, error) => {
      if (isAskedByConnectPage(ctx)) {
        ctx.status = 'statusCode' in error ? error.statusCode : 500
        ctx.body = {
          error: out.error,
          error_description: out.error_description
        }
        return
      }
      ctx.append(
        'set-cookie',
        serializeBrokenConnectRequestCookie(
          describeBrokenConnectRequest({
            error: out.error,
            description: out.error_description,
            sessionNotFound: error instanceof errors.SessionNotFound,
            agentName:
              ctx.oidc.client === undefined
                ? undefined
                : findGivenName(ctx.oidc.client.clientName),
            redirectUri:
              ctx.oidc.params?.['redirect_uri'] ?? ctx.query['redirect_uri']
          }),
          {secret: cookieSecret, secure: publicUrl.protocol === 'https:'}
        )
      )
      ctx.status = 303
      ctx.redirect(BROKEN_CONNECT_REQUEST_PAGE_PATH)
    },
    findAccount: (_ctx, accountId) =>
      auth.findAllowedAccount(accountId) === undefined
        ? undefined
        : {accountId, claims: () => ({sub: accountId})},
    // Consent is remembered per client and Account, not per oidc-provider
    // browser session as by default.
    loadExistingGrant: async (ctx) => {
      const accountId = ctx.oidc.session?.accountId
      const clientId = ctx.oidc.client?.clientId
      const grantId =
        ctx.oidc.result?.consent?.grantId ??
        (accountId === undefined || clientId === undefined
          ? null
          : findGrantId(clientId, accountId))
      return grantId === null
        ? undefined
        : ctx.oidc.provider.Grant.find(grantId)
    }
  })
  provider.proxy = true
  // What each replayed registration request's client sent, before the scopes
  // every client gets were dropped from it.
  const sentRegistrations = new WeakMap<IncomingMessage, unknown>()
  provider.on('registration_create.error', (ctx, error) => {
    const client = loggedClientMetadataSchema.safeParse(
      sentRegistrations.get(ctx.req) ?? ctx.oidc.body
    )
    log.warn(
      {
        error: error.error,
        errorDescription: error.error_description,
        client: client.data
      },
      'Refused a client registration'
    )
  })
  // How each resumed request went on, when it wasn't back to the Agent with a
  // refusal. Never read from the Agent's address, which the Agent writes.
  const resumeOutcomes = new WeakMap<
    IncomingMessage,
    ConnectResume['outcome']
  >()
  provider.on('interaction.started', (ctx) => {
    resumeOutcomes.set(ctx.req, 'asks')
  })
  provider.on('authorization.success', (ctx) => {
    resumeOutcomes.set(ctx.req, 'connected')
  })
  provider.use(async (ctx, next) => {
    await next()
    const oidc: unknown = ctx['oidc']
    if (!isRecord(oidc)) return
    if (oidc['route'] === 'discovery' && isRecord(ctx.body)) {
      ctx.body['scopes_supported'] = [MCP_SCOPE]
    }
    // The connect page asks where an answered request goes on instead of
    // following it there, so that it can say where the browser is going and
    // open an app's own link again.
    // Koa's types promise a string, but a header that isn't set is undefined.
    const redirectTo: unknown = ctx.response.get('location')
    if (
      oidc['route'] === 'resume' &&
      typeof redirectTo === 'string' &&
      isAskedByConnectPage(ctx)
    ) {
      const resume: ConnectResume = {
        redirectTo,
        outcome: resumeOutcomes.get(ctx.req) ?? 'refused'
      }
      ctx.remove('location')
      ctx.status = 200
      ctx.body = resume
    }
  })

  const callback = provider.callback()

  async function findInteraction({req, res}: RawHttp, uid: string) {
    let interaction
    try {
      interaction = await provider.interactionDetails(req, res)
    } catch (error) {
      if (error instanceof errors.SessionNotFound) {
        throw new InteractionNotFoundError(
          'This authorization expired or was started in another browser',
          {cause: error}
        )
      }
      throw error
    }
    if (interaction.uid !== uid) {
      throw new InteractionNotFoundError(
        'This authorization was started in another browser'
      )
    }
    return interaction
  }

  // oidc-provider's own session can outlive the login it was made for. While it
  // belongs to another Account, a resumed request is answered with an HTML form
  // that ends it, which the connect page can't read.
  async function endSessionOfOtherAccount(
    {req, res}: RawHttp,
    accountId: string
  ): Promise<void> {
    const session = await provider.Session.get(provider.createContext(req, res))
    if (session.accountId !== undefined && session.accountId !== accountId) {
      await session.destroy()
    }
  }

  async function findAgentName(interaction: {
    params: Record<string, unknown>
  }): Promise<string | null> {
    const client = await provider.Client.find(
      String(interaction.params['client_id'])
    )
    return findGivenName(client?.clientName)
  }

  async function findAnswer(uid: string) {
    return answeredConnectRequestSchema.safeParse(
      await answeredConnectRequests.find(uid)
    ).data
  }

  async function rememberAnswer(
    uid: string,
    answer: z.infer<typeof answeredConnectRequestSchema>
  ): Promise<void> {
    await answeredConnectRequests.upsert(uid, answer, ANSWER_LIFETIME)
  }

  return {
    serveOidcRequest({req, res}) {
      const path = parsePath(req.url)
      if (
        !path.startsWith('/oauth/') &&
        path !== '/.well-known/oauth-authorization-server'
      ) {
        return false
      }
      // Endpoint URLs and cookie security follow the public base URL, whatever
      // host and protocol the request came in on.
      req.headers['x-forwarded-host'] = publicUrl.host
      req.headers['x-forwarded-proto'] = publicUrl.protocol.slice(0, -1)
      if (req.method === 'POST' && path === REGISTRATION_PATH) {
        dropImpliedClientScopes(req).then(
          ({replayedRequest, sentMetadata}) => {
            sentRegistrations.set(replayedRequest, sentMetadata)
            void callback(replayedRequest, res)
          },
          (error: unknown) => {
            log.warn({err: error}, 'Could not read a client registration')
            res.destroy()
          }
        )
      } else {
        void callback(req, res)
      }
      return true
    },

    protectedResourceMetadata: {
      resource: mcpResource,
      authorization_servers: [publicBaseUrl],
      scopes_supported: [MCP_SCOPE],
      bearer_methods_supported: ['header']
    },

    async authenticateAccessToken(token) {
      const accessToken = await provider.AccessToken.find(token)
      const {accountId, clientId, grantId, exp, aud} = accessToken ?? {}
      if (
        accessToken === undefined ||
        accountId === undefined ||
        clientId === undefined ||
        grantId === undefined ||
        exp === undefined
      ) {
        throw new InvalidAccessTokenError(
          'The access token is unknown or expired'
        )
      }
      if (!accessToken.scopes.has(MCP_SCOPE)) {
        throw new InvalidAccessTokenError(
          'The access token lacks the mcp scope'
        )
      }
      if (aud !== mcpResource) {
        throw new InvalidAccessTokenError(
          'The access token is not meant for /mcp'
        )
      }
      const grant = await provider.Grant.find(grantId)
      if (grant?.clientId !== clientId || grant.accountId !== accountId) {
        throw new InvalidAccessTokenError(
          "The access token's grant was revoked"
        )
      }
      const account = auth.findAllowedAccount(accountId)
      if (account === undefined) {
        throw new InvalidAccessTokenError(
          "The access token's Account is not allowed"
        )
      }
      const client = await provider.Client.find(clientId)
      if (client === undefined) {
        throw new InvalidAccessTokenError(
          "The access token's Agent is no longer registered"
        )
      }
      return {
        actor: {
          accountId,
          displayName: account.displayName,
          agent: {
            clientId,
            name: findGivenName(client.clientName) ?? UNNAMED_AGENT
          }
        },
        scopes: [...accessToken.scopes],
        expiresAt: exp
      }
    },

    async getConnectInteraction(http, uid, webSessionToken) {
      const webSessionAccountId =
        auth.resumeWebSession(webSessionToken)?.actor.accountId
      let interaction
      try {
        interaction = await findInteraction(http, uid)
      } catch (error) {
        const answered = await findAnswer(uid)
        // Only the Account that answered learns what it answered.
        if (
          error instanceof InteractionNotFoundError &&
          answered !== undefined &&
          answered.accountId === webSessionAccountId
        ) {
          return {
            prompt: 'none',
            answer: answered.answer,
            agentName: answered.agentName
          }
        }
        throw error
      }
      const agentName = await findAgentName(interaction)
      const returnAddress = describeReturnAddress(
        String(interaction.params['redirect_uri'])
      )
      if (interaction.prompt.name === 'login') {
        return {prompt: 'login', agentName, returnAddress}
      }
      const accountId = findConsentingAccountId(interaction)
      return {
        prompt: 'consent',
        agentName,
        accountName: auth.findAllowedAccount(accountId)?.displayName ?? null,
        returnAddress
      }
    },

    async logIn(http, uid, webSessionToken) {
      await findInteraction(http, uid)
      const session = auth.resumeWebSession(webSessionToken)
      if (session === null) {
        return `/login?${new URLSearchParams({returnTo: `/connect/${uid}`}).toString()}`
      }
      const {accountId} = session.actor
      await endSessionOfOtherAccount(http, accountId)
      return provider.interactionResult(
        http.req,
        http.res,
        {login: {accountId}},
        {mergeWithLastSubmission: false}
      )
    },

    async decide(http, uid, decision, webSessionToken) {
      const interaction = await findInteraction(http, uid)
      const accountId = findConsentingAccountId(interaction)
      const agentName = await findAgentName(interaction)
      // Until the browser has gone on, the request can be answered again.
      const createdGrantId = (await findAnswer(uid))?.createdGrantId ?? null
      if (decision === 'deny') {
        // A refusal after all leaves no access behind.
        if (createdGrantId !== null) {
          await (await provider.Grant.find(createdGrantId))?.destroy()
        }
        await rememberAnswer(uid, {
          answer: decision,
          agentName,
          accountId,
          createdGrantId: null
        })
        return provider.interactionResult(
          http.req,
          http.res,
          {
            error: 'access_denied',
            error_description: 'The person denied the Agent access'
          },
          {mergeWithLastSubmission: false}
        )
      }
      const loggedInAccountId =
        auth.resumeWebSession(webSessionToken)?.actor.accountId
      if (loggedInAccountId !== accountId) {
        return provider.interactionResult(
          http.req,
          http.res,
          {},
          {mergeWithLastSubmission: false}
        )
      }
      const earlierGrantId = interaction.grantId ?? createdGrantId ?? undefined
      const earlierGrant =
        earlierGrantId === undefined
          ? undefined
          : await provider.Grant.find(earlierGrantId)
      const grant =
        earlierGrant ??
        new provider.Grant({
          accountId,
          clientId: String(interaction.params['client_id'])
        })
      const missing = missingResourceScopesSchema.parse(
        interaction.prompt.details['missingResourceScopes']
      )
      for (const [resource, scopes] of Object.entries(missing ?? {})) {
        grant.addResourceScope(resource, scopes)
      }
      const grantId = await grant.save()
      await rememberAnswer(uid, {
        answer: decision,
        agentName,
        accountId,
        createdGrantId:
          earlierGrant === undefined || grantId === createdGrantId
            ? grantId
            : null
      })
      return provider.interactionResult(
        http.req,
        http.res,
        {consent: {grantId}},
        {mergeWithLastSubmission: true}
      )
    }
  }
}

/** @throws {InteractionNotFoundError} unless the interaction asks an Account for consent. */
function findConsentingAccountId(interaction: {
  prompt: {name: string}
  session?: {accountId: string} | undefined
}): string {
  const accountId = interaction.session?.accountId
  if (interaction.prompt.name !== 'consent' || accountId === undefined) {
    throw new InteractionNotFoundError('This authorization asks no consent')
  }
  return accountId
}

// A name of only spaces counts as none.
function findGivenName(clientName: string | undefined): string | null {
  const name = clientName?.trim() ?? ''
  return name === '' ? null : name
}

// The connect page asked, not a person's browser.
function isAskedByConnectPage(ctx: {
  accepts(...types: string[]): string | false
}): boolean {
  return ctx.accepts('html', 'json') === 'json'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
