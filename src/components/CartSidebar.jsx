import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/products';
import './CartSidebar.css';

const CartSidebar = () => {
  const { cartItems, cartTotal, cartCount, isCartOpen, setIsCartOpen, updateQuantity, removeFromCart } = useCart();

  return (
    <>
      {/* Overlay */}
      <div
        className={`cart-overlay ${isCartOpen ? 'cart-overlay--open' : ''}`}
        onClick={() => setIsCartOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`cart-sidebar ${isCartOpen ? 'cart-sidebar--open' : ''}`} id="cart-sidebar">
        {/* Header */}
        <div className="cart-sidebar__header">
          <h3 className="cart-sidebar__title">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            Panier ({cartCount})
          </h3>
          <button
            className="cart-sidebar__close"
            onClick={() => setIsCartOpen(false)}
            id="cart-close"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Items */}
        <div className="cart-sidebar__items">
          {cartItems.length === 0 ? (
            <div className="cart-sidebar__empty">
              <div className="cart-sidebar__empty-icon"><ShoppingCart size={48} className="text-muted" /></div>
              <p>Votre panier est vide</p>
              <Link
                to="/boutique"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsCartOpen(false)}
              >
                Parcourir la boutique
              </Link>
            </div>
          ) : (
            cartItems.map((item) => (
              <div className="cart-item" key={item.id} id={`cart-item-${item.id}`}>
                <img src={item.image} alt={item.name} className="cart-item__image" />
                <div className="cart-item__details">
                  <h4 className="cart-item__name">{item.name}</h4>
                  <p className="cart-item__price">{formatPrice(item.price)}</p>
                  <div className="cart-item__quantity">
                    <button
                      className="cart-item__qty-btn"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      −
                    </button>
                    <span className="cart-item__qty-value">{item.quantity}</span>
                    <button
                      className="cart-item__qty-btn"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                <button
                  className="cart-item__remove"
                  onClick={() => removeFromCart(item.id)}
                  aria-label={`Supprimer ${item.name}`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cartItems.length > 0 && (
          <div className="cart-sidebar__footer">
            <div className="cart-sidebar__total">
              <span>Total</span>
              <span className="cart-sidebar__total-price">{formatPrice(cartTotal)}</span>
            </div>
            <Link
              to="/panier"
              className="btn btn-primary btn-lg cart-sidebar__checkout"
              onClick={() => setIsCartOpen(false)}
              id="checkout-btn"
            >
              Voir le panier complet
            </Link>
          </div>
        )}
      </aside>
    </>
  );
};

export default CartSidebar;
