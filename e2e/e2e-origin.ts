// eslint-disable-next-line no-restricted-properties -- Playwright runs outside the backend; HTTP_PORT is the port Compose published the stack on
export const e2eOrigin = `http://localhost:${process.env['HTTP_PORT'] ?? '8080'}`
