-- Run against a backed-up copy of the existing HMS database first.
-- Existing appointments, patients, users and refresh_tokens tables are required.
-- The script leaves existing values unchanged. Re-running it is safe.
-- Run patient_access.sql before this script.
SET @appointment_ddl = IF(
  EXISTS(SELECT 1 FROM information_schema.columns
    WHERE table_schema=DATABASE() AND table_name='appointments' AND column_name='appointment_type'),
  'SELECT 1',
  'ALTER TABLE appointments ADD COLUMN appointment_type VARCHAR(40) DEFAULT NULL'
);
PREPARE hms_appointment_upgrade FROM @appointment_ddl;
EXECUTE hms_appointment_upgrade;
DEALLOCATE PREPARE hms_appointment_upgrade;
