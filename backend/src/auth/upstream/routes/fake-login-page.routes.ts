import {fakeLoginPageQuerySchema} from '@alexandria/common/fake-login-page-query-schema'
import type {FastifyPluginCallback} from 'fastify'
import {FAKE_LOGIN_PAGE_PATH} from '../fake-login-page-path.ts'

export const fakeLoginPageRoutes: FastifyPluginCallback = (
  app,
  _options,
  done
) => {
  app.get(FAKE_LOGIN_PAGE_PATH, (request, reply) => {
    const {state} = fakeLoginPageQuerySchema.parse(request.query)
    return reply
      .type('text/html; charset=utf-8')
      .send(renderFakeLoginPage(state))
  })
  done()
}

function renderFakeLoginPage(state: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Fake GitHub login</title>
  </head>
  <body>
    <main>
      <h1>Fake GitHub login</h1>
      <p>This instance runs the fake login provider, which is only for tests. Anyone can log in as anyone.</p>
      <form method="get" action="/api/auth/callback">
        <input type="hidden" name="state" value="${escapeHtml(state)}" />
        <p>
          <label for="id">GitHub user ID</label>
          <input id="id" name="id" required inputmode="numeric" pattern="[0-9]+" />
        </p>
        <p>
          <label for="name">Display name</label>
          <input id="name" name="name" />
        </p>
        <button type="submit">Log in</button>
      </form>
    </main>
  </body>
</html>
`
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}
