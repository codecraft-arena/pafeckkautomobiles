const fs = require('fs');
const path = require('path');

const MOCK_DB_PATH = path.join(__dirname, '../data/mock_db.json');

const getDb = () => {
  try {
    const data = fs.readFileSync(MOCK_DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return { admins: [], users: [], products: [], orders: [], activities: [] };
  }
};

const saveDb = (db) => {
  fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(db, null, 2));
};

const mockStore = {
  query: async (sql, params = []) => {
    const db = getDb();
    if (!db.activities) db.activities = [];
    if (!db.admins) db.admins = [];
    if (!db.users) db.users = [];
    if (!db.products) db.products = [];
    if (!db.orders) db.orders = [];
    if (!db.order_items) db.order_items = [];

    const sqlUpper = sql.toUpperCase().replace(/\s+/g, ' ').trim();

    // Mock Login / Admin Login
    if (sqlUpper.includes('FROM ADMINS') && (sqlUpper.includes('USERNAME = ?') || sqlUpper.includes('EMAIL = ?'))) {
      const ident = params[0];
      const admin = db.admins.find(a => a.username === ident || a.email === ident || a.username === params[1] || a.email === params[1]);
      if (admin && !admin.id) admin.id = db.admins.indexOf(admin) + 1; // Assign ID if missing
      return [admin ? [admin] : []];
    }

    if (sqlUpper.includes('SELECT * FROM USERS WHERE EMAIL = ?')) {
      const user = db.users.find(u => u.email === params[0]);
      return [user ? [user] : []];
    }

    // User Registration (INSERT INTO users)
    if (sqlUpper.includes('INSERT INTO USERS')) {
      const newUser = {
        id: db.users.reduce((max, u) => u.id > max ? u.id : max, 0) + 1,
        name: params[0],
        email: params[1],
        password_hash: params[2] || null,
        google_id: params[2] && params[2].length < 20 ? null : params[2], // rough heuristic
        avatar_url: params[3] || null,
        created_at: new Date().toISOString()
      };
      // Handle INSERT INTO users (name, email, password_hash) vs (name, email, google_id, avatar_url)
      if (sqlUpper.includes('GOOGLE_ID')) {
        newUser.name = params[0];
        newUser.email = params[1];
        newUser.google_id = params[2];
        newUser.avatar_url = params[3];
        newUser.password_hash = null;
      } else {
        newUser.name = params[0];
        newUser.email = params[1];
        newUser.password_hash = params[2];
        newUser.google_id = null;
        newUser.avatar_url = null;
      }
      db.users.push(newUser);
      saveDb(db);
      return [{ insertId: newUser.id }];
    }

    // Update user profile
    if (sqlUpper.includes('UPDATE USERS SET')) {
      const userId = parseInt(params[params.length - 1]);
      const user = db.users.find(u => u.id === userId);
      if (user) {
        if (sqlUpper.includes('NAME = ?')) user.name = params[0];
        if (sqlUpper.includes('PHONE = ?')) {
          const phoneIdx = sqlUpper.indexOf('NAME = ?') !== -1 ? 1 : 0;
          user.phone = params[phoneIdx];
        }
        saveDb(db);
        return [{ affectedRows: 1 }];
      }
      return [{ affectedRows: 0 }];
    }

    // Update last login
    if (sqlUpper.includes('UPDATE ADMINS SET LAST_LOGIN')) {
      const adminId = params[0];
      const admin = db.admins.find(a => a.id === parseInt(adminId));
      if (admin) {
        admin.last_login = new Date().toISOString();
        saveDb(db);
      }
      return [{ affectedRows: 1 }];
    }

    // Update Order Status / Payments
    if (sqlUpper.includes('UPDATE ORDERS SET')) {
      // Case 1: UPDATE orders SET status = 'validee' WHERE payment_id = ?
      //         (hardcoded status value, lookup by payment_id)
      const hardcodedStatusMatch = sql.match(/status\s*=\s*'(validee|annulee|en_attente|livree)'/i);
      if (hardcodedStatusMatch && sqlUpper.includes('WHERE PAYMENT_ID = ?')) {
        const paymentId = params[0];
        const newStatus = hardcodedStatusMatch[1];
        const order = db.orders.find(o => o.payment_id === paymentId);
        if (order) {
          order.status = newStatus;
          saveDb(db);
          return [{ affectedRows: 1 }];
        }
        return [{ affectedRows: 0 }];
      }

      // Case 2: UPDATE orders SET status = ? WHERE id = ?
      if (sqlUpper.includes('STATUS = ?') && sqlUpper.includes('WHERE ID = ?') && !sqlUpper.includes('PAYMENT_ID')) {
        const newStatus = params[0];
        const orderId = parseInt(params[1]);
        const order = db.orders.find(o => o.id === orderId);
        if (order) {
          order.status = newStatus;
          saveDb(db);
          return [{ affectedRows: 1 }];
        }
        return [{ affectedRows: 0 }];
      }

      // Case 3: UPDATE orders SET payment_id = ?, payment_method = 'xxx' WHERE id = ?
      //         (payment_method is hardcoded, only payment_id and orderId as params)
      const hardcodedMethodMatch = sql.match(/payment_method\s*=\s*'([^']+)'/i);
      if (sqlUpper.includes('PAYMENT_ID = ?') && hardcodedMethodMatch && sqlUpper.includes('WHERE ID = ?')) {
        const paymentId = params[0];
        const orderId = parseInt(params[1]);
        const method = hardcodedMethodMatch[1];
        const order = db.orders.find(o => o.id === orderId);
        if (order) {
          order.payment_id = paymentId;
          order.payment_method = method;
          saveDb(db);
          return [{ affectedRows: 1 }];
        }
        return [{ affectedRows: 0 }];
      }

      // Case 4: UPDATE orders SET payment_id = ?, payment_method = ? WHERE id = ?
      //         (all parameterized)
      if (sqlUpper.includes('PAYMENT_ID = ?') && sqlUpper.includes('PAYMENT_METHOD = ?') && sqlUpper.includes('WHERE ID = ?')) {
        const paymentId = params[0];
        const method = params[1];
        const orderId = parseInt(params[2]);
        const order = db.orders.find(o => o.id === orderId);
        if (order) {
          order.payment_id = paymentId;
          order.payment_method = method;
          saveDb(db);
          return [{ affectedRows: 1 }];
        }
        return [{ affectedRows: 0 }];
      }

      // Fallback: generic UPDATE orders handler
      const orderId = parseInt(params[params.length - 1]);
      const order = db.orders.find(o => o.id === orderId);
      if (order) {
        if (sqlUpper.includes('PAYMENT_ID = ?')) order.payment_id = params[0];
        if (sqlUpper.includes('PAYMENT_METHOD = ?')) order.payment_method = params[1];
        const statusIdx = params.findIndex(p => ['en_attente', 'validee', 'annulee', 'livree'].includes(p));
        if (statusIdx !== -1) order.status = params[statusIdx];
        saveDb(db);
        return [{ affectedRows: 1 }];
      }
      return [{ affectedRows: 0 }];
    }

    // Insert Order
    if (sqlUpper.includes('INSERT INTO ORDERS')) {
      const newOrder = {
        id: db.orders.reduce((max, o) => o.id > max ? o.id : max, 0) + 1,
        user_id: params[0],
        customer_name: params[1],
        customer_email: params[2],
        total_amount: params[3],
        status: params[4] || 'en_attente',
        payment_id: null,
        payment_method: 'monetbil',
        created_at: new Date().toISOString()
      };
      db.orders.push(newOrder);
      saveDb(db);
      return [{ insertId: newOrder.id }];
    }

    // Insert Order Item
    if (sqlUpper.includes('INSERT INTO ORDER_ITEMS')) {
      if (!db.order_items) db.order_items = [];
      const newItem = {
        id: db.order_items.reduce((max, oi) => oi.id > max ? oi.id : max, 0) + 1,
        order_id: params[0],
        product_id: params[1],
        quantity: params[2],
        price_at_time: params[3]
      };
      db.order_items.push(newItem);
      saveDb(db);
      return [{ insertId: newItem.id }];
    }

    // Select Order Items
    if (sqlUpper.includes('FROM ORDER_ITEMS')) {
      if (!db.order_items) db.order_items = [];
      const orderId = params[0];
      const items = db.order_items.filter(oi => oi.order_id === parseInt(orderId));
      // Populate product fields if requested
      const populatedItems = items.map(oi => {
        const prod = db.products.find(p => p.id === oi.product_id) || {};
        return {
          ...oi,
          name: prod.name,
          image_url: prod.image_url,
          category: prod.category,
          price: prod.price
        };
      });
      return [populatedItems];
    }

    // ── getMyOrders: complex query with alias and subquery ──────────────────
    // SELECT o.*, (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count
    // FROM orders o WHERE o.user_id = ? ORDER BY o.created_at DESC
    if (sqlUpper.includes('FROM ORDERS O') && sqlUpper.includes('O.USER_ID = ?')) {
      const userId = parseInt(params[0]);
      const userOrders = db.orders
        .filter(o => o.user_id === userId)
        .map(o => ({
          ...o,
          item_count: (db.order_items || []).filter(oi => oi.order_id === o.id).length
        }))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return [userOrders];
    }

    // Select Order by ID / Payment ID (with optional user_id filter)
    // NOTE: must exclude STATUS IN queries which are handled later for admin stats
    if (sqlUpper.includes('FROM ORDERS WHERE') && !sqlUpper.includes('STATUS IN')) {
      // SELECT * FROM orders WHERE id = ? AND user_id = ?
      if (sqlUpper.includes('WHERE ID = ?') && sqlUpper.includes('USER_ID = ?')) {
        const orderId = parseInt(params[0]);
        const userId = parseInt(params[1]);
        const order = db.orders.find(o => o.id === orderId && o.user_id === userId);
        return [order ? [order] : []];
      }
      // SELECT * FROM orders WHERE payment_id = ? AND user_id = ?
      if (sqlUpper.includes('WHERE PAYMENT_ID = ?') && sqlUpper.includes('USER_ID = ?')) {
        const paymentId = params[0];
        const userId = parseInt(params[1]);
        const order = db.orders.find(o => o.payment_id === paymentId && o.user_id === userId);
        return [order ? [order] : []];
      }
      // SELECT * FROM orders WHERE id = ?
      if (sqlUpper.includes('WHERE ID = ?')) {
        const orderId = parseInt(params[0]);
        const order = db.orders.find(o => o.id === orderId);
        return [order ? [order] : []];
      }
      // SELECT * FROM orders WHERE payment_id = ?
      if (sqlUpper.includes('WHERE PAYMENT_ID = ?')) {
        const paymentId = params[0];
        const order = db.orders.find(o => o.payment_id === paymentId);
        return [order ? [order] : []];
      }
      // SELECT * FROM orders WHERE user_id = ?
      if (sqlUpper.includes('WHERE USER_ID = ?')) {
        const userId = parseInt(params[0]);
        const userOrders = db.orders.filter(o => o.user_id === userId);
        return [userOrders];
      }
    }

    // Insert Activity
    if (sqlUpper.includes('INSERT INTO ADMIN_ACTIVITIES')) {
      const newAct = {
        id: db.activities.length + 1,
        admin_id: params[0],
        action_type: params[1],
        target_id: params[2],
        target_type: params[3],
        description: params[4],
        ip_address: params[5],
        created_at: new Date().toISOString()
      };
      db.activities.push(newAct);
      saveDb(db);
      return [{ insertId: newAct.id }];
    }

    // Get Admin Activities
    if (sqlUpper.includes('FROM ADMIN_ACTIVITIES')) {
      const list = db.activities.map(act => {
        const admin = db.admins.find(a => a.id === parseInt(act.admin_id)) || { username: 'System', first_name: 'Sys', last_name: 'tem' };
        return {
          ...act,
          username: admin.username,
          first_name: admin.first_name,
          last_name: admin.last_name
        };
      });
      // Sort desc
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return [list];
    }

    // Get Security Stats
    if (sqlUpper.includes('FROM ADMINS WHERE A.LAST_LOGIN IS NOT NULL')) {
      const withLogin = db.admins.filter(a => a.last_login);
      withLogin.sort((a, b) => new Date(b.last_login) - new Date(a.last_login));
      return [withLogin.length > 0 ? [withLogin[0]] : []];
    }

    if (sqlUpper.includes('FROM ADMINS ORDER BY LAST_LOGIN DESC') || sqlUpper.includes('SELECT ID, USERNAME, FIRST_NAME, LAST_NAME, EMAIL, LAST_LOGIN FROM ADMINS')) {
      const list = db.admins.map((a, i) => ({ ...a, id: a.id || i + 1 }));
      list.sort((a, b) => {
        if (!a.last_login) return 1;
        if (!b.last_login) return -1;
        return new Date(b.last_login) - new Date(a.last_login);
      });
      return [list];
    }

    // Products / Auto Pieces / Shop Filters Support
    if (sqlUpper.includes('SELECT * FROM PRODUCTS') || sqlUpper.includes('SELECT P.* FROM PRODUCTS P')) {
      return [db.products];
    }

    if (sqlUpper.includes('SELECT COUNT(*) AS COUNT FROM PRODUCTS')) {
      let cnt = db.products.length;
      if (sqlUpper.includes('STOCK <= 5')) {
        cnt = db.products.filter(p => p.stock <= 5).length;
      }
      return [[{ count: cnt }]];
    }

    if (sqlUpper.includes('SELECT SUM(STOCK) AS COUNT FROM PRODUCTS')) {
      const sum = db.products.reduce((acc, p) => acc + (parseInt(p.stock) || 0), 0);
      return [[{ count: sum }]];
    }

    // Low stock count (alternate query format)
    if (sqlUpper.includes('COUNT(*) AS COUNT FROM PRODUCTS WHERE STOCK <= 5')) {
      const count = db.products.filter(p => p.stock <= 5).length;
      return [[{ count }]];
    }

    // Users stats / list
    if (sqlUpper.includes('SELECT COUNT(*) AS COUNT FROM USERS')) {
      return [[{ count: db.users.length }]];
    }

    // User by ID (used by createOrder and paymentController)
    if (sqlUpper.includes('FROM USERS WHERE ID = ?')) {
      const userId = parseInt(params[0]);
      const user = db.users.find(u => u.id === userId);
      return [user ? [user] : []];
    }

    if (sqlUpper.includes('FROM USERS')) {
      return [db.users];
    }

    // Orders stats / list
    if (sqlUpper.includes('FROM ORDERS WHERE STATUS IN (\'VALIDEE\', \'LIVREE\')')) {
      const validOrders = db.orders.filter(o => ['validee', 'livree'].includes(o.status));
      const totalRevenue = validOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
      return [[{ total_orders: validOrders.length, total_revenue: totalRevenue }]];
    }

    if (sqlUpper.includes('FROM ORDERS')) {
      return [db.orders];
    }

    // Top Products
    if (sqlUpper.includes('LIMIT 5') && sqlUpper.includes('FROM PRODUCTS')) {
      // Map products to include total_sold field
      const list = db.products.map(p => ({
        ...p,
        total_sold: p.total_sold || 0
      }));
      list.sort((a, b) => b.total_sold - a.total_sold);
      return [list.slice(0, 5)];
    }

    // Top Buyers
    if (sqlUpper.includes('LIMIT 5') && sqlUpper.includes('FROM USERS')) {
      const list = db.users.map(u => ({
        ...u,
        total_spent: 0,
        orders_count: 0
      }));
      return [list.slice(0, 5)];
    }

    // Insert Product
    if (sqlUpper.includes('INSERT INTO PRODUCTS')) {
      const newProd = {
        id: db.products.reduce((max, p) => p.id > max ? p.id : max, 0) + 1,
        name: params[0],
        category: params[1],
        price: params[2],
        old_price: params[3],
        description: params[4],
        image_url: params[5],
        images_json: params[6],
        stock: params[7],
        badge: params[8],
        featured: params[9],
        brand: params[10],
        model: params[11],
        sub_category: params[12],
        item_condition: params[13] || 'neuf',
        rating: 5.0,
        reviews: 0,
        created_at: new Date().toISOString()
      };
      db.products.push(newProd);
      saveDb(db);
      return [{ insertId: newProd.id }];
    }

    // Update Product
    if (sqlUpper.includes('UPDATE PRODUCTS SET')) {
      const isSetStockOnly = sqlUpper.includes('STOCK = STOCK - ?') || sqlUpper.includes('SET STOCK = ? WHERE ID = ?');
      if (isSetStockOnly) {
        // Just handle stock decrement/update
        const isDecrement = sqlUpper.includes('STOCK - ?');
        const stockVal = parseInt(params[0]);
        const idVal = parseInt(params[1]);
        const prod = db.products.find(p => p.id === idVal);
        if (prod) {
          prod.stock = isDecrement ? Math.max(0, prod.stock - stockVal) : stockVal;
          saveDb(db);
        }
      } else {
        // General product update
        const idVal = parseInt(params[14] || params[params.length - 1]);
        const prod = db.products.find(p => p.id === idVal);
        if (prod) {
          prod.name = params[0];
          prod.category = params[1];
          prod.price = params[2];
          prod.old_price = params[3];
          prod.description = params[4];
          prod.image_url = params[5];
          prod.images_json = params[6];
          prod.stock = params[7];
          prod.badge = params[8];
          prod.featured = params[9];
          prod.brand = params[10];
          prod.model = params[11];
          prod.sub_category = params[12];
          prod.item_condition = params[13] || 'neuf';
          saveDb(db);
        }
      }
      return [{ affectedRows: 1 }];
    }

    // Delete Product
    if (sqlUpper.includes('DELETE FROM PRODUCTS')) {
      const prodId = parseInt(params[0]);
      db.products = db.products.filter(p => p.id !== prodId);
      saveDb(db);
      return [{ affectedRows: 1 }];
    }

    console.log('Mock Store: Unhandled SQL:', sql, 'with params:', params);
    return [[]];
  },
  execute: async (sql, params = []) => mockStore.query(sql, params)
};

module.exports = mockStore;;
