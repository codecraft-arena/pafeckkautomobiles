const db = require("../config/db");

/**
 * Log an administrative action
 * @param {number} adminId - ID of the admin performing the action
 * @param {string} actionType - Type of action (LOGIN, CREATE, UPDATE, DELETE)
 * @param {string} targetId - ID of the entity affected
 * @param {string} targetType - Type of entity affected (PRODUCT, ORDER, ADMIN)
 * @param {string} description - Human-readable description
 * @param {string} ipAddress - IP address of the admin
 */
const logAdminAction = async (adminId, actionType, targetId, targetType, description, ipAddress = null) => {
  try {
    await db.query(
      `INSERT INTO admin_activities (admin_id, action_type, target_id, target_type, description, ip_address) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [adminId, actionType, targetId, targetType, description, ipAddress]
    );
  } catch (error) {
    console.error("Error logging admin action:", error);
    // We don't want to break the main flow if logging fails
  }
};

module.exports = { logAdminAction };
