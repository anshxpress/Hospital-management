-- Grant rows explicitly using the user's current role. No implicit ID matching.
CREATE TABLE IF NOT EXISTS patient_access (
  user_id BIGINT NOT NULL,
  user_type VARCHAR(32) NOT NULL,
  patient_id BIGINT NOT NULL,
  PRIMARY KEY (user_id, user_type, patient_id),
  KEY patient_lookup (patient_id)
) ENGINE=InnoDB;
