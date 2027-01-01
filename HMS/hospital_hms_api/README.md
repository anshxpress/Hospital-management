# HMS Sprint 5 development guide

The Express API and React client now share one session flow. This branch is for development and testing. Review access assignments, the existing database and billing rules before using it with hospital records.

## Persistent workstation installation

From the API directory, open `Start Local HMS.cmd` or run `npm run local` with Node 22, MySQL 8 on PATH and both workspaces' dependencies installed. Keep the terminal open. Use [the regular sign-in page](http://localhost:5173/login) and the new accounts from `.hms.local/accounts.local`. The first launch may take several minutes. The launcher creates the schema through Sprint 5 and nine role accounts. It creates no clinical profiles or patient records.

- MySQL listens on 127.0.0.1 port 3317. The API on port 4000 uses `hms_app` with read and write permissions on `hms_local`. The root password is stored separately for local administration. Keep all of `.hms.local` private, including backups. The credentials file contains initial passwords only.
- The regular API and schema checker use `.hms.local/app.env` in preference to the original `.env` when this installation exists. Restart any already running API after the first setup. The API root returns `workspace` set to `local` for this configuration. Tests and the disposable demo use separate databases.
- Create additional logins in **Admin → Users → New User**. Link doctor and patient profiles separately in **Patient access**. Use synthetic data for development. Local email recovery is disabled.
- Stop with Ctrl+C and use the same launcher after a restart. Account changes and records persist. The launcher never resets an existing database. If startup reports an incomplete installation, preserve it and review the failure before recovery. Removing the local directory would reselect the original configuration.

## Try the isolated demo

With Node 22, MySQL 8 (`mysqld` on PATH) and both workspaces' dependencies installed, open `Start Demo.cmd` or run `npm run demo` here. Wait for the ready message, then open [the local sign-in page](http://127.0.0.1:5184/login). Use the exact address shown. The launcher builds the client and serves both the client and the API on loopback. It creates a separate, disposable MySQL server, with sample patient, doctor, lab and billing data. It never migrates the configured database.

The launcher creates `demo-accounts.local` here with random passwords for all nine roles. This file is excluded from Git and the Docker context. Keep it local. Use only synthetic data and simulated transfer references. Press Ctrl+C to stop. On restart the demo reuses these credentials and resets all records. To regenerate the demo passwords, rename the accounts file while the demo is stopped.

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
4. Confirm the billing and OT tables are present. If missing, review and run the corresponding migration below. Run `scripts/upgrade_sprint2.sql` on the backed-up staging copy before starting this version. Rerun the current script if you installed the first Sprint 2 changes. It adds nullable snapshots for rates, deposits and appointment durations, a patient registration lock, billing history, password resets, lab reports and inventory tables. If medicine tables already exist, compare their types, keys and constraints with the script first. Existing tables are preserved. It can be run again. MySQL DDL can commit individually, so keep the backup until verification finishes.
5. Run `scripts/upgrade_sprint3.sql` after Sprint 2. The migration adds doctor account links, consultations, clinical orders, addenda, leave, reviews and preferences. It preserves appointments and does not assign any accounts. Confirm that existing foreign key types match the baseline on staging.
6. Apply `scripts/upgrade_sprint4.sql` after Sprint 3 to create patient preferences and payment submissions. Verify the billing and user key types first.
7. Apply `scripts/upgrade_sprint5.sql` after Sprint 4. The seven new tables require the existing user, consultation, medicine and batch keys. The script leaves existing inventory, prescriptions and users unchanged.
8. Run `npm run db:check` with the API environment pointing to the staging database. It reads MySQL metadata only and exits with a nonzero status if required tables, columns or selected transaction and length checks fail. It does not inspect patient data or write to the database. Compare status values, data types, indexes, defaults and foreign keys separately. Check booking rules and role assignments before rollout. The application never infers a patient relationship from matching user and patient numbers. No assignments are created by the upgrade. Check historical rows where a legacy patient write produced only a user account.
9. The API never migrates a database at startup. The workstation launcher provisions new installations and can upgrade its own existing directory when explicitly requested. Apply approved changes separately. If rollout fails, restore the previous build and staging snapshot together before retrying.

### Empty development database

Run `scripts/core.sql` once in the empty database, followed by `scripts/patient_access.sql`. The appointment type column is included. With the development database selected through the local API environment, run `node scripts/migrate_billing.js` and `node scripts/migrate_ot.js`. Then run `scripts/upgrade_sprint2.sql` followed by `scripts/upgrade_sprint3.sql`, `scripts/upgrade_sprint4.sql` and `scripts/upgrade_sprint5.sql` in the same database and verify with `npm run db:check`. The development baseline includes supporting tables for notices, cities, complaints, profiles, contacts and testimonials. Their UI work remains outside Phase 1.

Provision an administrator through the organization's account setup process. The application expects a bcrypt hash of the password followed by the existing server pepper. Only the isolated demo launcher creates demo accounts. The integration tests provision their own temporary accounts automatically.

## Sprint 5 pharmacy and laboratory

For an existing Sprint 4 workstation, run `npm run local -- --upgrade-sprint5` once from this API directory. This option checks the private server data directory on loopback before applying the migration. Normal starts verify the schema without updating it. Test staging separately and keep a verified backup.

### Pharmacy

1. Add a medicine and receive a batch on **Stock**, or place an internal **Purchase order** and receive it in full. Orders record one medicine and one lot per receipt. Suppliers are contacted separately. An open order may be cancelled. Receiving and cancelling are mutually exclusive.
2. Set the final selling price per unit on the batch, including any applicable adjustments. Older unpriced lots require **Edit price** before dispensing. A zero price requires **No charge**.
3. **Prescriptions** shows unfilled lines from completed signed visits for active patients. The doctor's medicine and strength field must match the catalog name followed by the form and strength, ignoring case and redundant spaces. Enter strength once. Ask the prescriber to resolve mismatches. A recorded supply count is fixed. When absent, verify the full quantity with the prescriber first. Check patient identity, the item, strength, quantity and payment at handover.
4. One fill per signed line is supported. Partial fills, substitutions and automatic dose calculations are outside this workflow. One transaction checks the current signature, withdrawal, lot, available units and price, then writes the sale and stock movement. Later withdrawal is flagged in the log. Review stock adjustments separately. Sales record completed payments without collecting card details, charging a payment provider or automatically creating a second patient invoice.

| API under `/api/pharmacy` | Function |
| --- | --- |
| GET /prescriptions | Signed open items and eligible batches |
| POST /dispense | Submit appointment_id, line_number, batch_id, quantity, unit_price, method and verified |
| GET /dispense | Dispense history and sale amounts |
| GET or POST /orders, PUT /orders/:id | Review, place, receive or cancel a purchase order |

### Laboratory

Requests can move from pending to processing before result entry. Completed results remain accessible through test details, patient history and the signed-in PDF endpoint. The workload report groups active requests by category and request date. It shows completed and outstanding counts and average elapsed calendar days where both dates are available.

| API under `/api/lab` | Function |
| --- | --- |
| PUT /requests/:id/start | Mark a pending request as processing |
| GET or POST /stock, POST /stock/:id | Track lots, expiry, integer quantities and reorder levels. Record receipts, usage and discards with a reason and current version. Expired lots permit disposal only. |
| GET or POST /equipment, PUT /equipment/:id | Register equipment and log status, location, maintenance and next service date with a version check. Retirement is final. |
| GET /reports?from=2026-01-01&to=2026-12-31 | Workload by request date. Both bounds are optional and inclusive. |

Both departments support `GET /notifications` and `GET` or `PUT /settings` under their respective API paths. Choose a warning period of 1–365 days and whether to show open work. Notifications are displayed in the app. The inventory and dispensing rules remain independent of those preferences.

## Sprint 4 patient portal

In **Admin → Users → Patient access**, link each patient or legacy USER account to the appropriate active records after checking identity and authorization. Each portal request checks the account and role against these assignments. Patients can choose their default linked record and turn off upcoming visit reminders in Settings. Notifications are shown in the app.

| Endpoint under `/api/portal` | Behavior |
| --- | --- |
| GET /profiles, PUT /:patient/preferences | Linked patients and default profile. Send a boolean `reminders` to save preferences. |
| GET /:patient/doctors, GET /:patient/slots?doctor=1&date=2099-01-05 | Search outpatient doctors and list free times. Pass the existing visit ID in `exclude` when rescheduling. |
| GET /:patient/visits, POST /visits, PUT /visits/:id, DELETE /:patient/visits/:id | List, book, reschedule or cancel. Send patient_id, doctor_id, date, time, type and optional notes. Only future scheduled or confirmed visits can be changed. |
| GET /:patient/records, GET /:patient/labs, GET /:patient/reports/:id | Completed signed visits with prescriptions and amendments, completed tests and authorized PDF downloads. |
| GET /:patient/notifications, GET /:patient/invoices | Updates, itemized bills, balances, receipts and transfer review history. |
| POST /:patient/invoices/:id/submissions | Submit `amount` and `reference_code` for an external transfer already made. Only one pending reference per invoice. |

Accounting must check the transfer independently before choosing **Confirm receipt** or **Decline** on the invoice. The API accepts `PUT /api/billing/:id/submissions/:submission` with status `Confirmed` or `Declined`. Only confirmation posts an entry and updates the balance. The application does not collect card details, initiate transfers or connect to a payment provider.

## Sprint 3 doctor portal

1. Verify the doctor's profile and registration with the hospital. In **Admin → Users → Patient access** on an active doctor account, select that person's doctor profile and choose **Link profile**. Each profile and account can have one link. Verify patient assignments separately and grant access to the appropriate patients. Changing or removing an existing link clears patient assignments and revokes the account's sessions. A booking alone grants no record access.
2. The doctor can add and remove their outpatient hours on **Schedule**. Existing appointments stay booked. A doctor can request leave and cancel pending requests. **Admin → Leaves** approves, declines or cancels doctor leave. Approval requires active visits to be moved first. Approved dates block new slots.
3. Reception checks in the patient on the appointment date. **Doctor → Appointments** lists visits with that doctor for assigned patients. Start from a checked-in or waiting visit. Save a draft before navigating away. Drafts can be resumed after midnight. A version conflict means another save won. Preserve the unsaved text and compare the current record before retrying. Reception cannot cancel or complete a visit while a draft exists.
4. Record a complaint, findings, assessment, plan and optional follow-up. Follow-up records a date only. Scheduling a return visit is separate. Add prescription lines with the clinician's own medicine, dose, route, frequency and duration. No automatic drug, dose, interaction or contraindication checks are provided.
5. From a saved draft, order a lab test. Lab staff use the existing queue to complete it. The doctor's **Lab Reports** and **Notifications** show the order and result. The doctor must have ordered the test through the linked profile and still have patient access to retrieve an uploaded report. External report URLs retain the external host's access rules. Mark reviewed after examining the result.
6. **Sign and complete visit** finalizes the note and prescription, completes the appointment and makes it available to the existing invoice workflow. The application stores the account, signing name, registration and time. This is an internal attestation. Validate signing, prescription and record retention requirements before deployment. There is no external prescribing or pharmacy transmission.
7. **Medical Records** contains signed consultations for active assigned patients, including history from other doctors. The originating doctor can append corrections and withdraw prescriptions with a reason. The original stays in the record. Printing rechecks access and withdrawal status. The print view contains the selected prescription only. A withdrawal does not recall printed copies.
8. A patient account with explicit access can review a completed visit once from its dashboard. The doctor sees the rating and feedback without the patient name. The doctor directory shows average ratings. Notifications are an on-demand list of visit tasks, pending lab reviews and recent leave decisions.

### Sprint 3 API

The following paths are relative to `/api/clinical`. All require an active signed-in account. Clinical actions derive identity from the session and doctor link.

| Method and path | Purpose |
| --- | --- |
| GET or PUT /accounts/:userId | Admin only. Set doctor_id to the numeric doctor ID or null to unlink |
| GET /profile, PUT /preferences | Linked doctor and default visit_filter of Today, Upcoming or All |
| GET /schedule, GET or POST /leaves, PUT /leaves/:id | Weekly hours and leave decisions. Weekly edits use /api/schedules |
| GET /visits, GET /visits/:id | Assigned appointments and consultation detail |
| PUT /visits/:id | Save with version (zero initially), sign boolean, complaint, findings, diagnosis, plan, follow_up and items array. Use the returned version on the next save |
| GET /records?patient=:id | Signed history, prescriptions and addenda. Omit patient for all assigned records |
| POST /visits/:id/addenda, POST /visits/:id/withdraw | Append note or supply withdrawal reason |
| POST /visits/:id/orders, GET /orders | Order with testname, testcategory and priority. Filter the list by patient |
| GET /reports/:id, PUT /orders/:id/review | Download the PDF or acknowledge the result by lab test ID |
| GET /feedback, POST /feedback/:id, GET /reviews | Eligible visits, patient rating and feedback, doctor reviews |

## Sprint 2 rollout checks

- Confirm a unique key on `doctors.license_number` and the expected DECIMAL(10,2) money fields. Review schema mismatches before deployment. Exercise a new registration and a duplicate on staging after running the migration. Keep linked patients and historical invoices intact.
- Review old generated doctor numbers, missing credentials and missing qualifications with the hospital. Staff must compare the registration number with the original certificate. The API accepts up to 100 characters with digits, letters, spaces, periods, slashes and hyphens, requires a digit and rejects the old generated pattern. It does not check a licensing registry.
- Patient matching uses active records, case-insensitive names with collapsed spaces, and mobile digits. Equal dates of birth or either date missing trigger a conflict for the same name and phone. Check the existing record before retrying. Patients with different known birth dates can share a phone and name. The application never merges records automatically.
- Historical invoices with a NULL deposit snapshot remain read-only. Reconcile these separately against receipts and refund records. Review earlier stays missing a rate, a deposit amount or valid timestamps against the original records before importing them. Leave uncertain amounts unset. A verified zero rate or zero deposit is allowed.
- Confirm the bed pricing policy and refund process with the billing office before release. Compare a sample of completed stays and outstanding amounts with expected results on staging. Test restoring the snapshot and previous application build together.

### Database credential cutover

The database owner must rotate the previously committed credential. Provide the replacement through the host secret store or a protected file outside the repository. Set `DB_PASSWORD_FILE` to the file path to override `DB_PASSWORD`. An unreadable or empty file stops startup. Keep the existing login pepper separate. Rehearse on staging first. Switch all API, migration and reporting processes together, restart connection pools, verify `npm run db:check` and a dedicated test login, then retire the old credential and its sessions. Remove stale copies from local environments and deployment jobs. If cutover fails, use a newly issued credential for recovery. The test harness rotates only its disposable instance.

## Recovery email and report storage

Configure `RECOVERY_ORIGIN` as the exact frontend origin without a trailing slash. Production requires HTTPS. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `SMTP_FROM` through the service environment. Port 465 uses implicit TLS. Other ports require STARTTLS. Without the settings the recovery request returns 503. Rehearse delivery on staging with a dedicated account before enabling it.

In Admin → Users, confirm ownership of the address before choosing **Confirm recovery email**. Review any existing `email_verified` values on staging before enabling delivery. Changing the address clears confirmation. Disabling recovery, a password or role change, and disabling the account invalidate pending links. The request response is the same for eligible and unknown addresses. The link contains a one-time token in the URL fragment and expires in 15 minutes. Only a digest is stored. A successful reset revokes sessions. Per-process request limits are supplemented by a one-minute resend delay per account. Use shared gateway limits for multiple replicas.

Lab and admin users can complete a pending test with an existing HTTP(S) link or one PDF of up to 5 MiB. The service checks MIME type, PDF header and end marker. These checks do not scan for malware. Uploaded reports are stored in MySQL with the test ID and uploader, and downloaded as attachments. Plan capacity, backup, retention and scanning for the report store. Allow sufficient request and MySQL packet size for a 5 MiB upload. Existing external links remain subject to the external host's access rules.

## Scheduling and inventory

Weekly hours may touch but cannot overlap for the same doctor and day. Schedule changes preserve existing visits. New bookings and reschedules store the duration selected from the schedule. For older records without a duration, the service uses the longest matching historical or current outpatient slot, then 15 minutes if no hours match. Check earlier appointments and overlapping legacy schedules against local policy. The doctor and patient are both checked at booking, including partial overlaps with a different doctor.

Pharmacy → Medicines creates, edits or archives an item. Pharmacy → Stock receives a new lot and records corrections with a reason and staff identifier. Stock adjustments require the displayed quantity, cannot make stock negative and cannot exceed the received quantity. Lots with remaining stock prevent archiving. Pharmacy → Alerts lists batches with at most 10 units or expiry within 30 days, including expired batches. These are initial thresholds. Stock counts include expired units until the physical stock is reconciled. Prescription dispensing, orders and sales are separate future workflows.

## Access decisions to review

All non-authentication business routes require a current bearer token, active account and non-revoked session. Admin access to the clinical router is limited to profile linking and leave management. Other access is restricted as follows.

| Role | Access |
| --- | --- |
| Receptionist | Patient registration and editing, appointments, doctor and schedule lookup, cities |
| Doctor | Assigned patient records and insurance. Clinical portal actions also require an explicit doctor profile link |
| Patient or legacy USER | Assigned records through /api/patients and /api/portal, self-service appointments, results and billing |
| Insurance | Assigned patient summaries and insurance |
| Accountant | Billing, settings lookup, patient summaries and doctor directory |
| Lab | Laboratory queue, requests, results and history |
| HR | Department lookup |
| Pharmacy or legacy PHARMACIST | Medicines, batch stock, alerts and stock movements |

Receptionists cannot deactivate patients. In Admin → Users, choose Patient access next to an eligible account. Confirm the account, patient ID and phone before granting or removing a record. The API supports listing current assignments with `GET /users/:userId/patients`. Administrators grant a documented association with `PUT /users/:userId/patients/:patientId` and revoke it with `DELETE` on the same path. The grant is bound to the account's role. Role changes remove existing assignments and revoke sessions. Password resets and disabled accounts also revoke sessions. The local login limiter is per API process and client IP. Multi-instance deployments need shared enforcement.

## Interface reference

Use the API origin as the base. The checked-in Postman collection includes safe lookup examples plus login, refresh and logout. Supply credentials from a private local environment and run against synthetic records. The full collection assumes an admin account. Clear tokens before sharing any collection.

| Operation | Request | Behavior |
| --- | --- | --- |
| Sign in | POST /api/auth/login | JSON usernameOrEmail and password. Returns data.accessToken and data.user, sets a refresh cookie |
| Renew session | GET /api/auth/refresh | Requires the cookie. Returns the current user and a new bearer token |
| End session | POST /api/auth/logout | Revokes the session and clears the cookie |
| Recovery | POST /auth/forgot-password or /auth/reset-password | Submit email to request a link, then token and password to reset |
| Dashboard | GET /api/dashboard | Counts and up to ten rows chosen by authenticated role. Doctor, patient and insurance views use patient_access. HR shows departments. Admin, reception and lab retain their own endpoints |
| Medicines | GET or POST /api/medicines, PUT /api/medicines/editMedicine/:id, DELETE /api/medicines/deleteMedicine/:id | Active catalog, update or archive |
| Stock | GET or POST /api/medicines/batches, POST /api/medicines/batches/:id/adjust, GET /api/medicines/movements | Receive with medicine_id, batch_number, expiry_date, quantity_total. For adjustments send expected_quantity, quantity_delta and reason |
| Patients | GET or POST /api/patients, GET or PUT or DELETE /api/patients/:id | Accepts full_name and mobile, with name and phone aliases. Legacy /patients routes use the same records |
| Doctors | GET or POST /api/doctors, GET or PUT or DELETE /api/doctors/:id | Legacy /api/admindoctors remains available |
| Outpatient hours | GET or POST /api/schedules, PUT or DELETE /api/schedules/:id | Full English weekday names and 24-hour times. Configure weekly hours on the admin doctor profile |
| Availability | GET /api/appointments/slots?doctor_id=1&patient_id=1&date=2099-01-05 | Optional patient_id filters conflicts. Use exclude for the appointment being rescheduled. Returns available HH:mm values. Uses database time and weekday. No hours means no slots |
| Visits | GET /api/appointments?range=today | Also supports history and upcoming. Create with patient_id, doctor_id, date, time, type and notes |
| Appointment status | PATCH /api/appointments/:id/status | Submit status. DELETE cancels and preserves history |
| IPD | POST /api/ipd/admit, GET /api/ipd/list, GET /api/ipd/:id | Admission requires patient_id, doctor_id, admission_type, room_id and bed_id |
| Charges | POST /api/ipd/add-treatment or /api/ipd/add-service | Uses an active admission and its assigned doctor |
| Discharge | POST /api/ipd/discharge, GET /api/ipd/discharges | Send admission_id. The server releases the recorded bed in the same transaction |
| Laboratory | POST /api/lab/requests, GET /api/lab/pendingtests, PUT /api/lab/updatelabtest | Completion requires testid, performedby, reportdate and either reportlink in JSON or report as multipart PDF. Legacy /labtest remains available |
| Report download | GET /api/lab/reports/:testid | Authenticated PDF attachment for active completed tests |
| Invoices | GET /api/billing/sources/:patientId, GET or POST /api/billing, GET or PUT or DELETE /api/billing/:id | Import completed visit fees or discharged stay charges, including bed days. Only notes are editable after issue |
| Receipts and refunds | POST /api/billing/:id/entries | Send kind (payment or refund), amount, method and request_id. Retry the same operation with the same ID |

For a consistent JSON response across older and newer routes, send the request header `X-HMS-Envelope: 1` to get success, status and data on successful requests. This does not change binary responses. Without that header the canonical patient and appointment lists use a data property. Existing laboratory and IPD endpoints retain their direct list formats. Errors carry success=false, status and message. A 401 requires a session refresh, a 403 indicates insufficient privileges and a 409 indicates conflicting state.

The server computes line totals in cents. The client sends tax and discount as amounts. The bed rate is saved at admission, falling back to the room rate only if the bed rate is absent. Each started 24-hour period between admission and discharge counts as one day, with a minimum of one. Imported charges are checked again at issue. Use a manual invoice for unrelated charges. New invoices start with no receipts. The admission deposit is credited once against the net amount.

The invoice detail returns `deposit_amount`, `payments`, `refunds`, `balance_due`, `refund_due` and the entry history. A zero balance marks the invoice Paid even if excess deposit remains to be returned. Record only completed transfers. This API does not initiate bank transfers. Payments cannot exceed the remaining debt. Refunds cannot exceed the excess deposit. Use a distinct request ID (8–64 letters, digits, underscores or hyphens) for each transaction. Entry history and funded invoices cannot be deleted through the API.

## Verification

Run `npm run build` in the client directory and `npm test` in the API directory. The integration suite requires `mysqld` on PATH. It initializes a separate temporary MySQL directory, listens on a loopback port, selects a synthetic database and cleans it up on completion. It never uses the application's configured database. An intentional ER_SIGNAL_EXCEPTION during the rollback test simulates a failed discharge.

The tests cover session revocation, role enforcement, patient associations, duplicate bookings, bed contention, rollback, laboratory integrity, invoice totals, repeat migration, concurrent payments, refunds and historical data preservation. The build checks TypeScript and Vite. Staging migration and local policy validation remain outstanding.

### Browser workflows

Run `npm run test:browser` in the client directory after installing both workspaces. The suite uses Playwright Core with installed Chrome. Set `HMS_BROWSER=msedge` to use Edge. A temporary Vite server, Express API and MySQL instance run on loopback with synthetic accounts. The browser blocks external requests. The suite covers scheduling, registration, check-in, insurance, assignments, admissions, discharge, laboratory results, invoice imports, recording a payment, the print request and session handling. The suite covers doctor linking, consultations, signing, prescription print isolation, addenda, leave decisions, lab review, patient feedback, dashboard loading, IPD retry, PDF downloads, stock changes and account recovery. Patient coverage includes booking changes, prescription printing, receipt review by accounting, PDF downloads and saved preferences. A test-only in-memory mailbox captures reset links. Printing is intercepted so the suite never contacts a printer.
