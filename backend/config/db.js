const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');
const mockStore = require('./mockStore');

dotenv.config({ path: path.join(__dirname, '../.env') });

const pool = mysql.createPool({
    host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
    user: process.env.MYSQLUSER || process.env.DB_USER,
    password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD,
    database: process.env.MYSQL_DATABASE || process.env.DB_NAME,
    port: process.env.MYSQL_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000
});

let useMock = false;
let dbCheckPromise = null;

const checkConnection = async () => {
  if (dbCheckPromise) return dbCheckPromise;

  dbCheckPromise = (async () => {
    try {
      console.log(`Checking DB connectivity to remote host: ${process.env.DB_HOST}...`);
      // Try a quick connection test with a short timeout
      const conn = await mysql.createConnection({
        host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
        user: process.env.MYSQLUSER || process.env.DB_USER,
        password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD,
        database: process.env.MYSQL_DATABASE || process.env.DB_NAME,
        port: process.env.MYSQL_PORT || 3306,
        connectTimeout: 5000
      });
      await conn.end();
      console.log("✅ MySQL Database connected successfully. Running with real DB.");
      useMock = false;
    } catch (err) {
      console.warn(`⚠️ DB Connection failed (${err.code || err.message}). Falling back to local Mock Store (JSON) for speed and stability.`);
      useMock = true;
    }
  })();

  return dbCheckPromise;
};

// Start the check immediately
checkConnection();

const dbWrapper = {
  query: async (sql, params = []) => {
    await checkConnection();
    if (useMock) {
      return await mockStore.query(sql, params);
    }
    try {
      return await pool.query(sql, params);
    } catch (err) {
      if (err.code === 'ETIMEDOUT' || err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED' || err.syscall === 'connect') {
        console.warn("DB Connection failed during query. Switching to mockStore:", err.message);
        useMock = true;
        return await mockStore.query(sql, params);
      }
      throw err;
    }
  },
  execute: async (sql, params = []) => {
    await checkConnection();
    if (useMock) {
      return await mockStore.execute(sql, params);
    }
    try {
      return await pool.execute(sql, params);
    } catch (err) {
      if (err.code === 'ETIMEDOUT' || err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED' || err.syscall === 'connect') {
        console.warn("DB Connection failed during execute. Switching to mockStore:", err.message);
        useMock = true;
        return await mockStore.execute(sql, params);
      }
      throw err;
    }
  },
  getConnection: async () => {
    await checkConnection();
    if (useMock) {
      return {
        query: async (sql, params = []) => {
          return await mockStore.query(sql, params);
        },
        execute: async (sql, params = []) => {
          return await mockStore.execute(sql, params);
        },
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {}
      };
    }
    try {
      const conn = await pool.getConnection();
      return conn;
    } catch (err) {
      if (err.code === 'ETIMEDOUT' || err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED' || err.syscall === 'connect') {
        console.warn("DB Connection failed during getConnection. Switching to mockStore:", err.message);
        useMock = true;
        return {
          query: async (sql, params = []) => {
            return await mockStore.query(sql, params);
          },
          execute: async (sql, params = []) => {
            return await mockStore.execute(sql, params);
          },
          beginTransaction: async () => {},
          commit: async () => {},
          rollback: async () => {},
          release: () => {}
        };
      }
      throw err;
    }
  }
};

module.exports = dbWrapper;
