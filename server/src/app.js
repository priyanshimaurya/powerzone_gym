import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import cookieParser from 'cookie-parser'
import compression from 'compression'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { login, logout } from './auth.js'
import { config, ROOT } from './config.js'
import { adminRoutes } from './routes/admin.js'
import { publicRoutes } from './routes/public.js'

const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/pages.json')))
const html = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// Addresses of the old WordPress site, so Google rankings and saved links keep working.
const moved = { '/our-trainer': '/trainers', '/about-us': '/about', '/our-shop': '/supplements', '/shop': '/personal-training', '/__trashed': '/training', '/services': '/training', '/pricing': '/membership', '/faq': '/contact', '/blog': '/' }

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', config.trustProxy)
  app.use(helmet({ contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'blob:'], 'style-src': ["'self'", "'unsafe-inline'"], 'frame-src': ['https://www.google.com', 'https://maps.google.com'], ...(config.prod ? {} : { 'upgrade-insecure-requests': null }) } } }))
  app.use(compression())
  app.use(cookieParser())

  const api = express.Router()
  api.use(express.json({ limit: '100kb' }))
  api.use((req, res, next) => { req.body ??= {}; next() })
  api.use(publicRoutes)
  api.post('/login', rateLimit({ windowMs: 15 * 6e4, limit: 10, skipSuccessfulRequests: true, message: { error: 'Too many attempts. Try again in 15 minutes.' } }), login)
  api.post('/logout', logout)
  api.use('/admin', (req, res, next) => { res.set('Cache-Control', 'no-store'); next() }, adminRoutes)
  api.use((req, res) => res.status(404).json({ error: 'Not found' }))
  app.use('/api', api)

  app.use('/uploads/site', express.static(path.join(config.uploads, 'site'), { maxAge: '30d', index: false }))
  app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api\nSitemap: ${config.siteUrl}/sitemap.xml\n`))
  app.get('/sitemap.xml', (req, res) => res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(pages).map((p) => `<url><loc>${config.siteUrl}${p}</loc></url>`).join('')}</urlset>`))

  const dist = path.join(ROOT, 'client/dist')
  if (fs.existsSync(dist)) {
    const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
    app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
    app.use(express.static(dist, { index: false, maxAge: '1d', redirect: false }))
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next()
      const url = req.path.toLowerCase().replace(/\/+$/, '') || '/'
      if (moved[url]) return res.redirect(301, moved[url])
      const admin = /^\/admin(\/|$)/.test(url)
      const page = pages[url]
      const meta = page || { title: admin ? 'Admin | Power Zone Gym' : 'Page not found | Power Zone Gym', description: '' }
      res.status(page || admin ? 200 : 404).set('Cache-Control', 'no-cache').type('html').send(template.replace(/<!--meta-->[\s\S]*?<!--\/meta-->/, () => [
        `<title>${html(meta.title)}</title>`,
        page ? `<meta name="description" content="${html(meta.description)}"><link rel="canonical" href="${config.siteUrl}${url}"><meta property="og:title" content="${html(meta.title)}"><meta property="og:description" content="${html(meta.description)}"><meta property="og:image" content="${config.siteUrl}/img/og.jpg"><meta property="og:url" content="${config.siteUrl}${url}">` : '<meta name="robots" content="noindex">',
      ].join('')))
    })
  }

  app.use((err, req, res, next) => {
    let status = err.status || 500
    let message = err.message
    if (err.name === 'ValidationError') { status = 400 }
    else if (err.code === 'ER_DUP_ENTRY') { status = 409; message = 'That name is already in use' }
    else if (err.code === 'ER_DATA_TOO_LONG' || err.code === 'ER_TRUNCATED_WRONG_VALUE') { status = 400; message = 'Check the entered values' }
    else if (err.code === 'LIMIT_FILE_SIZE') { status = 400; message = 'Photo must be under 5 MB' }
    if (status >= 500) { console.error(err); message = 'Something went wrong on the server' }
    if (res.headersSent) return next(err)
    res.status(status).json({ error: message })
  })
  return app
}
