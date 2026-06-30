const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { verifyAdmin } = require("../middleware/auth");

// Routes protégées pour les admins
router.get("/dashboard", verifyAdmin, adminController.getDashboardStats);
router.get("/users", verifyAdmin, adminController.getAllUsers);
router.get("/orders", verifyAdmin, adminController.getAllOrders);
router.put("/orders/:orderId", verifyAdmin, adminController.updateOrderStatus);

// Routes pour les produits
router.post("/products", verifyAdmin, adminController.upsertProduct);
router.put("/products/:productId", verifyAdmin, adminController.upsertProduct);
router.delete(
  "/products/:productId",
  verifyAdmin,
  adminController.deleteProduct,
);

// Routes pour les exports
router.get("/export/json", verifyAdmin, adminController.exportJSON);
router.get("/export/csv", verifyAdmin, adminController.exportCSV);
router.get("/revenue-chart", verifyAdmin, adminController.getRevenueChart);
router.get("/activities", verifyAdmin, adminController.getAdminActivities);
router.get("/security-stats", verifyAdmin, adminController.getSecurityStats);

// Route pour l'upload d'images avec structure de dossiers dynamique
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const getUploadPath = (category, brand, model) => {
  let relativePath = 'uploads/others';
  if (category === 'auto') {
    const cleanBrand = brand ? brand.toLowerCase().replace(/[^a-z0-9_-]/g, '').trim() : '';
    const cleanModel = model ? model.toLowerCase().replace(/[^a-z0-9_-]/g, '').trim() : '';
    
    if (cleanBrand && cleanModel) {
      relativePath = `uploads/cars/${cleanBrand}/${cleanModel}`;
    } else if (cleanBrand) {
      relativePath = `uploads/cars/${cleanBrand}`;
    } else {
      relativePath = `uploads/cars/general`;
    }
  } else {
    relativePath = 'uploads/boutique';
  }
  
  const absolutePath = path.join(__dirname, '..', relativePath);
  if (!fs.existsSync(absolutePath)) {
    fs.mkdirSync(absolutePath, { recursive: true });
  }
  return relativePath;
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const category = req.query.category || req.body.category || 'others';
    const brand = req.query.brand || req.body.brand || '';
    const model = req.query.model || req.body.model || '';
    const destPath = getUploadPath(category, brand, model);
    cb(null, path.join(__dirname, '..', destPath));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({ storage });

router.post("/upload-image", verifyAdmin, upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Aucun fichier fourni" });
  }
  
  const category = req.query.category || req.body.category || 'others';
  const brand = req.query.brand || req.body.brand || '';
  const model = req.query.model || req.body.model || '';
  
  const relativeDir = getUploadPath(category, brand, model);
  const fileUrl = `/${relativeDir}/${req.file.filename}`;
  res.json({ url: fileUrl });
});

module.exports = router;
