# HMS Phase 1 development guide

The Express API and React client now share one session flow. This branch is for development and testing. Review access assignments, the existing database and billing rules before using it with hospital records.

## Local setup

Use Node 22 and MySQL 8. Run `npm ci` in both `hospital_hms_api` and `hospital_hms` on a fresh checkout. Each directory has an `.env.example`. Copy only missing values into a local `.env`. Keep passwords and signing secrets out of version control.

- In the API directory configure the database, port, and comma-separated `FRONTEND_ORIGINS`. Use distinct random access and refresh signing secrets. Preserve the existing `SECRET_KEY` for installed password hashes. Coordinate rotation of any previously committed database password with the database owner.
- In the client set `VITE_API_BASE_URL` to the API origin, without an `/api` suffix. The default development ports are 5173 for Vite and 4000 for Express. Use the same hostname for both. The cookie is HTTP-only, SameSite Lax and secure in production. Deploy behind HTTPS on the same site.
- Start the API with `npm start` and the client with `npm run dev` in separate terminals. The root health response confirms the HTTP server is listening. It does not check the database.

## Database setup

### Existing installation

1. Compare a backed-up staging copy with `scripts/core.sql`. Check column names, types, constraints, status values and InnoDB support. The baseline was derived from the application queries. It has not been compared with a live hospital schema.
2. In the selected staging database, run `scripts/patient_access.sql` and then `scripts/upgrade_phase1.sql`. These scripts add the assignment table and missing appointment type column. The former empty dump contains no usable schema. Keep the original database and existing patient identifiers intact.
3. Verify `refresh_tokens.id` auto-increments, `token` holds at least 64 characters, `is_revoked` defaults to zero, and the timestamps match the server timezone. Old sessions must sign in again. Test the original login password pepper against a dedicated test account.
4. Run `npm run db:check` with the API environment pointing to the staging database. It reads MySQL metadata only and exits with a nonzero status if required tables, columns or selected transaction and length checks fail. It does not inspect patient data or write to the database. Compare status values, data types, indexes, defaults and foreign keys separately. Check booking rules and role assignments before rollout. The application never infers a patient relationship from matching user and patient numbers. No assignments are created by the upgrade. Check historical rows where a legacy patient write produced only a user account.
5. The API never migrates a database at startup. Apply approved changes separately. If rollout fails, restore the previous build and staging snapshot together before retrying.

### Empty development database

Run `scripts/core.sql` once in the empty database, followed by `scripts/patient_access.sql`. The appointment type column is included. With the development database selected through the local API environment, run `node scripts/migrate_billing.js` and `node scripts/migrate_ot.js`. This provides the tables used by the Phase 1 workflows. The development baseline includes supporting tables for notices, cities, complaints, profiles, contacts and testimonials. Their UI work remains outside Phase 1.

Provision an administrator through the organization's account setup process. The application expects a bcrypt hash of the password followed by the existing server pepper. No demo account is seeded. The integration tests provision their own temporary accounts automatically.

## Access decisions to review

All non-authentication business routes require a current bearer token, active account and non-revoked session. An administrator can access all mounted business routers. Other access is restricted as follows.

| Role | Access |
| --- | --- |
| Receptionist | Patient registration and editing, appointments, doctor and schedule lookup, cities |
| Doctor | Assigned patient records and insurance |
| Patient or legacy USER | Assigned records through /api/patients |
| Insurance | Assigned patient summaries and insurance |
| Accountant | Billing, settings lookup, patient summaries and doctor directory |
| Lab | Laboratory queue, requests, results and history |
| HR | Department lookup |
| Pharmacy | No pharmacy business API enabled in this phase |

Receptionists cannot deactivate patients. In Admin → Users, choose Patient access next to an eligible account. Confirm the account, patient ID and phone before granting or removing a record. The API supports listing current assignments with `GET /users/:userId/patients`. Administrators grant a documented association with `PUT /users/:userId/patients/:patientId` and revoke it with `DELETE` on the same path. The grant is bound to the account's role. Role changes remove existing assignments and revoke sessions. Password resets and disabled accounts also revoke sessions. The local login limiter is per API process and client IP. Multi-instance deployments need shared enforcement.

## Interface reference

Use the API origin as the base. The checked-in Postman collection includes safe lookup examples plus login, refresh and logout. Supply credentials from a private local environment and run against synthetic records. The full collection assumes an admin account. Clear tokens before sharing any collection.

| Operation | Request | Behavior |
| --- | --- | --- |
| Sign in | POST /api/auth/login | JSON usernameOrEmail and password. Returns data.accessToken and data.user, sets a refresh cookie |
| Renew session | GET /api/auth/refresh | Requires the cookie. Returns the current user and a new bearer token |
| End session | POST /api/auth/logout | Revokes the session and clears the cookie |
| Patients | GET or POST /api/patients, GET or PUT or DELETE /api/patients/:id | Accepts full_name and mobile, with name and phone aliases. Legacy /patients routes use the same records |
| Doctors | GET or POST /api/doctors, GET or PUT or DELETE /api/doctors/:id | Legacy /api/admindoctors remains available |
| Outpatient hours | GET or POST /api/schedules, PUT or DELETE /api/schedules/:id | Full English weekday names and 24-hour times. Configure weekly hours on the admin doctor profile |
| Availability | GET /api/appointments/slots?doctor_id=1&date=2099-01-05 | Returns available HH:mm values. Uses database time and weekday. No hours means no slots |
| Visits | GET /api/appointments?range=today | Also supports history and upcoming. Create with patient_id, doctor_id, date, time, type and notes |
| Appointment status | PATCH /api/appointments/:id/status | Submit status. DELETE cancels and preserves history |
| IPD | POST /api/ipd/admit, GET /api/ipd/list, GET /api/ipd/:id | Admission requires patient_id, doctor_id, admission_type, room_id and bed_id |
| Charges | POST /api/ipd/add-treatment or /api/ipd/add-service | Uses an active admission and its assigned doctor |
| Discharge | POST /api/ipd/discharge, GET /api/ipd/discharges | Send admission_id. The server releases the recorded bed in the same transaction |
| Laboratory | POST /api/lab/requests, GET /api/lab/pendingtests, PUT /api/lab/updatelabtest | Completion requires testid, performedby, reportdate and reportlink. Legacy /labtest remains available |
| Invoices | GET /api/billing/sources/:patientId, GET or POST /api/billing, GET or PUT or DELETE /api/billing/:id | Import completed visit fees or discharged inpatient treatments and services. Review line items before issuing |

The canonical patient and appointment lists use a data property. Existing laboratory and IPD endpoints retain their direct list formats. Errors carry success=false, status and message. A 401 requires a session refresh, a 403 indicates insufficient privileges and a 409 indicates conflicting state.

Billing computes line values from quantity and unit price. Tax and discount are entered amounts. Imported charges can be reviewed and adjusted. Bed-day pricing, deposits, payments and refunds require separate reconciliation. Issued invoice edits are limited to status, payment method and notes. Invoice deletion marks the record inactive.

## Verification

Run `npm run build` in the client directory and `npm test` in the API directory. The integration suite requires `mysqld` on PATH. It initializes a separate temporary MySQL directory, listens on a loopback port, selects a synthetic database and cleans it up on completion. It never uses the application's configured database. An intentional ER_SIGNAL_EXCEPTION during the rollback test simulates a failed discharge.

The tests cover session revocation, role enforcement, patient associations, duplicate bookings, bed contention, rollback, laboratory integrity and invoice totals. The build checks TypeScript and Vite. Staging migration and local policy validation remain outstanding.

### Browser workflows

Run `npm run test:browser` in the client directory after installing both workspaces. The suite uses Playwright Core with installed Chrome. Set `HMS_BROWSER=msedge` to use Edge. A temporary Vite server, Express API and MySQL instance run on loopback with synthetic accounts. The browser blocks external requests. The suite covers scheduling, registration, check-in, insurance, assignments, admissions, discharge, laboratory results, invoice imports, the print request and session handling. Printing is intercepted so the suite never contacts a printer.
