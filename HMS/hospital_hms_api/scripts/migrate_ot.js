const db = require('../src/config/db');

const migrate = async () => {
    try {
        console.log('Starting OT migration...');

        // 1. Create OTs table
        const createOTsTable = `
            CREATE TABLE IF NOT EXISTS ots (
                ot_id INT AUTO_INCREMENT PRIMARY KEY,
                ot_name VARCHAR(255) NOT NULL,
                location VARCHAR(255),
                status ENUM('Available', 'Occupied', 'Maintenance') DEFAULT 'Available',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `;

        // 2. Create OT Equipments table
        const createOTEquipmentsTable = `
            CREATE TABLE IF NOT EXISTS ot_equipments (
                equipment_id INT AUTO_INCREMENT PRIMARY KEY,
                equipment_name VARCHAR(255) NOT NULL,
                ot_id INT DEFAULT NULL,
                ot_condition ENUM('Good', 'Repair Required', 'Broken') DEFAULT 'Good',
                status ENUM('In Use', 'Available', 'Maintenance') DEFAULT 'Available',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (ot_id) REFERENCES ots(ot_id) ON DELETE SET NULL
            )
        `;

        await db.promise().query(createOTsTable);
        console.log('ots table created/exists.');

        await db.promise().query(createOTEquipmentsTable);
        console.log('ot_equipments table created/exists.');

        console.log('Migration completed successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
};

migrate();
