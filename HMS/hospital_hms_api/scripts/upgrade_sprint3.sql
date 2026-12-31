-- Run after upgrade_sprint2.sql. Explicit assignments only. Never infer identity from IDs or names.
CREATE TABLE IF NOT EXISTS doctor_accounts (
  user_id INT PRIMARY KEY, doctor_id INT NOT NULL UNIQUE, linked_by INT NOT NULL,
  linked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id), FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS consultations (
  appointment_id INT PRIMARY KEY, author_id INT NOT NULL, version INT NOT NULL DEFAULT 1,
  complaint TEXT NOT NULL, findings TEXT NOT NULL, diagnosis TEXT NOT NULL, plan TEXT NOT NULL,
  follow_up DATE, medicines JSON NOT NULL,
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, signed_at DATETIME,
  signed_name VARCHAR(150), registration VARCHAR(100),
  withdrawn_at DATETIME, withdrawn_by INT, withdrawal_reason VARCHAR(500),
  FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id),
  FOREIGN KEY (author_id) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clinical_addenda (
  id INT AUTO_INCREMENT PRIMARY KEY, appointment_id INT NOT NULL, author_id INT NOT NULL,
  note TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES consultations(appointment_id),
  FOREIGN KEY (author_id) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clinical_orders (
  testid INT PRIMARY KEY, appointment_id INT NOT NULL, ordered_by INT NOT NULL,
  reviewed_at DATETIME, reviewed_by INT,
  FOREIGN KEY (testid) REFERENCES labtest(testid),
  FOREIGN KEY (appointment_id) REFERENCES consultations(appointment_id),
  FOREIGN KEY (ordered_by) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS doctor_leave (
  id INT AUTO_INCREMENT PRIMARY KEY, doctor_id INT NOT NULL, requested_by INT NOT NULL,
  start_date DATE NOT NULL, end_date DATE NOT NULL, reason VARCHAR(500) NOT NULL,
  status ENUM('Pending','Approved','Declined','Cancelled') NOT NULL DEFAULT 'Pending',
  decided_by INT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX availability (doctor_id,status,start_date,end_date),
  FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id),
  FOREIGN KEY (requested_by) REFERENCES users(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS visit_reviews (
  appointment_id INT PRIMARY KEY, user_id INT NOT NULL, rating TINYINT NOT NULL,
  feedback VARCHAR(1000) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id), CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS doctor_preferences (
  user_id INT PRIMARY KEY, visit_filter ENUM('Today','Upcoming','All') NOT NULL DEFAULT 'Today',
  FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB;
