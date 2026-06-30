import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { fetchProducts } from '../services/api';

const ProductContext = createContext();

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return context;
};

export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    const data = await fetchProducts();
    setProducts(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const reserveStock = useCallback((productId, quantity = 1) => {
    setProducts(prev => prev.map(p => 
      p.id === productId ? { ...p, stock: Math.max(0, p.stock - quantity) } : p
    ));
  }, []);

  const releaseStock = useCallback((productId, quantity = 1) => {
    setProducts(prev => prev.map(p => 
      p.id === productId ? { ...p, stock: p.stock + quantity } : p
    ));
  }, []);

  const getProductStock = useCallback((productId) => {
    const product = products.find(p => p.id === productId);
    return product ? product.stock : 0;
  }, [products]);

  return (
    <ProductContext.Provider value={{ 
      products, 
      loading, 
      loadProducts, 
      reserveStock, 
      releaseStock,
      getProductStock
    }}>
      {children}
    </ProductContext.Provider>
  );
};
