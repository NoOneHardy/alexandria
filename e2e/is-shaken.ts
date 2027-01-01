/** Whether the tests run on slowed-down pages, as with `pnpm e2e:shaken`. */
// eslint-disable-next-line no-restricted-properties -- Playwright runs outside the backend, which owns the config module
export const isShaken = process.env['E2E_SHAKEN'] === '1'
