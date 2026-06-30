const db = require("../config/db");

async function migrate() {
  try {
    console.log("Starting migration...");

    // 1. Add last_login to admins table
    console.log("Adding last_login column to admins table...");
    await db.query(`
      ALTER TABLE admins 
      ADD COLUMN IF NOT EXISTS last_login DATETIME NULL;
    `).catch(err => {
      if (err.code === 'ER_DUP_FIELDNAME') {
        console.log("Column last_login already exists.");
      } else {
        throw err;
      }
    });

    // 2. Create admin_activities table
    console.log("Creating admin_activities table...");
    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_activities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_id INT NOT NULL,
        action_type VARCHAR(50) NOT NULL,
        target_id VARCHAR(50),
        target_type VARCHAR(50),
        description TEXT,
        ip_address VARCHAR(45),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
      );
    `);

    console.log("Migration completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

migrate();
