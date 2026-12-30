const db = require('../src/config/db');

const billingSchema = `
CREATE TABLE IF NOT EXISTS billing (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number VARCHAR(20) UNIQUE NOT NULL,
  patient_id INT NOT NULL,
  doctor_id INT,
  appointment_id INT,
  admission_id INT,
  bill_date DATE NOT NULL,
  due_date DATE,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  discount DECIMAL(10, 2) DEFAULT 0.00,
  tax_amount DECIMAL(10, 2) DEFAULT 0.00,
  net_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  payment_status ENUM('Paid', 'Pending', 'Overdue', 'Cancelled') DEFAULT 'Pending',
  payment_method VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  isactive TINYINT DEFAULT 1
);
`;

const billingItemsSchema = `
CREATE TABLE IF NOT EXISTS billing_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  billing_id INT NOT NULL,
  description VARCHAR(255) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  FOREIGN KEY (billing_id) REFERENCES billing(id) ON DELETE CASCADE
);
`;

const runMigration = async () => {
    try {
        console.log("Starting migration...");
        
        await db.promise().query(billingSchema);
        console.log("Table 'billing' created successfully.");
        
        await db.promise().query(billingItemsSchema);
        console.log("Table 'billing_items' created successfully.");
        
        console.log("Migration completed.");
        process.exit(0);
    } catch (err) {
        console.error("Migration failed:", err);
        process.exit(1);
    }
};

runMigration();
