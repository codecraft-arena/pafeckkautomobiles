const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '../.env') });

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
};

async function seedAdmins() {
    let connection;
    try {
        const filePath = path.join(__dirname, '../../Listes des administrateurs.txt');
        const content = fs.readFileSync(filePath, 'utf8');

        const adminBlocks = content.split(/Admin \d+:/).slice(1);
        const admins = [];

        for (const block of adminBlocks) {
            const admin = {};
            const lines = block.split('\n');
            for (const line of lines) {
                const cleanLine = line.trim();
                if (!cleanLine.startsWith('-')) continue;
                
                const parts = cleanLine.split(':');
                if (parts.length < 2) continue;
                
                const label = parts[0].replace('-', '').trim().toLowerCase();
                const value = parts.slice(1).join(':').trim();
                
                if (label === 'nom') {
                    admin.last_name = value;
                } else if (label === 'prenom' || label === 'preno') {
                    admin.first_name = value;
                } else if (label === "nom d'utilisateur") {
                    admin.username = value;
                } else if (label === 'email' || label === 'e-mail') {
                    admin.email = value || null;
                } else if (label === 'mot de passe') {
                    admin.password = value;
                }
            }
            if (admin.username && admin.password) {
                admins.push(admin);
            }
        }

        console.log(`Parsed ${admins.length} admin(s) from credentials file.`);

        connection = await mysql.createConnection(dbConfig);
        console.log('Connected to database.');

        // ============================================================
        // STEP 1: Purge ALL existing admins and their activity logs
        // ============================================================
        console.log('Purging all existing admins from the database...');
        await connection.query('DELETE FROM admin_activities');
        await connection.query('DELETE FROM admins');
        console.log('All previous admins removed.');

        // ============================================================
        // STEP 2: Insert only the authorized admin(s) from the file
        // ============================================================
        for (const admin of admins) {
            const salt = await bcrypt.genSalt(12);
            const password_hash = await bcrypt.hash(admin.password, salt);

            await connection.query(
                'INSERT INTO admins (last_name, first_name, username, email, password_hash) ' +
                'VALUES (?, ?, ?, ?, ?)',
                [admin.last_name, admin.first_name, admin.username, admin.email, password_hash]
            );
            console.log(`✅ Admin "${admin.username}" (${admin.first_name} ${admin.last_name}) inserted.`);
        }

        console.log('\n🔒 Database now contains ONLY the authorized admin(s). Seed complete.');
    } catch (error) {
        console.error('Error seeding admins:', error);
    } finally {
        if (connection) await connection.end();
    }
}

seedAdmins();
