import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { database } from '../server/core.js'
export async function temporary() {
  if (process.env.TEST_MONGODB_URI) {
    const uri = new URL(process.env.TEST_MONGODB_URI)
    uri.pathname = '/codesquare_test_' + crypto.randomUUID().replaceAll('-', '')
    const db = await database(uri.href)
    return {
      db,
      close: async () => {
        await db.client.db().dropDatabase()
        await db.client.close()
      },
    }
  }
  const mongo = await MongoMemoryReplSet.create({
    instanceOpts: [{ args: ['--nounixsocket', '--wiredTigerCacheSizeGB', '0.25'] }],
    binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  })
  const db = await database(mongo.getUri('codesquare'))
  return {
    db,
    close: async () => {
      await db.client.close()
      await mongo.stop()
    },
  }
}
