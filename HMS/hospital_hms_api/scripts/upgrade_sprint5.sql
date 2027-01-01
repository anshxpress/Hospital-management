-- Additive migration after Sprint 4. Existing stock and clinical records are preserved.
CREATE TABLE IF NOT EXISTS department_preferences (
  user_id INT NOT NULL, area ENUM('pharmacy','lab') NOT NULL,
  warning_days INT NOT NULL DEFAULT 30, show_queue TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY(user_id,area), FOREIGN KEY(user_id) REFERENCES users(user_id),
  CHECK(warning_days BETWEEN 1 AND 365)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pharmacy_orders (
  id INT AUTO_INCREMENT PRIMARY KEY, medicine_id INT NOT NULL, supplier VARCHAR(150) NOT NULL,
  quantity INT NOT NULL, unit_cost DECIMAL(10,2) NOT NULL,
  status ENUM('Open','Received','Cancelled') NOT NULL DEFAULT 'Open', batch_id INT UNIQUE,
  created_by INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, closed_by INT, closed_at DATETIME,
  FOREIGN KEY(medicine_id) REFERENCES medicines(medicine_id), FOREIGN KEY(batch_id) REFERENCES medicine_batches(batch_id),
  FOREIGN KEY(created_by) REFERENCES users(user_id), FOREIGN KEY(closed_by) REFERENCES users(user_id),
  CHECK(quantity>0 AND unit_cost>=0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pharmacy_dispenses (
  id INT AUTO_INCREMENT PRIMARY KEY, appointment_id INT NOT NULL, line_number INT NOT NULL,
  prescribed VARCHAR(150) NOT NULL, batch_id INT NOT NULL, quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL, method ENUM('Cash','Card','Transfer','No charge') NOT NULL,
  recorded_by INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_fill (appointment_id,line_number),
  FOREIGN KEY(appointment_id) REFERENCES consultations(appointment_id),
  FOREIGN KEY(batch_id) REFERENCES medicine_batches(batch_id), FOREIGN KEY(recorded_by) REFERENCES users(user_id),
  CHECK(quantity>0 AND line_number>0 AND unit_price>=0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lab_lots (
  id INT AUTO_INCREMENT PRIMARY KEY, item VARCHAR(120) NOT NULL, lot VARCHAR(80) NOT NULL,
  unit VARCHAR(32) NOT NULL, expiry DATE NOT NULL, quantity INT NOT NULL, reorder_level INT NOT NULL,
  version INT NOT NULL DEFAULT 1, UNIQUE KEY stock_lot(item,lot),
  CHECK(quantity>=0 AND reorder_level>=0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lab_movements (
  id INT AUTO_INCREMENT PRIMARY KEY, lot_id INT NOT NULL, delta INT NOT NULL, balance INT NOT NULL,
  reason VARCHAR(200) NOT NULL, recorded_by INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(lot_id) REFERENCES lab_lots(id), FOREIGN KEY(recorded_by) REFERENCES users(user_id),
  CHECK(delta<>0 AND balance>=0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lab_equipment (
  id INT AUTO_INCREMENT PRIMARY KEY, asset_tag VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL, location VARCHAR(100) NOT NULL,
  status ENUM('Available','Maintenance','Out of service','Retired') NOT NULL, service_due DATE NOT NULL,
  version INT NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lab_service_events (
  id INT AUTO_INCREMENT PRIMARY KEY, equipment_id INT NOT NULL,
  status VARCHAR(40) NOT NULL, location VARCHAR(100) NOT NULL, service_due DATE NOT NULL, note VARCHAR(300) NOT NULL,
  recorded_by INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(equipment_id) REFERENCES lab_equipment(id), FOREIGN KEY(recorded_by) REFERENCES users(user_id)
) ENGINE=InnoDB;
