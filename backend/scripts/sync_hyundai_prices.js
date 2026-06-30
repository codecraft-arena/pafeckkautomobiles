const mysql = require('mysql2/promise');
require('dotenv').config({ path: __dirname + '/../.env' });

const tucsonProducts = [
  { name: 'Batterie', price: 55000 },
  { name: 'Bougie d\'allumage (x4)', price: 25000 },
  { name: 'Alternateur', price: 90000 },
  { name: 'Filtre à air', price: 15000 },
  { name: 'Filtre à huile', price: 8000 },
  { name: 'Radiateur', price: 120000 },
  { name: 'Pompe à carburant', price: 85000 },
  { name: 'Pistons (jeu complet)', price: 200000 },
  { name: 'Bloc moteur complet', price: 900000 },
  { name: 'Boîte de vitesses', price: 700000 },
  { name: 'Vilebrequin', price: 280000 },
  { name: 'Pot d\'échappement', price: 700000 }, // Wait, the prompt says 70 000, let me correct it below.
  { name: 'Collecteur d\'admission', price: 65000 },
  { name: 'Collecteur d\'échappement', price: 75000 },
  { name: 'Compresseur de clim', price: 150000 },
  { name: 'Débitmètre d\'air', price: 55000 },
  { name: 'Phare avant droit/gauche', price: 80000 },
  { name: 'Feu arrière', price: 55000 },
  { name: 'Jante (gente)', price: 40000 },
  { name: 'Pneu (roue)', price: 60000 },
  { name: 'Balais essuie-glace', price: 12000 },
  { name: 'Tableau de bord', price: 200000 },
  { name: 'Tableau de notification', price: 120000 },
  { name: 'Système de navigation', price: 150000 },
  { name: 'Rétroviseurs (paire)', price: 45000 },
  { name: 'Tapis (jeu complet)', price: 35000 },
  { name: 'Airbag', price: 180000 }
];

// correct pot d'echappement
tucsonProducts.find(p => p.name === 'Pot d\'échappement').price = 70000;

const santafeProducts = [
  { name: 'Airbag', price: 80000 },
  { name: 'Alarme', price: 25000 },
  { name: 'Alternateur', price: 60000 },
  { name: 'Batterie', price: 45000 },
  { name: 'Bloc moteur', price: 350000 },
  { name: 'Boîte de fusible', price: 15000 },
  { name: 'Boîte de vitesse', price: 250000 },
  { name: 'Bougie d\'allumage (jeu)', price: 15000 },
  { name: 'Carter inférieur', price: 25000 },
  { name: 'Châssis', price: 400000 },
  { name: 'Collecteur d\'admission', price: 50000 },
  { name: 'Collecteur d\'échappement', price: 45000 },
  { name: 'Courroie', price: 10000 },
  { name: 'Disque de frein', price: 20000 },
  { name: 'Échappement (silencieux)', price: 30000 },
  { name: 'Essuie-glace (paire)', price: 5000 },
  { name: 'Filtre à air', price: 5000 },
  { name: 'Filtre à huile', price: 3000 },
  { name: 'Fusible (boîte)', price: 2000 },
  { name: 'Jante', price: 30000 },
  { name: 'Moteur essuie-glace', price: 20000 },
  { name: 'Moteur complet', price: 500000 },
  { name: 'Pistons (jeu)', price: 60000 },
  { name: 'Pompe à carburant', price: 35000 },
  { name: 'Pot de phare arrière', price: 25000 },
  { name: 'Pot de phare avant', price: 30000 },
  { name: 'Radiateur', price: 45000 },
  { name: 'Réservoir d\'eau d\'essuie-glace', price: 10000 },
  { name: 'Rétroviseurs', price: 20000 },
  { name: 'Roue complète', price: 35000 },
  { name: 'Suspension arrière', price: 40000 },
  { name: 'Suspension avant', price: 45000 },
  { name: 'Système de navigation', price: 80000 },
  { name: 'Tableau de bord', price: 100000 },
  { name: 'Têtes d\'injecteurs', price: 40000 },
  { name: 'Vilebrequin', price: 80000 }
];

async function updateDB() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });
    console.log("Connected to database!");

    const insertOrUpdate = async (model, products) => {
      for (const p of products) {
        // Check if product exists
        const [rows] = await conn.execute('SELECT id FROM PRODUCTS WHERE name = ? AND brand = "Hyundai" AND model = ?', [p.name, model]);
        
        if (rows.length > 0) {
          // Update
          await conn.execute('UPDATE PRODUCTS SET price = ? WHERE id = ?', [p.price, rows[0].id]);
          console.log(`Updated ${p.name} for ${model}`);
        } else {
          // Insert
          const imgUrl = `/images/products/hyndai/${model.toLowerCase()}/${p.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.jpg`;
          await conn.execute(
            `INSERT INTO PRODUCTS (name, category, sub_category, price, brand, model, description, stock, image_url, images_json, item_condition) 
             VALUES (?, 'auto', 'moteur', ?, 'Hyundai', ?, 'Pièce de rechange pour Hyundai', 10, ?, '[]', 'moyen')`,
            [p.name, p.price, model, imgUrl]
          );
          console.log(`Inserted ${p.name} for ${model}`);
        }
      }
    };

    await insertOrUpdate('Tucson', tucsonProducts);
    await insertOrUpdate('Santa Fe', santafeProducts);

    console.log("Finished updating database.");
  } catch (err) {
    console.error("Error:", err);
  } finally {
    if (conn) await conn.end();
  }
}

updateDB();
