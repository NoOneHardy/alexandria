import type {webcrypto} from 'node:crypto'
import type {IncomingMessage, ServerResponse} from 'node:http'
import type {
  ConnectInteraction,
  ConsentDecision,
  ProtectedResourceMetadata,
} from '@alexandria/common/oauth'
import {and, desc, eq, gt} from 'drizzle-orm'
import Provider, {
  errors,
  interactionPolicy,
  type KoaContextWithOIDC,
} from 'oidc-provider'
import type {Actor, Agent} from '../../actor.ts'
import type {Database} from '../../db/database.ts'
import {oidcModels} from '../../db/schema.ts'
import {pathOf} from '../../url-path.ts'
import type {Auth} from './index.ts'
import {createOidcAdapter} from './oidc-adapter.ts'

const mcpScope = 'mcp'
const unnamedAgent = 'Unnamed agent'

const minute = 60
const day = 24 * 60 * minute
const accessTokenLifetime = 60 * minute
const authorizationCodeLifetime = 60
const refreshTokenLifetime = 30 * day
// A Grant outlives its refresh tokens: they are refused once it is gone, and
// saving it again doesn't extend it.
const grantLifetime = 10 * 365 * day
const interactionLifetime = 10 * minute
// oidc-provider's own browser session only carries an interaction; the web
// session says who is logged in.
const oidcSessionLifetime = 10 * minute

export class InteractionNotFoundError extends Error {
  override name = 'InteractionNotFoundError'
}

export class InvalidAccessTokenError extends Error {
  override name = 'InvalidAccessTokenError'
}

/** Who a valid access token acts as, and until when. */
export interface AccessTokenAuthentication {
  actor: Actor & {agent: Agent}
  scopes: string[]
  /** Seconds since the epoch. */
  expiresAt: number
}

export interface RawHttp {
  req: IncomingMessage
  res: ServerResponse
}

/**
 * The OAuth authorization server MCP clients get their access tokens from,
 * built on `oidc-provider` (ADR-0004).
 */
export interface AuthorizationServer {
  /**
   * Serves the request when it belongs to `oidc-provider` (`/oauth/*` and the
   * authorization server metadata), and returns whether it did.
   */
  handle(http: RawHttp): boolean
  protectedResourceMetadata: ProtectedResourceMetadata
  /**
   * Resolves the actor of an access token for `/mcp`. The Agent is the token's
   * registered client.
   *
   * @throws {InvalidAccessTokenError} unless the token exists, is unexpired,
   * carries the `mcp` scope, has `/mcp` as its audience, and belongs to a live
   * grant for the same client and an Account on the allow list.
   */
  authenticateAccessToken(token: string): Promise<AccessTokenAuthentication>
  /**
   * The step the connect page of interaction `uid` is at. Only the browser
   * that started the authorization holds the interaction's cookie.
   *
   * @throws {InteractionNotFoundError} when the request carries no live
   * interaction with that uid.
   */
  interaction(http: RawHttp, uid: string): Promise<ConnectInteraction>
  /**
   * Logs the interaction in with the web session, or starts an upstream login
   * that returns to the connect page when there is no live one. Returns the
   * URL to send the browser to.
   *
   * @throws {InteractionNotFoundError}
   */
  logIn(
    http: RawHttp,
    uid: string,
    webSessionToken: string | undefined,
  ): Promise<string>
  /**
   * Records the person's consent decision and returns the URL that resumes the
   * authorization.
   *
   * @throws {InteractionNotFoundError}
   */
  decide(
    http: RawHttp,
    uid: string,
    decision: ConsentDecision['decision'],
  ): Promise<string>
}

export interface AuthorizationServerOptions {
  db: Database
  auth: Auth
  publicBaseUrl: string
  cookieSecret: string
  signingKey: webcrypto.JsonWebKey
  webSessionCookieName: string
}

export function createAuthorizationServer({
  db,
  auth,
  publicBaseUrl,
  cookieSecret,
  signingKey,
  webSessionCookieName,
}: AuthorizationServerOptions): AuthorizationServer {
  const publicUrl = new URL(publicBaseUrl)
  const mcpResource = `${publicBaseUrl}/mcp`

  const policy = interactionPolicy.base()
  const loginChecks = policy.get('login')?.checks
  loginChecks?.add(
    new interactionPolicy.Check(
      'web_session_differs',
      'the web session is for another Account or gone',
      (ctx) =>
        webSessionAccountId(ctx) === ctx.oidc.session?.accountId
          ? interactionPolicy.Check.NO_NEED_TO_PROMPT
          : interactionPolicy.Check.REQUEST_PROMPT,
    ),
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
            'openid',
          )
        }
        return interactionPolicy.Check.NO_NEED_TO_PROMPT
      },
    ),
  )

  function webSessionAccountId(ctx: KoaContextWithOIDC): string | undefined {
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
          gt(oidcModels.expiresAt, new Date()),
        ),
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
      registration: '/oauth/register',
      revocation: '/oauth/revoke',
      jwks: '/oauth/jwks',
      end_session: '/oauth/logout',
      userinfo: '/oauth/userinfo',
      introspection: '/oauth/introspect',
      pushed_authorization_request: '/oauth/par',
      code_verification: '/oauth/device',
      device_authorization: '/oauth/device/auth',
      backchannel_authentication: '/oauth/backchannel',
      challenge: '/oauth/challenge',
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
          token.clientId === client.clientId,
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
          if (resource !== mcpResource) {
            throw new errors.InvalidTarget()
          }
          return {
            scope: mcpScope,
            accessTokenFormat: 'opaque',
            accessTokenTTL: accessTokenLifetime,
          }
        },
      },
    },
    clientDefaults: {
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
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
      },
    },
    issueRefreshToken: (_ctx, client) =>
      client.grantTypeAllowed('refresh_token'),
    rotateRefreshToken: true,
    expiresWithSession: () => false,
    ttl: {
      AccessToken: accessTokenLifetime,
      AuthorizationCode: authorizationCodeLifetime,
      // A number, not the default function, so every rotation gets a fresh 30
      // days.
      RefreshToken: refreshTokenLifetime,
      Grant: grantLifetime,
      Interaction: interactionLifetime,
      Session: oidcSessionLifetime,
    },
    interactions: {
      policy,
      url: (_ctx, interaction) => `/connect/${interaction.uid}`,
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
    },
  })
  provider.proxy = true
  provider.use(async (ctx, next) => {
    await next()
    const {oidc} = ctx as unknown as Partial<KoaContextWithOIDC>
    if (oidc?.route === 'discovery' && isRecord(ctx.body)) {
      ctx.body['scopes_supported'] = [mcpScope]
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
          {cause: error},
        )
      }
      throw error
    }
    if (interaction.uid !== uid) {
      throw new InteractionNotFoundError(
        'This authorization was started in another browser',
      )
    }
    return interaction
  }

  return {
    handle({req, res}) {
      const path = pathOf(req.url)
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
      void callback(req, res)
      return true
    },

    protectedResourceMetadata: {
      resource: mcpResource,
      authorization_servers: [publicBaseUrl],
      scopes_supported: [mcpScope],
      bearer_methods_supported: ['header'],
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
          'The access token is unknown or expired',
        )
      }
      if (!accessToken.scopes.has(mcpScope)) {
        throw new InvalidAccessTokenError(
          'The access token lacks the mcp scope',
        )
      }
      if (aud !== mcpResource) {
        throw new InvalidAccessTokenError(
          'The access token is not meant for /mcp',
        )
      }
      const grant = await provider.Grant.find(grantId)
      if (grant?.clientId !== clientId || grant.accountId !== accountId) {
        throw new InvalidAccessTokenError(
          "The access token's grant was revoked",
        )
      }
      const account = auth.findAllowedAccount(accountId)
      if (account === undefined) {
        throw new InvalidAccessTokenError(
          "The access token's Account is not allowed",
        )
      }
      const client = await provider.Client.find(clientId)
      if (client === undefined) {
        throw new InvalidAccessTokenError(
          "The access token's Agent is no longer registered",
        )
      }
      return {
        actor: {
          accountId,
          displayName: account.displayName,
          agent: {clientId, name: client.clientName ?? unnamedAgent},
        },
        scopes: [...accessToken.scopes],
        expiresAt: exp,
      }
    },

    async interaction(http, uid) {
      const interaction = await findInteraction(http, uid)
      if (interaction.prompt.name === 'login') {
        return {prompt: 'login'}
      }
      const client = await provider.Client.find(
        String(interaction.params['client_id']),
      )
      return {
        prompt: 'consent',
        agentName: client?.clientName ?? unnamedAgent,
        redirectHost: new URL(String(interaction.params['redirect_uri'])).host,
      }
    },

    async logIn(http, uid, webSessionToken) {
      await findInteraction(http, uid)
      const session = auth.resumeWebSession(webSessionToken)
      if (session === null) {
        return auth.startLogin({returnTo: `/connect/${uid}`})
      }
      return provider.interactionResult(
        http.req,
        http.res,
        {login: {accountId: session.actor.accountId}},
        {mergeWithLastSubmission: false},
      )
    },

    async decide(http, uid, decision) {
      const interaction = await findInteraction(http, uid)
      const accountId = interaction.session?.accountId
      if (interaction.prompt.name !== 'consent' || accountId === undefined) {
        throw new InteractionNotFoundError('This authorization asks no consent')
      }
      if (decision === 'deny') {
        return provider.interactionResult(
          http.req,
          http.res,
          {
            error: 'access_denied',
            error_description: 'The person denied the Agent access',
          },
          {mergeWithLastSubmission: false},
        )
      }
      const grant =
        (interaction.grantId === undefined
          ? undefined
          : await provider.Grant.find(interaction.grantId)) ??
        new provider.Grant({
          accountId,
          clientId: String(interaction.params['client_id']),
        })
      const missing = interaction.prompt.details['missingResourceScopes']
      if (isRecord(missing)) {
        for (const [resource, scopes] of Object.entries(missing)) {
          grant.addResourceScope(resource, scopes as string[])
        }
      }
      const grantId = await grant.save()
      return provider.interactionResult(
        http.req,
        http.res,
        {consent: {grantId}},
        {mergeWithLastSubmission: true},
      )
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
