-- Apply after Sprint 3. Patient links are still granted only by administrators.
CREATE TABLE IF NOT EXISTS patient_preferences (
  user_id INT PRIMARY KEY,
  default_patient_id INT NULL,
  appointment_reminders TINYINT NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (default_patient_id) REFERENCES patients(patient_id)
) ENGINE=InnoDB;

-- An external payment reference never changes a balance until accounting confirms receipt.
CREATE TABLE IF NOT EXISTS payment_submissions (
  id INT AUTO_INCREMENT PRIMARY KEY, billing_id INT NOT NULL, submitted_by INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL, reference_code VARCHAR(80) NOT NULL UNIQUE,
  status ENUM('Pending','Confirmed','Declined') NOT NULL DEFAULT 'Pending',
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, reviewed_at DATETIME, reviewed_by INT,
  INDEX invoice_review (billing_id,status),
  FOREIGN KEY (billing_id) REFERENCES billing(id), FOREIGN KEY (submitted_by) REFERENCES users(user_id),
  FOREIGN KEY (reviewed_by) REFERENCES users(user_id), CHECK(amount>0)
) ENGINE=InnoDB;
