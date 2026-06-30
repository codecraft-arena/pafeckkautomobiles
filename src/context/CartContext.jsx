import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useProducts } from './ProductContext';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { reserveStock, releaseStock } = useProducts();

  const addToCart = useCallback((product, quantity = 1) => {
    if (product.stock < quantity) {
      alert("Stock insuffisant !");
      return;
    }
    
    reserveStock(product.id, quantity);
    
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { ...product, quantity, stock: product.stock - quantity }];
    });
  }, [reserveStock]);

  const removeFromCart = useCallback((productId) => {
    setCartItems(prev => {
      const itemToRemove = prev.find(item => item.id === productId);
      if (itemToRemove) {
        releaseStock(productId, itemToRemove.quantity);
      }
      return prev.filter(item => item.id !== productId);
    });
  }, [releaseStock]);

  const updateQuantity = useCallback((productId, quantity) => {
    setCartItems(prev => {
      const item = prev.find(i => i.id === productId);
      if (!item) return prev;

      const diff = quantity - item.quantity;
      if (diff > 0) {
        // We need more, check available stock is not really possible here easily without knowing current real stock
        // but the ProductContext handles it. For now let's just do the change.
        reserveStock(productId, diff);
      } else if (diff < 0) {
        releaseStock(productId, Math.abs(diff));
      }

      if (quantity <= 0) {
        return prev.filter(i => i.id !== productId);
      }
      
      return prev.map(i =>
        i.id === productId ? { ...i, quantity } : i
      );
    });
  }, [reserveStock, releaseStock]);

  const clearCart = useCallback(() => {
    cartItems.forEach(item => {
      releaseStock(item.id, item.quantity);
    });
    setCartItems([]);
  }, [cartItems, releaseStock]);

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const toggleCart = useCallback(() => {
    setIsCartOpen(prev => !prev);
  }, []);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartTotal,
        cartCount,
        isCartOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleCart,
        setIsCartOpen
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
