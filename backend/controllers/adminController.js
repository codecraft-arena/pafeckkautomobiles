const db = require("../config/db");
const { logAdminAction } = require("../utils/adminLogger");


// Récupérer les statistiques du tableau de bord admin
exports.getDashboardStats = async (req, res) => {
  try {
    // Total des utilisateurs
    const [userCount] = await db.query("SELECT COUNT(*) as count FROM users");

    // Total des produits (nombre d'articles uniques)
    const [productCount] = await db.query(
      "SELECT COUNT(*) as count FROM products",
    );

    // Stock total cumulé
    const [totalStock] = await db.query(
      "SELECT SUM(stock) as count FROM products",
    );

    // Ventes globales
    const [salesData] = await db.query(
      `SELECT COUNT(*) as total_orders, SUM(total_amount) as total_revenue
       FROM orders WHERE status IN ('validee', 'livree')`,
    );

    // Produits en stock faible
    const [lowStock] = await db.query(
      "SELECT COUNT(*) as count FROM products WHERE stock <= 5",
    );

    // Ventes mensuelles (mois en cours)
    const [monthlySales] = await db.query(
      `SELECT SUM(total_amount) as revenue, COUNT(*) as count 
       FROM orders 
       WHERE status IN ('validee', 'livree') 
       AND MONTH(created_at) = MONTH(CURRENT_DATE())
       AND YEAR(created_at) = YEAR(CURRENT_DATE())`,
    );

    // Ventes journalières (aujourd'hui)
    const [dailySales] = await db.query(
      `SELECT SUM(total_amount) as revenue, COUNT(*) as count 
       FROM orders 
       WHERE status IN ('validee', 'livree') 
       AND DATE(created_at) = CURRENT_DATE()`,
    );

    // Top 5 des produits les plus vendus
    const [topProducts] = await db.query(
      `SELECT p.id, p.name, p.category, SUM(oi.quantity) as total_sold, p.price, p.stock
       FROM products p
       LEFT JOIN order_items oi ON p.id = oi.product_id
       GROUP BY p.id
       ORDER BY total_sold DESC
       LIMIT 5`,
    );

    // Top 5 des acheteurs
    const [topBuyers] = await db.query(
      `SELECT u.id, u.name, u.email, SUM(o.total_amount) as total_spent, COUNT(o.id) as orders_count
       FROM users u
       JOIN orders o ON u.id = o.user_id
       WHERE o.status IN ('validee', 'livree')
       GROUP BY u.id
       ORDER BY total_spent DESC
       LIMIT 5`,
    );

    // Ventes par catégorie
    const [categorySales] = await db.query(
      `SELECT p.category, SUM(oi.quantity * oi.price_at_time) as revenue
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       JOIN orders o ON oi.order_id = o.id
       WHERE o.status IN ('validee', 'livree')
       GROUP BY p.category`,
    );

    res.json({
      users_total: userCount[0]?.count || 0,
      products_unique: productCount[0]?.count || 0,
      total_stock: totalStock[0]?.count || 0,
      total_orders: salesData[0]?.total_orders || 0,
      total_revenue: salesData[0]?.total_revenue || 0,
      low_stock_count: lowStock[0]?.count || 0,
      monthly_sales: {
        revenue: monthlySales[0]?.revenue || 0,
        count: monthlySales[0]?.count || 0,
      },
      daily_sales: {
        revenue: dailySales[0]?.revenue || 0,
        count: dailySales[0]?.count || 0,
      },
      top_products: topProducts,
      top_buyers: topBuyers,
      category_sales: categorySales,
    });
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Récupérer tous les utilisateurs
exports.getAllUsers = async (req, res) => {
  try {
    const [users] = await db.query(
      "SELECT id, name, email, phone, address, city, country, created_at FROM users ORDER BY created_at DESC",
    );

    for (let user of users) {
      const [stats] = await db.query(
        `SELECT COUNT(*) as orders, SUM(total_amount) as spent
         FROM orders WHERE user_id = ? AND status IN ('validee', 'livree')`,
        [user.id],
      );
      user.orders_count = stats[0]?.orders || 0;
      user.total_spent = stats[0]?.spent || 0;
    }

    res.json(users);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Récupérer toutes les commandes
exports.getAllOrders = async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT o.*, u.name as user_name, u.email as user_email
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC`,
    );

    res.json(orders);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Mettre à jour le statut d'une commande
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const validStatuses = ["en_attente", "validee", "livree", "annulee"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Statut invalide" });
    }

    await db.query("UPDATE orders SET status = ? WHERE id = ?", [
      status,
      orderId,
    ]);

    // Log action
    await logAdminAction(
      req.user.id,
      "UPDATE_ORDER",
      orderId,
      "ORDER",
      `Statut de la commande #${orderId} mis à jour vers: ${status}`,
      req.ip
    );

    res.json({ message: "Statut mis à jour" });
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Créer/Modifier un produit
exports.upsertProduct = async (req, res) => {
  try {
    const {
      id,
      name,
      category,
      price,
      old_price,
      description,
      image_url,
      images_json,
      stock,
      badge,
      featured,
      brand,
      model,
      sub_category,
      item_condition
    } = req.body;

    if (id) {
      await db.query(
        `UPDATE products SET name = ?, category = ?, price = ?, old_price = ?, 
                            description = ?, image_url = ?, images_json = ?, 
                            stock = ?, badge = ?, featured = ?, brand = ?, model = ?, 
                            sub_category = ?, item_condition = ? WHERE id = ?`,
        [
          name,
          category,
          price,
          old_price,
          description,
          image_url,
          images_json,
          stock,
          badge,
          featured || false,
          brand || null,
          model || null,
          sub_category || null,
          item_condition || 'neuf',
          id,
        ],
      );
      
      // Log action
      await logAdminAction(
        req.user.id,
        "UPDATE_PRODUCT",
        id.toString(),
        "PRODUCT",
        `Produit "${name}" (ID: ${id}) mis à jour.`,
        req.ip
      );

      res.json({ message: "Produit mis à jour", id });
    } else {
      const [result] = await db.query(
        `INSERT INTO products (name, category, price, old_price, description, image_url, images_json, stock, badge, featured, brand, model, sub_category, item_condition)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          category,
          price,
          old_price,
          description,
          image_url,
          images_json,
          stock,
          badge,
          featured || false,
          brand || null,
          model || null,
          sub_category || null,
          item_condition || 'neuf'
        ],
      );

      // Log action
      await logAdminAction(
        req.user.id,
        "CREATE_PRODUCT",
        result.insertId.toString(),
        "PRODUCT",
        `Nouveau produit "${name}" créé (ID: ${result.insertId}).`,
        req.ip
      );

      res.json({ message: "Produit créé", id: result.insertId });
    }

  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Supprimer un produit
exports.deleteProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    
    // Get product name first for logging
    const [product] = await db.query("SELECT name FROM products WHERE id = ?", [productId]);
    const productName = product[0]?.name || "Inconnu";

    await db.query("DELETE FROM products WHERE id = ?", [productId]);

    // Log action
    await logAdminAction(
      req.user.id,
      "DELETE_PRODUCT",
      productId,
      "PRODUCT",
      `Produit "${productName}" (ID: ${productId}) supprimé.`,
      req.ip
    );

    res.json({ message: "Produit supprimé" });
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Exporter les données en JSON
exports.exportJSON = async (req, res) => {
  try {
    const { type } = req.query;

    let data = {};

    if (type === "users" || type === "all") {
      const [users] = await db.query("SELECT * FROM users");
      data.users = users;
    }

    if (type === "orders" || type === "all") {
      const [orders] = await db.query("SELECT * FROM orders");
      data.orders = orders;
    }

    if (type === "products" || type === "all") {
      const [products] = await db.query("SELECT * FROM products");
      data.products = products;
    }

    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="export-${type}-${new Date().toISOString().split("T")[0]}.json"`,
    );
    res.send(JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Exporter en CSV
exports.exportCSV = async (req, res) => {
  try {
    const { type } = req.query;

    let data = [];
    let headers = [];
    let filename = "";

    if (type === "users") {
      const [users] = await db.query(
        "SELECT id, name, email, phone, address, city, country, created_at FROM users",
      );
      headers = [
        "ID",
        "Nom",
        "Email",
        "Téléphone",
        "Adresse",
        "Ville",
        "Pays",
        "Date",
      ];
      data = users.map((u) => [
        u.id,
        u.name,
        u.email,
        u.phone || "",
        u.address || "",
        u.city || "",
        u.country || "",
        u.created_at,
      ]);
      filename = "utilisateurs";
    } else if (type === "orders") {
      const [orders] = await db.query(
        `SELECT o.id, o.customer_name, o.customer_email, o.total_amount, o.status, o.created_at
         FROM orders o`,
      );
      headers = [
        "ID",
        "Nom Client",
        "Email",
        "Montant Total",
        "Statut",
        "Date",
      ];
      data = orders.map((o) => [
        o.id,
        o.customer_name,
        o.customer_email,
        o.total_amount,
        o.status,
        o.created_at,
      ]);
      filename = "commandes";
    } else if (type === "products") {
      const [products] = await db.query(
        "SELECT id, name, category, price, stock, created_at FROM products",
      );
      headers = ["ID", "Nom", "Catégorie", "Prix", "Stock", "Date"];
      data = products.map((p) => [
        p.id,
        p.name,
        p.category,
        p.price,
        p.stock,
        p.created_at,
      ]);
      filename = "produits";
    }

    let csv = headers.join(",") + "\n";
    data.forEach((row) => {
      csv +=
        row
          .map((cell) => {
            if (
              typeof cell === "string" &&
              (cell.includes(",") || cell.includes('"'))
            ) {
              return `"${cell.replace(/"/g, '""')}"`;
            }
            return cell;
          })
          .join(",") + "\n";
    });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}-${new Date().toISOString().split("T")[0]}.csv"`,
    );
    res.send(csv);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Récupérer les revenus par période
exports.getRevenueChart = async (req, res) => {
  try {
    const [data] = await db.query(
      `SELECT DATE(created_at) as date, SUM(total_amount) as revenue, COUNT(*) as orders
       FROM orders WHERE status IN ('validee', 'livree')
       GROUP BY DATE(created_at)
       ORDER BY date ASC
       LIMIT 30`,
    );

    res.json(data);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Récupérer les activités des admins
exports.getAdminActivities = async (req, res) => {
  try {
    const [activities] = await db.query(
      `SELECT aa.*, a.username, a.first_name, a.last_name 
       FROM admin_activities aa
       JOIN admins a ON aa.admin_id = a.id
       ORDER BY aa.created_at DESC
       LIMIT 100`
    );
    res.json(activities);
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Récupérer les infos de sécurité (dernier login, etc.)
exports.getSecurityStats = async (req, res) => {
  try {
    // Dernier admin connecté au global
    const [lastGlobalLogin] = await db.query(
      `SELECT a.username, a.first_name, a.last_name, a.last_login 
       FROM admins a 
       WHERE a.last_login IS NOT NULL 
       ORDER BY a.last_login DESC 
       LIMIT 1`
    );

    // Liste de tous les admins avec leur dernière connexion
    const [admins] = await db.query(
      "SELECT id, username, first_name, last_name, email, last_login FROM admins ORDER BY last_login DESC"
    );

    res.json({
      last_global_login: lastGlobalLogin[0] || null,
      admins: admins
    });
  } catch (error) {
    console.error("Erreur:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
