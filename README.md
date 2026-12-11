# GPI Express backend

Standalone Express 5 and plain JavaScript backend for the GPI Inspection Portal. It implements the existing 68 API routes with the same `/api` prefix, HTTP methods, DTO field names, response formatting, role scopes, file downloads and report workflows.

## Setup

Use Node.js 22 or newer. From this project directory, run the following commands.

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Configure `.env` with your MySQL, Redis, JWT, email and SMS settings. The application reads this project's `.env`. To use the current database and existing login tokens, use the current DATABASE_URL, JWT_SECRET and JWT_REFRESH_SECRET values. To read existing mobile-inspection photographs, set INSPECTION_UPLOAD_DIR to their existing absolute directory, for example `E:/GPI-New-Portal/Development/BACKEND/private-uploads/inspections`.

```powershell
npm run db:migrate:deploy
npm start
```

The default base URL is `http://localhost:3000/api`. Set PORT to another port when running both backends locally. The application runs directly with Node.js. Development mode supports automatic restart.

```powershell
npm run start:dev
```

Sequelize models map to the existing MySQL tables and columns. Migrations run through Umzug with Sequelize and track execution in `SequelizeMeta`. A fresh database can optionally be populated using `npm run db:seed`.

JSON API responses format dates as `DD-MM-YYYY`, times as `HH:mm:ss`, and timestamps as `DD-MM-YYYY HH:mm:ss`. Timestamps with a timezone are shown in UTC. Inspection date inputs also accept `DD-MM-YYYY` and `DD-MM-YYYY HH:mm:ss` in UTC, alongside ISO dates.

## Docker Compose

Set `DATABASE_URL` in `.env` to a MySQL database reachable from the container. If MySQL runs on the Docker host, use `host.docker.internal` as the URL host instead of `127.0.0.1`. For the local demo database, use `gpi_new_demo` as the database name. On UAT, use the UAT MySQL host and database. Compose starts Redis. The default published API URL is `http://localhost:86/api`. Set `GPI_HTTP_PORT` in `.env` to change the host port.

For an existing UAT deployment, reuse the working NestJS `.env` as the Express project's `.env`. To keep it at its original path, set `GPI_ENV_FILE` to that path and pass the same path to Compose's `--env-file` so Redis gets the matching settings. Compose defaults to production OTP even if the env file contains the local `AUTH_OTP_MODE=development` setting. For a local Docker demo that uses the fixed OTP, set both `NODE_ENV=development` and `GPI_DOCKER_OTP_MODE=development`.

The default container names are `gpi-backend-nest` and `gpi-redis`, matching the existing deployment. Stop the NestJS Compose stack first if it is running as a separate project on the same host. Keep its volumes when stopping it.

```sh
docker compose up -d --build node-express
docker compose logs -f node-express
```

For an existing database, the app container starts with `RUN_MIGRATE=false` by default, matching the old NestJS deployment. Set `RUN_MIGRATE=true` in `.env` to run migrations before Express starts. You can also run migrations separately with `docker compose run --rm --no-deps node-express npm run db:migrate:deploy`. A new database needs migrations before it can serve application requests. The account used for migrations needs schema migration permissions.

Use `curl -i --max-time 10 http://127.0.0.1:86/api/` from the Docker host to verify HTTP access. Substitute your configured `GPI_HTTP_PORT` if it differs.

To preview or import the bundled snapshot, place `database/uat-snapshot.json` alongside the deployment files. Run pending migrations before importing, then run:

```sh
docker compose run --rm snapshot-seed --preview
docker compose run --rm snapshot-seed
```

The import replaces rows in the database selected by `DATABASE_URL`. Set `DEMO_USER_PASSWORD` in `.env` before importing. All seeded users use that password to log in. Compose mounts the snapshot read-only for the seed command. On Linux, grant the container user (UID 1000) read access to the fixture. The application image excludes the fixture and `.env`. Named volumes persist Redis data, inspection uploads and application logs.

If seeding reports an unexpected required column or a missing column, run the Express migrations against the same `DATABASE_URL` before retrying. The seeder reports schema differences before deleting any target rows.

## UAT demo data

Set `UAT_DATABASE_URL` to the migrated UAT MySQL database and provide `DEMO_USER_PASSWORD` (at least eight characters) through the server's environment or secret manager. Then run:

```powershell
npm run db:seed:uat
```

The seeder creates synthetic role accounts, an institute, an SPCB, allocated industries, and draft and submitted mobile inspections for each available state. Inspection rows reference seeded industries by `unit_code`. The command prints demo account emails and unit codes. Reruns preserve existing passwords, profiles and allocations. For interactive login, UAT's OTP delivery must be usable for the demo accounts.

To export source database rows, run the command below where `DATABASE_URL` points to the source. It writes `database/uat-snapshot.json`. Move any earlier export out of that path before exporting again.

```powershell
npm run db:seed:uat:snapshot -- --export
```

The project includes `database/uat-snapshot.json` with the exported application rows. Deploy the project and fixture through private channels because the fixture contains contact details. The import uses the server’s existing `DATABASE_URL` and replaces all rows in the 13 application tables in one transaction, even when the target is the database that supplied the export. For a live import, remove the fixture from the deployment and set `SOURCE_DATABASE_URL` to the source database. Run the preview before replacing the target data:

```powershell
npm run db:seed:uat:snapshot -- --preview
npm run db:seed:uat:snapshot
```

The import uses database-generated IDs and remaps related records to those IDs. It preserves unit codes, profiles, allocations, and inspection records. In the bundled snapshot, the CPCB Admin account uses `cpcb.it@gov.in` and mobile `9651044338`. Use a restricted UAT instance because the snapshot includes contact details. The import requires `DEMO_USER_PASSWORD`, which becomes the login password for all imported users. Login still uses the configured OTP flow. The command copies photo metadata. To display actual photos, populate the UAT inspection upload directory with the corresponding source files. Migration history is managed independently by the UAT migration runner.

## Login modes

The existing fixed OTP is available through `AUTH_OTP_MODE=development`. This mode stores and verifies `123456` and skips SMS delivery. The example environment selects this mode for local compatibility.

`AUTH_OTP_MODE=production` generates a six-digit OTP, sends it through the configured SMS service and verifies the stored value. If AUTH_OTP_MODE is omitted, production behavior applies. NODE_ENV=production requires production OTP mode. Captcha, OTP expiry, refresh rotation, access-token revocation and login rate limits use Redis. Email delivery remains part of user creation.

## Structure

```text
src/
  app.js                  Express application and middleware
  server.js               Startup, connections and graceful shutdown
  container.js            Explicit service construction and dependency injection
  routes/                 API routers registered by index.js
  config/                 Environment configuration
  common/
    errors.js             HTTP errors and validation error formatting
    http/                 Async controller handlers and binary responses
    middleware/           Authentication, rate limiting, validation and logging
    utils/                Response envelope and snake_case conversion
  modules/
    auth/                 Login, OTP, tokens and profile
    captcha/              Captcha generation and verification
    user/                 User/inspection-officer management
    institute/            Institute management
    industry/             Industries and allocations
    sector/               Sector management
    spcb/                 SPCB management
    master-data/          Roles, states, districts, tributaries and statuses
    inspections/          Mobile inspections and photographs
    reports/              Inspection summaries and filtered industry reports
  services/               Sequelize, Redis, JWT, logging, SMS, email and shared logic
database/                 Sequelize models, migrations and JavaScript seeders
api-examples/             Postman collections, payloads and field mapping
test/                     HTTP contract and optional MySQL integration tests
```

Each module has an Express router, controller and service. Routers apply authentication, DTO validation and uploads. Controllers assemble the existing response envelopes. Services own business rules and persistence. The project uses Express directly and has no NestJS runtime dependencies.

## APIs and payloads

- `API_ROUTES.md` lists all 68 routes, HTTP success codes and authentication requirements.
- `api-examples/gpi-express.postman_collection.json` contains the complete API collection and sector workflows.
- `MOBILE_INSPECTION_API.md` documents mobile inspection payloads.

Requests retain their existing input naming. Management/auth DTOs generally use camelCase and inspection DTOs use snake_case. Successful response data uses snake_case. The existing envelope is preserved.

Select actual IDs, values and files before running Postman requests. Use the master-data endpoints to obtain configured IDs. Sector workflows capture report IDs and versions automatically. General API requests use the collection's shared ID variables.

## Verification

```powershell
npm run check
npm test
```

The standard suite checks Express routes with service doubles, authentication boundaries, validation, rate limits, response formatting and business rules. The MySQL integration suite is skipped until GPI_TEST_DATABASE_URL is set.

For database integration tests, create an empty local MySQL database with a name starting with `gpi_express_test_` and set its connection URL explicitly.

```powershell
$env:GPI_TEST_DATABASE_URL = "mysql://root:password@127.0.0.1:3306/gpi_express_test_local"
npm run test:integration
```

The integration suite deploys all migrations and creates fixtures in that database. It tests login/token flows, CRUD management, mobile inspection submission, report filtering and unit-code relationships. Redis, email and SMS are test doubles, so the tests send no external messages. Run the suite against a fresh test database for each run.

## Sequelize database management

The existing .env and DATABASE_URL are retained. No client generation or compilation step is needed. The server authenticates its database connection at startup; it never calls sync(), alter, or force. Run migrations explicitly:

```powershell
npm run db:migrate:status
npm run db:migrate:deploy
npm start
```

For an existing Prisma-managed database, the runner checks each successfully completed entry in _prisma_migrations against the SHA-256 checksum of its original SQL. It records verified migrations in SequelizeMeta without replaying their DDL or replacing data. Pending migrations then run normally. The original history is kept. Unknown, edited, or unfinished historical migrations stop adoption. Existing tables without migration history require manual reconciliation. The status command reports recorded Sequelize migrations; legacy entries are adopted when deployment runs.

Each migration has its own dated folder under `database/migrations`. For example, `database/migrations/20260805101115_users/` contains the JavaScript migration and its matching SQL file. Keep the folder and file stems identical. Umzug uses the JavaScript filename as the migration ID and runs migrations in timestamp order. Existing SQL files retain their original checksums.

New JavaScript migrations export `async up({ context })` and `async down({ context })`. The context is the Sequelize instance. Back up the database before deployment and resolve any partial failure before retrying because MySQL DDL is nontransactional.

DatabaseService exposes native Sequelize models to business services. Shared query helpers handle plain-object serialization and transactional write/read operations. Access scopes use Sequelize Op filters; draft edits use atomic version checks. Models keep all 3,200 reporting fields in explicit columns across the existing tables, with unit_code referencing industries.unit_code on all 70 reporting tables.
