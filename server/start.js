import 'dotenv/config'
import { database, check } from './core.js'
import { app, owner } from './app.js'
import { initTelemetry, shutdownTelemetry } from './telemetry.js'
check(process.env.MONGODB_URI, 500, 'Provide MONGODB_URI in .env or run npm run demo.')
initTelemetry()
const db = await database(process.env.MONGODB_URI)
await owner(db, process.env.OWNER_EMAIL, process.env.OWNER_PASSWORD)
const port = Number(process.env.PORT || 3000)
const server = app(db).listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log('CodeSquare running on port', port),
)
process.on('SIGTERM', () =>
  server.close(async () => {
    await shutdownTelemetry()
    await db.client.close()
  }),
)
