const jwt = require("jsonwebtoken");

// Middleware pour vérifier le token JWT
const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Token manquant" });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "your-secret-key",
    );
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Token invalide" });
  }
};

// Middleware pour vérifier que l'utilisateur est un user
const verifyUser = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role === "user") {
      next();
    } else {
      return res.status(403).json({ error: "Accès refusé" });
    }
  });
};

// Middleware pour vérifier que l'utilisateur est un admin
const verifyAdmin = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role === "admin") {
      next();
    } else {
      return res
        .status(403)
        .json({ error: "Accès refusé - Administrateur requis" });
    }
  });
};

module.exports = { verifyToken, verifyUser, verifyAdmin };
