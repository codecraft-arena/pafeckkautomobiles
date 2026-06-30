const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '../.env' });

async function initDB() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    console.log('Connexion à MySQL réussie.');

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'tctl_db'}\`;`);
    console.log(`Base de données '${process.env.DB_NAME || 'tctl_db'}' créée ou existante.`);

    await connection.query(`USE \`${process.env.DB_NAME || 'tctl_db'}\`;`);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        address VARCHAR(255),
        city VARCHAR(100),
        country VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category ENUM('auto', 'lifestyle', 'tech') NOT NULL,
        price INT NOT NULL,
        old_price INT NULL,
        description TEXT,
        image_url VARCHAR(500),
        images_json JSON,
        stock INT DEFAULT 0,
        rating FLOAT DEFAULT 0,
        reviews INT DEFAULT 0,
        badge VARCHAR(50),
        featured BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        customer_name VARCHAR(255) NOT NULL,
        customer_email VARCHAR(255) NOT NULL,
        customer_phone VARCHAR(50),
        total_amount INT NOT NULL,
        status ENUM('en_attente', 'validee', 'livree', 'annulee') DEFAULT 'en_attente',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        price_at_time INT NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
      );
    `);

    // Insert Test Data
    const salt = await bcrypt.genSalt(10);
    const adminPassword = await bcrypt.hash('admin123', salt);
    const userPassword1 = await bcrypt.hash('user123', salt);
    const userPassword2 = await bcrypt.hash('user456', salt);

    await connection.query('INSERT IGNORE INTO admins (username, password_hash) VALUES (?, ?)', ['admin', adminPassword]);
    
    const [user1Result] = await connection.query('INSERT IGNORE INTO users (name, email, password_hash, phone, address, city, country) VALUES (?, ?, ?, ?, ?, ?, ?)', 
      ['Test User 1', 'user1@test.com', userPassword1, '+33612345678', '123 Rue de Paris', 'Paris', 'France']);
    
    const [user2Result] = await connection.query('INSERT IGNORE INTO users (name, email, password_hash, phone, address, city, country) VALUES (?, ?, ?, ?, ?, ?, ?)', 
      ['Test User 2', 'user2@test.com', userPassword2, '+33687654321', '456 Avenue Lyon', 'Lyon', 'France']);

    const user1Id = user1Result.insertId || 1;
    const user2Id = user2Result.insertId || 2;

    // Insert sample products
    const sampleProducts = [
      ['Filtre à Air Premium', 'auto', 4500, 5500, 'Filtre haute performance pour moteur', '/images/filter.jpg', JSON.stringify(['/images/filter.jpg', '/images/filter-2.jpg']), 50, 'Nouveau', false],
      ['Pneu 195/65R15', 'auto', 45000, 55000, 'Pneu radial haute qualité', '/images/tire.jpg', JSON.stringify(['/images/tire.jpg']), 30, 'Promo', true],
      ['Batterie 60Ah', 'auto', 35000, 42000, 'Batterie voiture longue durée', '/images/battery.jpg', JSON.stringify(['/images/battery.jpg']), 25, null, false],
      ['Casque Bluetooth Premium', 'tech', 15000, 20000, 'Casque sans fil haute qualité', '/images/headset.jpg', JSON.stringify(['/images/headset.jpg']), 100, 'Stock limité', true],
      ['Montre Connectée', 'tech', 25000, 30000, 'Montre avec suivi fitness', '/images/watch.jpg', JSON.stringify(['/images/watch.jpg']), 45, null, false],
      ['Sac à dos en cuir', 'lifestyle', 18000, 22000, 'Sac premium en cuir véritable', '/images/backpack.jpg', JSON.stringify(['/images/backpack.jpg']), 60, 'Nouveau', false],
      ['Tee-shirt TCTL', 'lifestyle', 5000, 8000, 'Tee-shirt coton premium', '/images/tshirt.jpg', JSON.stringify(['/images/tshirt.jpg']), 200, null, true],
      ['Ceinture cuir', 'lifestyle', 8000, 10000, 'Ceinture ajustable en cuir', '/images/belt.jpg', JSON.stringify(['/images/belt.jpg']), 80, null, false]
    ];

    for (let product of sampleProducts) {
      await connection.query(
        'INSERT IGNORE INTO products (name, category, price, old_price, description, image_url, images_json, stock, badge, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        product
      );
    }

    // Insert sample orders for test users
    const [order1] = await connection.query(
      'INSERT INTO orders (user_id, customer_name, customer_email, customer_phone, total_amount, status) VALUES (?, ?, ?, ?, ?, ?)',
      [user1Id, 'Test User 1', 'user1@test.com', '+33612345678', 49500, 'validee']
    );

    const [order2] = await connection.query(
      'INSERT INTO orders (user_id, customer_name, customer_email, customer_phone, total_amount, status) VALUES (?, ?, ?, ?, ?, ?)',
      [user1Id, 'Test User 1', 'user1@test.com', '+33612345678', 85000, 'en_attente']
    );

    const [order3] = await connection.query(
      'INSERT INTO orders (user_id, customer_name, customer_email, customer_phone, total_amount, status) VALUES (?, ?, ?, ?, ?, ?)',
      [user2Id, 'Test User 2', 'user2@test.com', '+33687654321', 15000, 'livree']
    );

    // Insert order items
    await connection.query(
      'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES (?, ?, ?, ?)',
      [order1.insertId, 1, 2, 4500]
    );

    await connection.query(
      'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES (?, ?, ?, ?)',
      [order1.insertId, 2, 1, 45000]
    );

    await connection.query(
      'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES (?, ?, ?, ?)',
      [order2.insertId, 4, 1, 15000]
    );

    await connection.query(
      'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES (?, ?, ?, ?)',
      [order2.insertId, 5, 2, 25000]
    );

    await connection.query(
      'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES (?, ?, ?, ?)',
      [order3.insertId, 6, 1, 18000]
    );

    await connection.end();
    console.log('Initialisation terminée avec succès.');
    process.exit(0);
  } catch (error) {
    console.error("Erreur lors de l'initialisation:", error);
    process.exit(1);
  }
}

initDB();
