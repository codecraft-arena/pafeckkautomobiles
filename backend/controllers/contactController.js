const db = require("../config/db");
const { logAdminAction } = require("../utils/adminLogger");

// Envoyer un message (Public)
exports.submitMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Veuillez remplir tous les champs obligatoires." });
    }

    await db.query(
      "INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)",
      [name, email, subject, message]
    );

    res.json({ message: "Votre message a été envoyé, un administrateur vous répondra dans peu de temps." });
  } catch (error) {
    console.error("Erreur soumission contact:", error);
    res.status(500).json({ error: "Erreur serveur lors de l'envoi du message." });
  }
};

// Récupérer tous les messages (Admin)
exports.getAllMessages = async (req, res) => {
  try {
    const [messages] = await db.query(
      `SELECT cm.*, a.username as admin_username 
       FROM contact_messages cm 
       LEFT JOIN admins a ON cm.admin_id = a.id 
       ORDER BY cm.created_at DESC`
    );
    res.json(messages);
  } catch (error) {
    console.error("Erreur récup messages:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// Marquer un message comme traité (Admin)
exports.markAsHandled = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user.id;

    await db.query(
      "UPDATE contact_messages SET status = 'traite', admin_id = ? WHERE id = ?",
      [adminId, id]
    );

    // Log action
    await logAdminAction(
      adminId,
      "CONTACT_REPLY",
      id,
      "CONTACT",
      `Message de contact #${id} marqué comme traité.`,
      req.ip
    );

    res.json({ message: "Message marqué comme traité" });
  } catch (error) {
    console.error("Erreur update message:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
};
