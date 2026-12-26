import 'dotenv/config'
import { temporary } from './database.js'
import { app, owner } from '../server/app.js'
import { seed } from './seed.js'
const { db, close } = await temporary()
const id = await owner(db, 'demo@example.test', 'codesquare-demo')
await seed(db, id)
const port = Number(process.env.PORT || 3000)
const server = app(db, true).listen(port, '127.0.0.1', () =>
  console.log('Temporary demo at http://localhost:' + port + ' · Data resets on stop.'),
)
for (const sig of ['SIGINT', 'SIGTERM'])
  process.once(sig, () =>
    server.close(async () => {
      await close()
      process.exit()
    }),
  )
