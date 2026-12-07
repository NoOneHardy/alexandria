import {buildApp} from './app/build-app.ts'
import {loadConfig} from './config/load-config.ts'
import {MigrationFailedError} from './db/errors/migration-failed.error.ts'

const config = loadConfig()
const app = startApp()
await app.listen({host: config.HOST, port: config.PORT})

function startApp(): ReturnType<typeof buildApp> {
  try {
    return buildApp(config)
  } catch (error) {
    if (error instanceof MigrationFailedError) {
      process.stderr.write(`${error.message}\n`)
      process.exit(1)
    }
    throw error
  }
}
