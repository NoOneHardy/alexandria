import { buildApp } from './app.ts'
import { loadConfig } from './config.ts'

const config = loadConfig()
const app = buildApp(config)
await app.listen({ host: config.HOST, port: config.PORT })
