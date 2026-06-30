const db = require("../config/db");

async function migrate() {
  try {
    console.log("Starting payment columns migration...");

    // 1. Add payment_id to orders table
    console.log("Adding payment_id column to orders table...");
    await db.query(`
      ALTER TABLE orders 
      ADD COLUMN payment_id VARCHAR(255) NULL;
    `).catch(err => {
      if (err.code === 'ER_DUP_FIELDNAME' || err.message.includes('Multiple primary key defined') || err.message.includes('Duplicate column name')) {
        console.log("Column payment_id already exists.");
      } else {
        throw err;
      }
    });

    // 2. Add payment_method to orders table
    console.log("Adding payment_method column to orders table...");
    await db.query(`
      ALTER TABLE orders 
      ADD COLUMN payment_method VARCHAR(50) DEFAULT 'monetbil';
    `).catch(err => {
      if (err.code === 'ER_DUP_FIELDNAME' || err.message.includes('Duplicate column name')) {
        console.log("Column payment_method already exists.");
      } else {
        throw err;
      }
    });

    console.log("Payment columns migration completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

migrate();
