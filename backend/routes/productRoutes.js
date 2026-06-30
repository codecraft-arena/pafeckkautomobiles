const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Récupérer tous les produits
router.get('/', async (req, res) => {
  try {
    const category = req.query.category;
    let query = 'SELECT * FROM products';
    let params = [];

    if (category) {
      query += ' WHERE category = ?';
      params.push(category);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const [rows] = await db.query(query, params);
    
    // Parse the images_json back to array for the frontend
    const products = rows.map(p => ({
      ...p,
      image: p.image_url,
      images: p.images_json ? JSON.parse(p.images_json) : [p.image_url],
      featured: p.featured === 1,
      vehicleBrand: p.brand ? p.brand.toLowerCase() : null,
      vehicleModel: p.model,
      subCategory: p.sub_category,
      condition: p.item_condition,
      oldPrice: p.old_price
    }));
    
    res.json(products);
  } catch (error) {
    console.error('Erreur lors de la récupération des produits:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Récupérer un produit spécifique
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Produit non trouvé' });
    }
    
    const p = rows[0];
    const product = {
      ...p,
      images: p.images_json ? JSON.parse(p.images_json) : [p.image_url],
      featured: p.featured === 1,
      vehicleBrand: p.brand ? p.brand.toLowerCase() : null,
      vehicleModel: p.model,
      subCategory: p.sub_category,
      condition: p.item_condition,
      oldPrice: p.old_price
    };
    
    res.json(product);
  } catch (error) {
    console.error('Erreur lors de la récupération du produit:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
