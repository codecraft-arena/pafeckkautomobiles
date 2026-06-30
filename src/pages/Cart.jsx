import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, CreditCard, Smartphone, Landmark, Loader2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../data/products';
import { useState, useEffect } from 'react';
import './Cart.css';

const Cart = () => {
  const { cartItems, cartTotal, cartCount, updateQuantity, removeFromCart, clearCart } = useCart();
  const { isAuthenticated, token } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // States for Monetbil Payment Modal
  const [showModal, setShowModal] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('direct'); // 'direct' or 'widget'
  const [phoneNumber, setPhoneNumber] = useState('');
  const [paymentStep, setPaymentStep] = useState('select'); // 'select', 'pending', 'success', 'failed'
  const [ussdInstructions, setUssdInstructions] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [pollInterval, setPollInterval] = useState(null);

  // Clean up polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [pollInterval]);

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }

    setLoading(true);
    try {
      const orderData = {
        items: cartItems.map(item => ({
          product_id: item.id,
          quantity: item.quantity,
          price: item.price
        })),
        total_amount: cartTotal
      };

      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/user/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(orderData)
      });

      const data = await response.json();

      if (response.ok) {
        setCreatedOrderId(data.order_id);
        setPaymentStep('select');
        setShowModal(true);
      } else {
        alert(data.error || 'Une erreur est survenue lors de la commande.');
      }
    } catch (error) {
      console.error('Erreur:', error);
      alert('Impossible de joindre le serveur.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartDirectPayment = async (e) => {
    e.preventDefault();
    if (!phoneNumber) {
      alert("Veuillez saisir votre numéro de téléphone.");
      return;
    }

    setLoading(true);
    setErrorMessage('');
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/payment/checkout-direct`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: createdOrderId,
          phonenumber: phoneNumber
        })
      });

      const data = await response.json();

      if (response.ok && data.status === 'REQUEST_ACCEPTED') {
        setUssdInstructions({
          ussd: data.channel_ussd,
          channel: data.channel_name,
          paymentId: data.paymentId
        });
        setPaymentStep('pending');
        startPolling(data.paymentId);
      } else {
        setErrorMessage(data.error || 'Erreur lors de l\'initialisation du paiement direct.');
      }
    } catch (error) {
      console.error('Direct payment error:', error);
      setErrorMessage('Impossible de contacter le serveur de paiement.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartWidgetPayment = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/payment/checkout-widget`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: createdOrderId
        })
      });

      const data = await response.json();

      if (response.ok && data.payment_url) {
        // Rediriger vers l'URL de paiement Monetbil (ou Sandbox)
        window.location.href = data.payment_url;
      } else {
        setErrorMessage(data.error || 'Erreur lors de la génération du lien de paiement.');
      }
    } catch (error) {
      console.error('Widget payment error:', error);
      setErrorMessage('Impossible de contacter le serveur de paiement.');
    } finally {
      setLoading(false);
    }
  };

  const startPolling = (paymentId) => {
    // Clear any existing poll
    if (pollInterval) clearInterval(pollInterval);

    const interval = setInterval(async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const response = await fetch(`${apiUrl}/payment/status/${paymentId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        
        if (data.status === 'SUCCESS') {
          clearInterval(interval);
          setPaymentStep('success');
          // Clear cart and redirect after 3 seconds
          setTimeout(() => {
            clearCart();
            setShowModal(false);
            navigate('/mon-compte');
          }, 3000);
        } else if (data.status === 'FAILED') {
          clearInterval(interval);
          setPaymentStep('failed');
          setErrorMessage(data.message || "Le paiement a échoué ou a été annulé.");
        }
      } catch (err) {
        console.error("Polling status error:", err);
      }
    }, 3000);
    setPollInterval(interval);
  };

  const handleCloseModal = () => {
    if (pollInterval) clearInterval(pollInterval);
    setShowModal(false);
    clearCart();
    // Redirect to account so they can see order pending payment
    alert("Votre commande a bien été enregistrée. Vous pourrez la régler plus tard depuis votre compte.");
    navigate('/mon-compte');
  };

  if (cartItems.length === 0) {
    return (
      <main className="cart-page" id="cart-page">
        <div className="cart-page__header">
          <div className="container">
            <h1 className="cart-page__title">Votre <span className="text-gradient">Panier</span></h1>
          </div>
        </div>
        <div className="container">
          <div className="cart-page__empty">
            <div className="cart-page__empty-icon"><ShoppingCart size={48} className="text-muted" /></div>
            <h2>Votre panier est vide</h2>
            <p>Ajoutez des produits pour commencer</p>
            <Link to="/boutique" className="btn btn-primary btn-lg">Découvrir nos produits</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page" id="cart-page">
      <div className="cart-page__header">
        <div className="container">
          <h1 className="cart-page__title">Votre <span className="text-gradient">Panier</span></h1>
          <p className="cart-page__subtitle">{cartCount} article{cartCount > 1 ? 's' : ''}</p>
        </div>
      </div>
      <div className="cart-page__content container">
        <div className="cart-page__items">
          {cartItems.map((item) => (
            <div className="cart-page__item" key={item.id}>
              <div className="cart-page__item-product">
                <img src={item.image} alt={item.name} className="cart-page__item-image" />
                <div>
                  <Link to={`/produit/${item.id}`} className="cart-page__item-name">{item.name}</Link>
                  <span className="cart-page__item-cat">
                    {item.category === 'auto' ? 'Pièces Auto' : item.category === 'lifestyle' ? 'Lifestyle' : 'Tech'}
                  </span>
                </div>
              </div>
              <div className="cart-page__item-price">{formatPrice(item.price)}</div>
              <div className="cart-page__item-quantity">
                <button className="cart-page__qty-btn" onClick={() => updateQuantity(item.id, item.quantity - 1)}>−</button>
                <span>{item.quantity}</span>
                <button className="cart-page__qty-btn" onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
              </div>
              <div className="cart-page__item-total">{formatPrice(item.price * item.quantity)}</div>
              <button className="cart-page__item-remove" onClick={() => removeFromCart(item.id)}>✕</button>
            </div>
          ))}
          <div className="cart-page__actions-row">
            <Link to="/boutique" className="btn btn-outline">← Continuer mes achats</Link>
            <button className="btn btn-outline" onClick={clearCart}>Vider le panier</button>
          </div>
        </div>
        <aside className="cart-page__summary glass">
          <h3 className="cart-page__summary-title">Récapitulatif</h3>
          <div className="cart-page__summary-row"><span>Sous-total</span><span>{formatPrice(cartTotal)}</span></div>
          <div className="cart-page__summary-row"><span>Livraison</span><span>À calculer</span></div>
          <div className="cart-page__summary-total"><span>Total</span><span>{formatPrice(cartTotal)}</span></div>
          <button 
            className="btn btn-primary btn-lg" 
            style={{width:'100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}} 
            onClick={handleCheckout}
            disabled={loading}
          >
            {loading ? <Loader2 className="animate-spin" /> : <CreditCard size={20} />}
            {loading ? 'Traitement...' : 'Procéder au paiement'}
          </button>
          <p className="cart-page__payment-info flex items-center justify-center gap-2"><CreditCard size={18}/> <Smartphone size={18}/> Mobile Money | <Landmark size={18}/> Virement</p>
        </aside>
      </div>

      {/* Monetbil Payment Modal */}
      {showModal && (
        <div className="checkout-modal-overlay">
          <div className="checkout-modal-content">
            <button className="checkout-modal-close" onClick={handleCloseModal}>
              <X size={24} />
            </button>

            {paymentStep === 'select' && (
              <>
                <h2 className="checkout-modal-title">Choisir le mode de paiement</h2>
                <p className="checkout-modal-desc">
                  Commande #{createdOrderId} &bull; Total: {formatPrice(cartTotal)}
                </p>

                <div 
                  className={`checkout-option-card ${paymentMethod === 'direct' ? 'selected' : ''}`}
                  onClick={() => setPaymentMethod('direct')}
                >
                  <div className="checkout-option-icon">
                    <Smartphone size={24} />
                  </div>
                  <div>
                    <h3 className="checkout-option-title">Paiement Mobile Money Direct</h3>
                    <p className="checkout-option-desc">Saisissez votre numéro MTN ou Orange Money pour payer directement.</p>
                  </div>
                </div>

                <div 
                  className={`checkout-option-card ${paymentMethod === 'widget' ? 'selected' : ''}`}
                  onClick={() => setPaymentMethod('widget')}
                >
                  <div className="checkout-option-icon">
                    <CreditCard size={24} />
                  </div>
                  <div>
                    <h3 className="checkout-option-title">Portail sécurisé Monetbil (Widget)</h3>
                    <p className="checkout-option-desc">Redirection externe vers la page de paiement sécurisée de Monetbil.</p>
                  </div>
                </div>

                {errorMessage && (
                  <div style={{color: 'var(--color-coral)', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '6px'}}>
                    <AlertCircle size={16} /> {errorMessage}
                  </div>
                )}

                {paymentMethod === 'direct' ? (
                  <form onSubmit={handleStartDirectPayment}>
                    <div className="checkout-form-group">
                      <label htmlFor="phone">Numéro de téléphone (Cameroun)</label>
                      <input 
                        id="phone"
                        type="tel" 
                        className="checkout-input" 
                        placeholder="Ex: 237677123456 ou 699123456" 
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        required
                      />
                    </div>
                    <button 
                      type="submit" 
                      className="btn btn-primary btn-lg" 
                      style={{width: '100%', marginTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}
                      disabled={loading}
                    >
                      {loading ? <Loader2 className="animate-spin" /> : <Smartphone size={20} />}
                      {loading ? 'Initialisation...' : 'Payer maintenant'}
                    </button>
                  </form>
                ) : (
                  <button 
                    onClick={handleStartWidgetPayment} 
                    className="btn btn-primary btn-lg" 
                    style={{width: '100%', marginTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}
                    disabled={loading}
                  >
                    {loading ? <Loader2 className="animate-spin" /> : <CreditCard size={20} />}
                    {loading ? 'Redirection...' : 'Ouvrir la page de paiement'}
                  </button>
                )}
              </>
            )}

            {paymentStep === 'pending' && ussdInstructions && (
              <div style={{textAlign: 'center'}}>
                <Loader2 className="animate-spin" size={48} style={{color: 'var(--color-sky)', margin: '0 auto 1.5rem'}} />
                <h2 className="checkout-modal-title">Validation sur votre téléphone</h2>
                <p style={{fontSize: '0.95rem', margin: '1rem 0'}}>
                  Un message de facturation a été envoyé sur votre téléphone <strong>{phoneNumber}</strong> ({ussdInstructions.channel}).
                </p>
                <div className="checkout-ussd-box">
                  <p style={{fontSize: '0.85rem', color: '#94a3b8', margin: 0}}>Si aucun message ne s'affiche, veuillez composer :</p>
                  <p className="checkout-ussd-code">{ussdInstructions.ussd}</p>
                  <p style={{fontSize: '0.8rem', color: '#94a3b8', margin: 0}}>Puis saisissez votre code PIN pour valider.</p>
                </div>
                <p style={{fontSize: '0.85rem', color: 'var(--color-sky)', animation: 'pulse 2s infinite'}}>
                  En attente de la validation du paiement...
                </p>
              </div>
            )}

            {paymentStep === 'success' && (
              <div style={{textAlign: 'center', padding: '1.5rem 0'}}>
                <CheckCircle2 size={64} style={{color: 'var(--color-green)', margin: '0 auto 1.5rem'}} />
                <h2 className="checkout-modal-title" style={{color: 'var(--color-green)'}}>Paiement réussi !</h2>
                <p style={{fontSize: '0.95rem', marginTop: '1rem'}}>
                  Votre commande #{createdOrderId} a été validée avec succès.
                </p>
                <p style={{fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.5rem'}}>
                  Redirection vers votre compte dans quelques instants...
                </p>
              </div>
            )}

            {paymentStep === 'failed' && (
              <div style={{textAlign: 'center', padding: '1.5rem 0'}}>
                <AlertCircle size={64} style={{color: 'var(--color-coral)', margin: '0 auto 1.5rem'}} />
                <h2 className="checkout-modal-title" style={{color: 'var(--color-coral)'}}>Échec du paiement</h2>
                <p style={{fontSize: '0.95rem', marginTop: '1rem'}}>
                  {errorMessage || 'Une erreur est survenue lors de la validation du paiement.'}
                </p>
                <div style={{display: 'flex', gap: '12px', marginTop: '2rem'}}>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => setPaymentStep('select')} 
                    style={{flex: 1}}
                  >
                    Réessayer
                  </button>
                  <button 
                    className="btn btn-outline" 
                    onClick={handleCloseModal} 
                    style={{flex: 1}}
                  >
                    Fermer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
};

export default Cart;
