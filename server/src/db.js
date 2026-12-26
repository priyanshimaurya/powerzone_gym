import mysql from 'mysql2/promise'
import { config } from './config.js'

let pool = null

function parseUrl(url) {
  const u = new URL(url)
  const sslParam = (u.searchParams.get('ssl') || u.searchParams.get('ssl-mode') || '').toLowerCase()
  return {
    host: u.hostname,
    port: Number(u.port) || 3306,
    user: decodeURIComponent(u.username || 'root'),
    password: decodeURIComponent(u.password || ''),
    database: decodeURIComponent(u.pathname.replace(/^\//, '')) || 'powerzone',
    ssl: sslParam === 'true' || sslParam === 'required' || sslParam === 'verify_identity' || sslParam.startsWith('{'),
  }
}

export function dbConfig(overrides = {}) {
  const base = config.db.url ? parseUrl(config.db.url) : config.db
  return {
    host: overrides.host ?? base.host,
    port: overrides.port ?? base.port,
    user: overrides.user ?? base.user,
    password: overrides.password ?? base.password,
    database: overrides.database ?? base.database,
    ssl: overrides.ssl ?? base.ssl ?? config.db.ssl,
  }
}

const safeId = (name) => {
  if (!/^[a-zA-Z0-9_]+$/.test(name)) throw new Error(`Invalid database name: ${name}`)
  return `\`${name}\``
}

function normalizePem(raw) {
  if (!raw) return ''
  let s = String(raw).replace(/\\n/g, '\n').replace(/\r\n/g, '\n').trim()
  const match = s.match(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/)
  if (!match) return ''
  const body = match[1].replace(/\s+/g, '')
  const lines = body.match(/.{1,64}/g) || []
  return `-----BEGIN CERTIFICATE-----\n${lines.join('\n')}\n-----END CERTIFICATE-----\n`
}

const isCertError = (err) => {
  const msg = String(err?.message || '')
  return (
    err?.code === 'SELF_SIGNED_CERT_IN_CHAIN' ||
    err?.code === 'DEPTH_ZERO_SELF_SIGNED_CERT' ||
    err?.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
    err?.code === 'HANDSHAKE_SSL_ERROR' ||
    /self[- ]signed certificate|unable to verify/i.test(msg)
  )
}

export async function connectDB(overrides = {}) {
  if (pool && !Object.keys(overrides).length) return pool
  const cfg = dbConfig(overrides)
  const isAiven = /\.aivencloud\.com$/i.test(cfg.host || '')
  const normalizedCa = normalizePem(process.env.DB_SSL_CA)

  let sslOpts
  if (cfg.ssl) {
    if (normalizedCa) {
      sslOpts = { ca: normalizedCa, rejectUnauthorized: true }
    } else if (process.env.DB_SSL_REJECT_UNAUTHORIZED === 'false' || (isAiven && process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'true')) {
      sslOpts = { rejectUnauthorized: false }
    } else {
      sslOpts = { rejectUnauthorized: true }
    }
  }

  const makePool = (ssl) => mysql.createPool({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    ...(ssl && { ssl }),
    waitForConnections: true,
    connectionLimit: process.env.VERCEL ? 5 : 10,
    dateStrings: true,
    decimalNumbers: true,
    charset: 'utf8mb4',
  })

  // First try connecting directly (cloud MySQL often disallows CREATE DATABASE).
  // Fall back to CREATE DATABASE only when the database does not exist yet.
  pool = makePool(sslOpts)
  try {
    await initSchema(pool)
  } catch (err) {
    // If Aiven CA cert failed validation (e.g. truncated/mismatched DB_SSL_CA), retry with encrypted TLS
    if (cfg.ssl && isAiven && isCertError(err) && sslOpts?.rejectUnauthorized !== false && process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'true') {
      console.warn('[db] Aiven CA check failed, retrying with TLS rejectUnauthorized=false:', err.message)
      await pool.end().catch(() => {})
      sslOpts = { rejectUnauthorized: false }
      pool = makePool(sslOpts)
      await initSchema(pool)
      return pool
    }
    if (err.code !== 'ER_BAD_DB_ERROR') {
      await pool.end().catch(() => {})
      pool = null
      throw err
    }
    await pool.end().catch(() => {})
    const admin = await mysql.createConnection({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      ...(sslOpts && { ssl: sslOpts }),
    })
    await admin.query(`CREATE DATABASE IF NOT EXISTS ${safeId(cfg.database)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
    await admin.end()
    pool = makePool(sslOpts)
    await initSchema(pool)
  }

  return pool
}

export function getPool() {
  if (!pool) throw new Error('Database not connected. Call connectDB() first.')
  return pool
}

export async function closeDB() {
  if (pool) {
    await pool.end()
    pool = null
  }
}

export async function query(sql, params = []) {
  const [rows] = await getPool().execute(sql, params)
  return rows
}

export async function withTx(fn) {
  const conn = await getPool().getConnection()
  try {
    await conn.beginTransaction()
    const result = await fn(conn)
    await conn.commit()
    return result
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}

export async function initSchema(db = getPool()) {
  const statements = [
    `CREATE TABLE IF NOT EXISTS members (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      mobile VARCHAR(40) NOT NULL DEFAULT '',
      alt_mobile VARCHAR(40) NOT NULL DEFAULT '',
      gender VARCHAR(20) NOT NULL DEFAULT '',
      dob VARCHAR(10) NOT NULL DEFAULT '',
      address VARCHAR(500) NOT NULL DEFAULT '',
      photo VARCHAR(500) NOT NULL DEFAULT '',
      trainer VARCHAR(120) NOT NULL DEFAULT '',
      referred_by VARCHAR(120) NOT NULL DEFAULT '',
      locker_no VARCHAR(40) NOT NULL DEFAULT '',
      parking_no VARCHAR(40) NOT NULL DEFAULT '',
      notes VARCHAR(2000) NOT NULL DEFAULT '',
      plan VARCHAR(150) NOT NULL DEFAULT '',
      join_date VARCHAR(10) NOT NULL DEFAULT '',
      end_date VARCHAR(10) NOT NULL DEFAULT '',
      total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      discount DECIMAL(12,2) NOT NULL DEFAULT 0,
      paid DECIMAL(12,2) NOT NULL DEFAULT 0,
      previous_due DECIMAL(12,2) NOT NULL DEFAULT 0,
      payment_mode VARCHAR(30) NOT NULL DEFAULT '',
      balance_due_date VARCHAR(10) NOT NULL DEFAULT '',
      representative VARCHAR(120) NOT NULL DEFAULT '',
      term INT UNSIGNED NOT NULL DEFAULT 1,
      legacy_id INT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_members_end_date (end_date),
      INDEX idx_members_mobile (mobile),
      UNIQUE INDEX idx_members_legacy (legacy_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS pt_clients (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      mobile VARCHAR(40) NOT NULL DEFAULT '',
      alt_mobile VARCHAR(40) NOT NULL DEFAULT '',
      gender VARCHAR(20) NOT NULL DEFAULT '',
      member_id INT UNSIGNED NULL,
      trainer VARCHAR(120) NOT NULL DEFAULT '',
      sessions INT UNSIGNED NOT NULL DEFAULT 0,
      sessions_done INT UNSIGNED NOT NULL DEFAULT 0,
      notes VARCHAR(2000) NOT NULL DEFAULT '',
      plan VARCHAR(150) NOT NULL DEFAULT '',
      join_date VARCHAR(10) NOT NULL DEFAULT '',
      end_date VARCHAR(10) NOT NULL DEFAULT '',
      total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      discount DECIMAL(12,2) NOT NULL DEFAULT 0,
      paid DECIMAL(12,2) NOT NULL DEFAULT 0,
      previous_due DECIMAL(12,2) NOT NULL DEFAULT 0,
      payment_mode VARCHAR(30) NOT NULL DEFAULT '',
      balance_due_date VARCHAR(10) NOT NULL DEFAULT '',
      representative VARCHAR(120) NOT NULL DEFAULT '',
      term INT UNSIGNED NOT NULL DEFAULT 1,
      legacy_id INT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_pt_end_date (end_date),
      INDEX idx_pt_mobile (mobile),
      UNIQUE INDEX idx_pt_legacy (legacy_id),
      CONSTRAINT fk_pt_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS term_history (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      kind ENUM('gym','pt') NOT NULL,
      ref_id INT UNSIGNED NOT NULL,
      term INT UNSIGNED NOT NULL DEFAULT 1,
      plan VARCHAR(150) NOT NULL DEFAULT '',
      join_date VARCHAR(10) NOT NULL DEFAULT '',
      end_date VARCHAR(10) NOT NULL DEFAULT '',
      total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      discount DECIMAL(12,2) NOT NULL DEFAULT 0,
      paid DECIMAL(12,2) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_history_ref (kind, ref_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS payments (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      kind ENUM('gym','pt') NOT NULL,
      ref_id INT UNSIGNED NOT NULL,
      term INT UNSIGNED NOT NULL DEFAULT 1,
      name VARCHAR(120) NOT NULL DEFAULT '',
      amount DECIMAL(12,2) NOT NULL,
      date VARCHAR(10) NOT NULL DEFAULT '',
      mode VARCHAR(30) NOT NULL DEFAULT '',
      received_by VARCHAR(120) NOT NULL DEFAULT '',
      note VARCHAR(500) NOT NULL DEFAULT '',
      legacy_id INT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_payments_ref (kind, ref_id),
      INDEX idx_payments_date (date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS inquiries (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      mobile VARCHAR(40) NOT NULL DEFAULT '',
      alt_mobile VARCHAR(40) NOT NULL DEFAULT '',
      email VARCHAR(160) NOT NULL DEFAULT '',
      gender VARCHAR(20) NOT NULL DEFAULT '',
      address VARCHAR(500) NOT NULL DEFAULT '',
      interest VARCHAR(160) NOT NULL DEFAULT '',
      message VARCHAR(1000) NOT NULL DEFAULT '',
      source VARCHAR(80) NOT NULL DEFAULT '',
      status ENUM('New','Follow up','Trial booked','Joined','Not interested') NOT NULL DEFAULT 'New',
      followup_date VARCHAR(10) NOT NULL DEFAULT '',
      trial_date VARCHAR(10) NOT NULL DEFAULT '',
      attended_by VARCHAR(120) NOT NULL DEFAULT '',
      notes VARCHAR(2000) NOT NULL DEFAULT '',
      legacy_id INT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_inquiries_status (status),
      INDEX idx_inquiries_followup (followup_date),
      UNIQUE INDEX idx_inquiries_legacy (legacy_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS parking (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      vehicle_number VARCHAR(60) NOT NULL DEFAULT '',
      legacy_id INT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE INDEX idx_parking_legacy (legacy_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS plans (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      kind ENUM('gym','pt') NOT NULL,
      tier VARCHAR(80) NOT NULL,
      months INT UNSIGNED NOT NULL,
      price DECIMAL(12,2) NOT NULL,
      sessions INT UNSIGNED NULL,
      includes VARCHAR(500) NOT NULL DEFAULT '',
      active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_plans_kind (kind, sort_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS trainers (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      role VARCHAR(120) NOT NULL DEFAULT '',
      bio VARCHAR(500) NOT NULL DEFAULT '',
      photo VARCHAR(500) NOT NULL DEFAULT '',
      active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS products (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      brand VARCHAR(120) NOT NULL DEFAULT '',
      category VARCHAR(80) NOT NULL DEFAULT '',
      price DECIMAL(12,2) NULL,
      photo VARCHAR(500) NOT NULL DEFAULT '',
      active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS reviews (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      text VARCHAR(1000) NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS settings (
      id VARCHAR(20) PRIMARY KEY,
      name VARCHAR(120) NOT NULL DEFAULT 'Power Zone Gym',
      phone VARCHAR(40) NOT NULL DEFAULT '',
      whatsapp VARCHAR(40) NOT NULL DEFAULT '',
      email VARCHAR(160) NOT NULL DEFAULT '',
      address VARCHAR(500) NOT NULL DEFAULT '',
      instagram VARCHAR(500) NOT NULL DEFAULT '',
      facebook VARCHAR(500) NOT NULL DEFAULT '',
      weekday_open VARCHAR(10) NOT NULL DEFAULT '06:00',
      weekday_close VARCHAR(10) NOT NULL DEFAULT '23:00',
      sunday_open VARCHAR(10) NOT NULL DEFAULT '08:00',
      sunday_close VARCHAR(10) NOT NULL DEFAULT '14:00',
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(40) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('owner','staff') NOT NULL DEFAULT 'staff',
      session INT UNSIGNED NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS chat_logs (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      session_id VARCHAR(64) NOT NULL DEFAULT '',
      visitor_name VARCHAR(120) NOT NULL DEFAULT '',
      visitor_mobile VARCHAR(40) NOT NULL DEFAULT '',
      message VARCHAR(500) NOT NULL,
      reply VARCHAR(1500) NOT NULL DEFAULT '',
      topic VARCHAR(60) NOT NULL DEFAULT '',
      page VARCHAR(120) NOT NULL DEFAULT '/',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_chat_session (session_id),
      INDEX idx_chat_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ]

  for (const sql of statements) await db.query(sql)

  // Safely upgrade existing chat_logs tables with visitor_name / visitor_mobile columns
  const [nameCol] = await db.query("SHOW COLUMNS FROM chat_logs LIKE 'visitor_name'")
  if (!nameCol.length) {
    await db.query("ALTER TABLE chat_logs ADD COLUMN visitor_name VARCHAR(120) NOT NULL DEFAULT '' AFTER session_id")
  }
  const [mobCol] = await db.query("SHOW COLUMNS FROM chat_logs LIKE 'visitor_mobile'")
  if (!mobCol.length) {
    await db.query("ALTER TABLE chat_logs ADD COLUMN visitor_mobile VARCHAR(40) NOT NULL DEFAULT '' AFTER visitor_name")
  }
}
