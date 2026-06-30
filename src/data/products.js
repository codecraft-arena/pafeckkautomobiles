// PAFECKK Automobiles Product Catalog — Prices in XAF (FCFA)

export const categories = [
  {
    id: 'auto',
    name: 'Pièces Auto',
    icon: 'Car',
    description: 'Pièces détachées et accessoires automobiles de qualité',
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=600&h=400&fit=crop',
    color: '#E63946'
  },
  {
    id: 'lifestyle',
    name: 'Lifestyle & Mode',
    icon: 'Shirt',
    description: 'Maillots, polos, t-shirts et vêtements tendance',
    image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=600&h=400&fit=crop',
    color: '#457B9D'
  },
  {
    id: 'tech',
    name: 'Tech & Informatique',
    icon: 'Laptop',
    description: 'Ordinateurs, accessoires et gadgets high-tech',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&h=400&fit=crop',
    color: '#A8DADC'
  }
];

export const products = [];

// Helper: format price in FCFA
export const formatPrice = (price) => {
  return new Intl.NumberFormat('fr-FR').format(price) + ' FCFA';
};

// Helper: get products by category
export const getProductsByCategory = (categoryId) => {
  return products.filter(p => p.category === categoryId);
};

// Helper: get featured products
export const getFeaturedProducts = () => {
  return products.filter(p => p.featured);
};

// Helper: get product by ID
export const getProductById = (id) => {
  return products.find(p => p.id === parseInt(id));
};

// Helper: search products
export const searchProducts = (query) => {
  const q = query.toLowerCase();
  return products.filter(p => 
    p.name.toLowerCase().includes(q) || 
    p.description.toLowerCase().includes(q) ||
    p.category.toLowerCase().includes(q)
  );
};
