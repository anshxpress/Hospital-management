# Hospital Management System

The React client and Express API use MySQL 8. The project includes role-based portals, scheduling, clinical visits, prescriptions, laboratory reports, billing, pharmacy and patient access management. Sprint 5 adds purchase orders, dispensing and sales, lab stock, equipment service logs and workload reporting.

## Start locally

Install Node.js 22 and MySQL 8 with `mysqld` on your PATH. Run these commands from the repository root.

```sh
npm ci --prefix HMS/hospital_hms
npm ci --prefix HMS/hospital_hms_api
npm run local --prefix HMS/hospital_hms_api
```

Open [the workstation app](http://localhost:5173/login) after initialization. Each installation generates its own credentials in `HMS/hospital_hms_api/.hms.local/accounts.local`. Keep this file private. The first launch creates a separate MySQL installation on loopback with no patient records. Use synthetic data for development.

For an existing Sprint 4 workstation, run `npm run local --prefix HMS/hospital_hms_api -- --upgrade-sprint5` once to upgrade the private local database. The [setup guide](HMS/hospital_hms_api/README.md) covers other installations.

For a disposable installation with sample visits, use `npm run demo --prefix HMS/hospital_hms_api`. Demo accounts only work at [the demo login](http://127.0.0.1:5184/login).

See the [API and setup guide](HMS/hospital_hms_api/README.md) for database requirements, access assignments, migrations and testing.

## Before sharing code

Run `node check-share.cjs` from the Git checkout and review `git status --short` and `git diff --cached --stat`. The check flags ignored files still tracked by Git, selected credential patterns, filled-in templates and saved Postman credentials. It checks the working tree and staged changes. It does not review earlier commits or the contents of binary documents.

Keep secrets in private local configuration. Only public values belong in Vite variables. Keep patient data, uploads, database exports, recovery links and populated API client environments out of source control. New SQL migrations require an explicit exception in the root ignore file after review.
