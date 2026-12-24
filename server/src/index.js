import { createApp } from './app.js'
import { config } from './config.js'
import { connectDB } from './db.js'

if (!config.jwtSecret || config.jwtSecret.length < 32) {
  console.error('Set JWT_SECRET in server/.env to a random string of at least 32 characters.')
  process.exit(1)
}
try {
  await connectDB()
  console.log(`Connected to MySQL database "${config.db.database}" at ${config.db.host}:${config.db.port}`)
} catch (err) {
  console.error('Failed to connect to MySQL:', err.message)
  console.error('Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, and DB_NAME in server/.env.')
  process.exit(1)
}
createApp().listen(config.port, () => console.log(`Power Zone Gym running on port ${config.port}`))
