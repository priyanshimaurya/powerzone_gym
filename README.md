# Power Zone Gym: website and gym management

MySQL + Express + React + Node. One Node app serves the public website, the admin panel (`/admin`) and the API (`/api`).

## Run it on your computer
Needs Node 20.19 or newer and MySQL 8.0+.

    npm install
    cp server/.env.example server/.env     # fill DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME and JWT_SECRET, set NODE_ENV=development
    npm run seed                           # creates database/tables and adds plans, trainers, supplements, reviews
    npm run create-admin -- raj owner      # prints a password once
    npm run dev                            # website: http://localhost:5173   admin: http://localhost:5173/admin

The server creates the MySQL database and tables automatically on first connect (`server/src/db.js`).

## Bring over the old members
    npm run migrate -- /path/to/u230744930_gym.20261224061942.sql.gz

Copies members, PT clients, payments, enquiries and parking from the old PHP software's SQL dump. Running it again skips what is already copied. It lists records whose balance needs a check. Old admin logins are not copied, because the old software kept passwords as readable text.

**Member photos:** in the website backup (`powerzonegym-in...tar.gz`), find the folder of the old gym software that holds photos with number names such as `1775367642.jpg`. Copy them to `<UPLOAD_DIR>/members/`. They then show in the admin panel, only to signed-in staff.

## Put it live
1. Hosting that runs Node.js apps (Hostinger Business/Cloud Node.js app, or a VPS) and a MySQL 8 database.
2. Install: `npm install`. Build: `npm run build`. Start: `npm start`.
3. Set the variables from `server/.env.example` in the hosting panel. `UPLOAD_DIR` must be outside the project folder, or a redeploy can wipe photos.
4. HTTPS must be on; admin sign-in needs it.
5. Run `seed`, `migrate` and `create-admin` once against the live database (from your computer with the live `DB_*` settings or `DATABASE_URL` is fine).
6. Test on a temporary address before pointing powerzonegym.in. Take a fresh database backup on the day you switch and migrate that one.

Old WordPress addresses (`/our-trainer`, `/our-shop`, `/Shop`, `/about-us`, `/pricing`...) redirect to the new pages.

## Who can do what
- **Owner:** everything, including delete, website content, prices and staff logins.
- **Staff:** add and edit members, PT clients, enquiries, payments, PT session progress and parking.

## Where things are
- `client/src/pages`, `client/src/components`: public website (interactive barbell builder, BMI & calorie calculator, training explorer modal, supplement search/sort/quick-view, FAQ accordion).
- `client/src/admin`: admin panel (KPI dashboard with interactive SVG revenue chart, membership breakdown, inquiry pipeline, sortable tables, CSV export, quick PT session tracker, atomic payment/renewal manager).
- `server/src/db.js`: MySQL pool, schema auto-initialization, transaction helper.
- `server/src/models.js`: validation rules and row-to-JSON mappers.
- `server/src/routes`: API endpoints (`public.js`, `admin.js`).
- `server/src/scripts`: `seed`, `migrate`, `create-admin`.
- `shared/site-content.json`: initial content. After seeding, edit it in the admin panel instead.
- `shared/pages.json`: page titles and descriptions for Google.
- `npm test`: tests (SQL dump parser runs anytime; API integration tests run with `DB_PASSWORD=... npm test` against `powerzone_test`).
