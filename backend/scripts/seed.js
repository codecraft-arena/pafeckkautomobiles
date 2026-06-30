const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true
};

async function seed() {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log('Connected to MySQL database.');

        // Read schema
        const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
        await connection.query(schema);
        console.log('Schema applied.');

        // Read mock data
        const mockDataPath = path.join(__dirname, '../data/mock_db.json');
        const mockData = JSON.parse(fs.readFileSync(mockDataPath, 'utf8'));

        // Clear existing data
        await connection.query('DELETE FROM order_items');
        await connection.query('DELETE FROM orders');
        await connection.query('DELETE FROM products');
        await connection.query('DELETE FROM users');
        await connection.query('DELETE FROM admins');

        // Seed Admins
        for (const admin of mockData.admins) {
            await connection.query(
                'INSERT INTO admins (last_name, first_name, username, email, password_hash) VALUES (?, ?, ?, ?, ?)',
                [admin.last_name, admin.first_name, admin.username, admin.email, admin.password_hash]
            );
        }
        console.log('Admins seeded.');

        // Seed Users
        for (const user of mockData.users) {
            await connection.query(
                'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
                [user.name, user.email, user.password_hash]
            );
        }
        console.log('Users seeded.');

        // Seed existing products
        for (const product of mockData.products) {
            await connection.query(
                'INSERT INTO products (name, category, sub_category, item_condition, price, old_price, description, image_url, images_json, stock, badge, featured, rating, reviews) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    product.name,
                    product.category,
                    product.subCategory || (product.category === 'tech' ? 'gadgets' : 'accessoires'),
                    product.condition || 'neuf',
                    product.price,
                    product.old_price,
                    product.description,
                    product.image_url,
                    JSON.stringify([product.image_url]),
                    product.stock,
                    product.badge,
                    product.featured,
                    product.rating,
                    product.reviews
                ]
            );
        }

        // Seed Hyundai Tucson parts
        const tucsonDir = path.join(__dirname, '../../public/images/products/hyundai/tucson');
        const tucsonFiles = fs.readdirSync(tucsonDir);
        for (const file of tucsonFiles) {
            const partName = file.replace('.png', '').replace(/-/g, ' ').toLowerCase();
            const name = `${partName.charAt(0).toUpperCase() + partName.slice(1)} - Hyundai Tucson`;
            const imgPath = `/images/products/hyundai/tucson/${file}`;
            
            // Map subcategory
            let subCat = 'moteur';
            if (partName.includes('frein') || partName.includes('disque')) subCat = 'freinage';
            else if (partName.includes('suspension')) subCat = 'suspension';
            else if (partName.includes('phare') || partName.includes('eclairage')) subCat = 'eclairage';
            else if (partName.includes('carrosserie') || partName.includes('retro')) subCat = 'carrosserie';
            else if (partName.includes('batterie') || partName.includes('alternateur')) subCat = 'electricite';

            await connection.query(
                'INSERT INTO products (name, category, sub_category, item_condition, price, old_price, description, image_url, images_json, stock, badge, featured, brand, model) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    name,
                    'auto',
                    subCat,
                    'neuf',
                    Math.floor(Math.random() * (50000 - 5000) + 5000),
                    Math.floor(Math.random() * (60000 - 10000) + 10000),
                    `Pièce de rechange d'origine pour Hyundai Tucson: ${partName}. Haute qualité et durabilité.`,
                    imgPath,
                    JSON.stringify([imgPath]),
                    Math.floor(Math.random() * 20 + 5),
                    null,
                    false,
                    'Hyundai',
                    'Tucson'
                ]
            );
        }

        // Seed Hyundai Santa Fe parts
        const santafeDir = path.join(__dirname, '../../public/images/products/hyundai/santafe');
        const santafeFiles = fs.readdirSync(santafeDir);
        for (const file of santafeFiles) {
            const partName = file.replace('.png', '').replace(/-/g, ' ').toLowerCase();
            const name = `${partName.charAt(0).toUpperCase() + partName.slice(1)} - Hyundai Santa Fe`;
            const imgPath = `/images/products/hyundai/santafe/${file}`;

            // Map subcategory
            let subCat = 'moteur';
            if (partName.includes('frein') || partName.includes('disque')) subCat = 'freinage';
            else if (partName.includes('suspension')) subCat = 'suspension';
            else if (partName.includes('phare') || partName.includes('eclairage')) subCat = 'eclairage';
            else if (partName.includes('carrosserie') || partName.includes('retro')) subCat = 'carrosserie';
            else if (partName.includes('batterie') || partName.includes('alternateur')) subCat = 'electricite';

            await connection.query(
                'INSERT INTO products (name, category, sub_category, item_condition, price, old_price, description, image_url, images_json, stock, badge, featured, brand, model) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [
                    name,
                    'auto',
                    subCat,
                    'neuf',
                    Math.floor(Math.random() * (70000 - 10000) + 10000),
                    Math.floor(Math.random() * (80000 - 15000) + 15000),
                    `Pièce de rechange d'origine pour Hyundai Santa Fe: ${partName}. Performance garantie.`,
                    imgPath,
                    JSON.stringify([imgPath]),
                    Math.floor(Math.random() * 15 + 3),
                    'Nouveau',
                    true,
                    'Hyundai',
                    'Santa Fe'
                ]
            );
        }

        console.log('Products seeded successfully.');

        // Seed Orders
        for (const order of mockData.orders) {
            // Find user id by email
            const [users] = await connection.query('SELECT id FROM users WHERE email = ?', [order.customer_email]);
            const userId = users.length > 0 ? users[0].id : null;

            await connection.query(
                'INSERT INTO orders (user_id, customer_name, customer_email, total_amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
                [userId, order.customer_name, order.customer_email, order.total_amount, order.status, order.created_at]
            );
        }
        console.log('Orders seeded.');

    } catch (error) {
        console.error('Error seeding database:', error);
    } finally {
        if (connection) await connection.end();
    }
}

seed();
