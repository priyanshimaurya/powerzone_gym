import { createApp } from '../server/src/app.js'
import { connectDB } from '../server/src/db.js'

const app = createApp()
let dbReady = null

export default async function handler(req, res) {
  try {
    if (!dbReady) {
      dbReady = connectDB().catch((err) => {
        dbReady = null
        throw err
      })
    }
    await dbReady
  } catch (err) {
    console.error('[vercel] DB connection error:', err.message)
    return res.status(500).json({ error: 'Database connection failed. Check DB_* environment variables on Vercel.' })
  }
  return app(req, res)
}
