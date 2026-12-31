-- MySQL 8. Run after the Phase 1 schema and billing migration on a backed-up copy.
-- NULL snapshots identify historical records. Never assume a contemporary rate or a zero deposit.
SET @ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns
  WHERE table_schema=DATABASE() AND table_name='admissions' AND column_name='bed_daily_rate'),
  'SELECT 1', 'ALTER TABLE admissions ADD COLUMN bed_daily_rate DECIMAL(10,2) NULL');
PREPARE upgrade FROM @ddl;
EXECUTE upgrade;
DEALLOCATE PREPARE upgrade;

SET @ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns
  WHERE table_schema=DATABASE() AND table_name='billing' AND column_name='deposit_amount'),
  'SELECT 1', 'ALTER TABLE billing ADD COLUMN deposit_amount DECIMAL(10,2) NULL');
PREPARE upgrade FROM @ddl;
EXECUTE upgrade;
DEALLOCATE PREPARE upgrade;

CREATE TABLE IF NOT EXISTS patient_registration_guard (
  id TINYINT PRIMARY KEY
) ENGINE=InnoDB;
INSERT INTO patient_registration_guard (id) VALUES (1) ON DUPLICATE KEY UPDATE id=1;

CREATE TABLE IF NOT EXISTS billing_entries (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  billing_id INT NOT NULL,
  kind ENUM('payment','refund') NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  method VARCHAR(50) NOT NULL,
  request_id VARCHAR(64) NOT NULL,
  recorded_by INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY entry_request (billing_id, request_id),
  FOREIGN KEY (billing_id) REFERENCES billing(id),
  FOREIGN KEY (recorded_by) REFERENCES users(user_id),
  CHECK (amount > 0)
) ENGINE=InnoDB;

-- Duration snapshots, one-time recovery, protected reports and pharmacy inventory
SET @ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns
  WHERE table_schema=DATABASE() AND table_name='appointments' AND column_name='slot_minutes'),
  'SELECT 1', 'ALTER TABLE appointments ADD COLUMN slot_minutes SMALLINT UNSIGNED NULL');
PREPARE upgrade FROM @ddl;
EXECUTE upgrade;
DEALLOCATE PREPARE upgrade;

CREATE TABLE IF NOT EXISTS password_resets (
  user_id INT PRIMARY KEY, token_digest CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS lab_reports (
  testid INT PRIMARY KEY, document MEDIUMBLOB NOT NULL, uploaded_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (testid) REFERENCES labtest(testid), FOREIGN KEY (uploaded_by) REFERENCES users(user_id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS medicines (
  medicine_id INT AUTO_INCREMENT PRIMARY KEY, medicine_name VARCHAR(150) NOT NULL,
  generic_name VARCHAR(150), brand_name VARCHAR(150), dosage_forms VARCHAR(150),
  composition VARCHAR(255), manufacturer VARCHAR(150), description TEXT, item_type VARCHAR(80),
  category_name VARCHAR(100), is_active TINYINT NOT NULL DEFAULT 1
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS medicine_batches (
  batch_id INT AUTO_INCREMENT PRIMARY KEY, medicine_id INT NOT NULL, batch_number VARCHAR(80) NOT NULL,
  manufacture_date DATE, expiry_date DATE NOT NULL, purchase_price DECIMAL(10,2), selling_price DECIMAL(10,2),
  mrp DECIMAL(10,2), rack_location VARCHAR(100), gst_percentage DECIMAL(5,2), discount_percentage DECIMAL(5,2),
  quantity_total INT NOT NULL, quantity_available INT NOT NULL,
  UNIQUE KEY medicine_lot (medicine_id,batch_number), FOREIGN KEY (medicine_id) REFERENCES medicines(medicine_id),
  CHECK (quantity_available BETWEEN 0 AND quantity_total)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS stock_movements (
  id BIGINT AUTO_INCREMENT PRIMARY KEY, batch_id INT NOT NULL, quantity_delta INT NOT NULL,
  reason VARCHAR(200) NOT NULL, recorded_by INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES medicine_batches(batch_id), FOREIGN KEY (recorded_by) REFERENCES users(user_id)
) ENGINE=InnoDB;
