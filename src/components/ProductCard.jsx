import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { formatPrice } from '../data/products';
import { useCart } from '../context/CartContext';
import './ProductCard.css';

const ProductCard = ({ product, index = 0 }) => {
  const { addToCart } = useCart();
  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : null;

  return (
    <div
      className="product-card card"
      style={{ animationDelay: `${index * 0.08}s` }}
      id={`product-card-${product.id}`}
    >
      {/* Image */}
      <Link to={`/produit/${product.id}`} className="product-card__image-wrapper">
        <img
          src={product.image}
          alt={product.name}
          className="product-card__image"
          loading="lazy"
        />
        <div className="product-card__overlay">
          <span className="product-card__view">Voir le produit →</span>
        </div>
        {product.badge && (
          <span className={`product-card__badge badge ${product.badge === 'Promo' ? 'badge-coral' : product.badge === 'Nouveau' ? 'badge-sky' : 'badge-success'}`}>
            {product.badge}
          </span>
        )}
        {discount && (
          <span className="product-card__discount">-{discount}%</span>
        )}
      </Link>

      {/* Content */}
      <div className="product-card__content">
        <div className="flex justify-between items-start mb-1">
          <span className="product-card__category">
            {product.category === 'auto' ? 'Pièces Auto' : product.category === 'lifestyle' ? 'Lifestyle' : 'Tech'}
          </span>
          <span className="text-[10px] font-bold text-[var(--color-sky)] uppercase tracking-wider">
            {product.stock} DISPONIBLES
          </span>
        </div>
        <Link to={`/produit/${product.id}`}>
          <h3 className="product-card__name">{product.name}</h3>
        </Link>
        
        {/* Description */}
        <p className="product-card__description">
          {product.description?.length > 80 
            ? product.description.substring(0, 80) + '...' 
            : product.description}
        </p>

        {/* Rating */}
        <div className="product-card__rating">
          <div className="product-card__stars">
            {[...Array(5)].map((_, i) => (
              <span key={i} className={`star ${i < Math.floor(product.rating) ? 'star--filled' : ''}`}>★</span>
            ))}
          </div>
          <span className="product-card__reviews">({product.reviews})</span>
        </div>

        {/* Price */}
        <div className="product-card__price-row">
          <div className="product-card__prices">
            <span className="product-card__price">{formatPrice(product.price)}</span>
            {product.oldPrice && (
              <span className="product-card__old-price">{formatPrice(product.oldPrice)}</span>
            )}
          </div>
        </div>

        {/* Stock indicator */}
        <div className="product-card__stock">
          <div className="w-full bg-gray-700 h-1.5 rounded-full mb-2 overflow-hidden">
            <div 
              className={`h-full rounded-full ${product.stock > 10 ? 'bg-green-500' : product.stock > 0 ? 'bg-orange-500' : 'bg-red-500'}`}
              style={{ width: `${Math.min((product.stock / 50) * 100, 100)}%` }}
            ></div>
          </div>
          {product.stock > 10 ? (
            <span className="product-card__stock-ok">✓ En stock ({product.stock})</span>
          ) : product.stock > 0 ? (
            <span className="product-card__stock-low flex items-center gap-1"><AlertTriangle size={14}/> Plus que {product.stock} en stock</span>
          ) : (
            <span className="product-card__stock-out">✗ Rupture de stock</span>
          )}
        </div>

        {/* Add to cart */}
        <button
          className="product-card__add-btn btn btn-primary"
          onClick={() => addToCart(product)}
          disabled={product.stock === 0}
          id={`add-to-cart-${product.id}`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
          </svg>
          Ajouter au panier
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
