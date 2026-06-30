const db = require("../config/db");

// Récupérer les commandes de l'utilisateur
exports.getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;

    // Récupérer les commandes de l'utilisateur
    const [orders] = await db.query(
      `SELECT o.*, 
              (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count
       FROM orders o
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [userId],
    );

    // Récupérer les détails des articles pour chaque commande
    for (let order of orders) {
      const [items] = await db.query(
        `SELECT oi.*, p.name, p.image_url, p.category
         FROM order_items oi
         JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id = ?`,
        [order.id],
      );
      order.items = items;
    }

    res.json(orders);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Récupérer une commande spécifique
exports.getOrderById = async (req, res) => {
  try {
    const userId = req.user.id;
    const orderId = req.params.orderId;

    const [orders] = await db.query(
      "SELECT * FROM orders WHERE id = ? AND user_id = ?",
      [orderId, userId],
    );

    if (orders.length === 0) {
      return res.status(404).json({ error: "Commande non trouvée" });
    }

    const order = orders[0];

    const [items] = await db.query(
      `SELECT oi.*, p.name, p.image_url, p.category, p.price
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ?`,
      [orderId],
    );

    order.items = items;
    res.json(order);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Créer une nouvelle commande
exports.createOrder = async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const userId = req.user.id;
    const { items, total_amount } = req.body;

    // Vérifier que le panier n'est pas vide
    if (!items || items.length === 0) {
      return res.status(400).json({ error: "Panier vide" });
    }

    // Récupérer les infos utilisateur
    const [users] = await connection.query(
      "SELECT name, email FROM users WHERE id = ?",
      [userId],
    );

    if (users.length === 0) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    const user = users[0];

    // Créer la commande
    const [result] = await connection.query(
      `INSERT INTO orders (user_id, customer_name, customer_email, total_amount, status)
       VALUES (?, ?, ?, ?, 'en_attente')`,
      [userId, user.name, user.email, total_amount],
    );

    const orderId = result.insertId;

    // Ajouter les articles à la commande et vérifier le stock
    for (let item of items) {
      const [products] = await connection.query(
        "SELECT stock FROM products WHERE id = ?",
        [item.product_id],
      );

      if (products.length === 0) {
        throw new Error(`Produit ${item.product_id} non trouvé`);
      }

      if (products[0].stock < item.quantity) {
        throw new Error(`Stock insuffisant pour le produit ${item.product_id}`);
      }

      // Insérer l'article
      await connection.query(
        `INSERT INTO order_items (order_id, product_id, quantity, price_at_time)
         VALUES (?, ?, ?, ?)`,
        [orderId, item.product_id, item.quantity, item.price],
      );

      // Réduire le stock
      await connection.query(
        "UPDATE products SET stock = stock - ? WHERE id = ?",
        [item.quantity, item.product_id],
      );
    }

    await connection.commit();

    res.json({
      message: "Commande créée avec succès",
      order_id: orderId,
      total_amount,
    });
  } catch (error) {
    await connection.rollback();
    console.error("Erreur:", error);
    res.status(500).json({ error: error.message || "Erreur serveur" });
  } finally {
    connection.release();
  }
};

// Mettre à jour le profil utilisateur
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, phone, address, city, country } = req.body;

    await db.query(
      `UPDATE users SET name = ?, phone = ?, address = ?, city = ?, country = ? WHERE id = ?`,
      [
        name || null,
        phone || null,
        address || null,
        city || null,
        country || null,
        userId,
      ],
    );

    res.json({ message: "Profil mis à jour" });
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Récupérer le profil utilisateur
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [users] = await db.query(
      "SELECT id, name, email, phone, address, city, country, created_at FROM users WHERE id = ?",
      [userId],
    );

    if (users.length === 0) {
      return res.status(404).json({ error: "Utilisateur non trouvé" });
    }

    res.json(users[0]);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Récupérer les statistiques de l'utilisateur
exports.getUserStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Total des commandes
    const [orderStats] = await db.query(
      `SELECT COUNT(*) as total_orders, SUM(total_amount) as total_spent
       FROM orders WHERE user_id = ?`,
      [userId],
    );

    // Nombre d'articles achetés
    const [itemStats] = await db.query(
      `SELECT SUM(oi.quantity) as total_items
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.user_id = ?`,
      [userId],
    );

    // Commandes par statut
    const [statusStats] = await db.query(
      `SELECT status, COUNT(*) as count
       FROM orders WHERE user_id = ?
       GROUP BY status`,
      [userId],
    );

    res.json({
      total_orders: orderStats[0]?.total_orders || 0,
      total_spent: orderStats[0]?.total_spent || 0,
      total_items: itemStats[0]?.total_items || 0,
      status_breakdown: statusStats,
    });
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
