import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AlertTriangle, Truck, Lock, Package, Loader2 } from 'lucide-react';
import { formatPrice } from '../data/products';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import './ProductDetail.css';

const ProductDetail = () => {
  const { id } = useParams();
  const { products, loading: productsLoading } = useProducts();
  
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);

  const product = products.find(p => p.id === parseInt(id));
  const relatedProducts = products.filter(p => p.category === product?.category && p.id !== product?.id).slice(0, 4);

  if (productsLoading) {
    return (
      <main className="product-detail" id="product-detail-page">
        <div className="container flex justify-center items-center h-[60vh]">
          <Loader2 className="animate-spin text-[var(--color-primary)]" size={48} />
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-detail" id="product-detail-page">
        <div className="container" style={{ paddingTop: '10rem', textAlign: 'center' }}>
          <h1>Produit non trouvé</h1>
          <p style={{ color: 'var(--color-text-muted)', margin: '1rem 0' }}>
            Le produit que vous recherchez n'existe pas.
          </p>
          <Link to="/boutique" className="btn btn-primary">Retour à la boutique</Link>
        </div>
      </main>
    );
  }

  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : null;

  const handleAddToCart = () => {
    addToCart(product, quantity);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  return (
    <main className="product-detail" id="product-detail-page">
      {/* Breadcrumb */}
      <div className="product-detail__breadcrumb">
        <div className="container">
          <nav className="breadcrumb">
            <Link to="/">Accueil</Link>
            <span>/</span>
            <Link to="/boutique">Boutique</Link>
            <span>/</span>
            <Link to={`/boutique?cat=${product.category}`}>
              {product.category === 'auto' ? 'Pièces Auto' : product.category === 'lifestyle' ? 'Lifestyle' : 'Tech'}
            </Link>
            <span>/</span>
            <span className="breadcrumb--current">{product.name}</span>
          </nav>
        </div>
      </div>

      {/* Product Section */}
      <section className="product-detail__main">
        <div className="container">
          <div className="product-detail__grid">
            {/* Images */}
            <div className="product-detail__images animate-fadeInUp">
              <div className="product-detail__main-image">
                <img
                  src={product.images[activeImage]}
                  alt={product.name}
                  id="product-main-image"
                />
                {discount && (
                  <span className="product-detail__discount">-{discount}%</span>
                )}
                {product.badge && (
                  <span className={`product-detail__badge badge ${product.badge === 'Promo' ? 'badge-coral' : product.badge === 'Nouveau' ? 'badge-sky' : 'badge-success'}`}>
                    {product.badge}
                  </span>
                )}
              </div>
              {product.images.length > 1 && (
                <div className="product-detail__thumbs">
                  {product.images.map((img, i) => (
                    <button
                      key={i}
                      className={`product-detail__thumb ${i === activeImage ? 'product-detail__thumb--active' : ''}`}
                      onClick={() => setActiveImage(i)}
                    >
                      <img src={img} alt={`${product.name} - ${i + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="product-detail__info animate-fadeInUp" style={{ animationDelay: '0.15s' }}>
              <span className="product-detail__category">
                {product.category === 'auto' ? 'Pièces Auto' : product.category === 'lifestyle' ? 'Lifestyle & Mode' : 'Tech & Informatique'}
              </span>

              <h1 className="product-detail__name" id="product-name">{product.name}</h1>

              {/* Rating */}
              <div className="product-detail__rating">
                <div className="product-detail__stars">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className={`star ${i < Math.floor(product.rating) ? 'star--filled' : ''}`}>★</span>
                  ))}
                </div>
                <span>{product.rating} / 5</span>
                <span className="product-detail__reviews-count">({product.reviews} avis)</span>
              </div>

              {/* Price */}
              <div className="product-detail__prices">
                <span className="product-detail__price" id="product-price">
                  {formatPrice(product.price)}
                </span>
                {product.oldPrice && (
                  <span className="product-detail__old-price">
                    {formatPrice(product.oldPrice)}
                  </span>
                )}
                {discount && (
                  <span className="product-detail__save">
                    Économisez {formatPrice(product.oldPrice - product.price)}
                  </span>
                )}
              </div>

              {/* Description */}
              <p className="product-detail__description">{product.description}</p>

              {/* Stock */}
              <div className="product-detail__stock-info">
                {product.stock > 10 ? (
                  <span className="product-detail__stock-ok">✓ En stock ({product.stock} disponibles)</span>
                ) : product.stock > 0 ? (
                  <span className="product-detail__stock-low flex items-center gap-1"><AlertTriangle size={16}/> Plus que {product.stock} en stock — Commandez vite !</span>
                ) : (
                  <span className="product-detail__stock-out">✗ Rupture de stock</span>
                )}
              </div>

              {/* Quantity & Add to Cart */}
              <div className="product-detail__actions">
                <div className="product-detail__quantity">
                  <button
                    className="product-detail__qty-btn"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    −
                  </button>
                  <span className="product-detail__qty-value">{quantity}</span>
                  <button
                    className="product-detail__qty-btn"
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    disabled={quantity >= product.stock}
                  >
                    +
                  </button>
                </div>

                <button
                  className={`btn btn-primary btn-lg product-detail__add-btn ${addedToCart ? 'product-detail__add-btn--added' : ''}`}
                  onClick={handleAddToCart}
                  disabled={product.stock === 0}
                  id="add-to-cart-detail"
                >
                  {addedToCart ? (
                    <>✓ Ajouté au panier !</>
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
                        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                      </svg>
                      Ajouter au panier — {formatPrice(product.price * quantity)}
                    </>
                  )}
                </button>
              </div>

              {/* Extra info */}
              <div className="product-detail__extras">
                <div className="product-detail__extra flex items-center gap-2">
                  <span><Truck size={18}/></span> Livraison disponible au Cameroun
                </div>
                <div className="product-detail__extra flex items-center gap-2">
                  <span><Lock size={18}/></span> Paiement sécurisé
                </div>
                <div className="product-detail__extra flex items-center gap-2">
                  <span><Package size={18}/></span> Retour sous 7 jours
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="product-detail__related section-padding" id="related-products">
          <div className="container">
            <h2 className="product-detail__related-title">
              Produits <span className="text-gradient-ocean">Similaires</span>
            </h2>
            <div className="product-detail__related-grid">
              {relatedProducts.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
};

export default ProductDetail;
