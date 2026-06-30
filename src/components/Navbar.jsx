import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Settings, User, Home, Wrench, ShoppingBag, Info, Mail,
  ChevronRight, X, ShoppingCart
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { cartCount, toggleCart } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close menu on route change
  useEffect(() => {
    setIsMobileOpen(false);
    setIsSearchOpen(false);
  }, [location]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isMobileOpen]);

  const navLinks = [
    { path: '/',           label: 'Accueil',    icon: <Home size={18} /> },
    { path: '/pieces-auto', label: 'Pièces Auto', icon: <Wrench size={18} /> },
    { path: '/boutique',   label: 'Boutique',   icon: <ShoppingBag size={18} /> },
    { path: '/a-propos',   label: 'À Propos',   icon: <Info size={18} /> },
    { path: '/contact',    label: 'Contact',    icon: <Mail size={18} /> },
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/boutique?search=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  const closeMobile = () => setIsMobileOpen(false);

  return (
    <nav className={`navbar ${isScrolled ? 'navbar--scrolled' : ''}`} id="main-navbar">
      <div className="navbar__container container">
        {/* Logo */}
        <Link to="/" className="navbar__logo" id="navbar-logo">
          <div className="navbar__logo-icon">
            <img src="/images/logo-tctl-transparent.png" alt="PAFECKK Automobiles Logo" className="navbar__logo-image" />
          </div>
          <div className="navbar__logo-text">
            <span className="navbar__logo-name">PAFECKK Automobiles</span>
            <span className="navbar__logo-tagline">Pièces Auto | Lifestyle &amp; Tech</span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="navbar__links">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`navbar__link ${location.pathname === link.path ? 'navbar__link--active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Actions */}
        <div className="navbar__actions">
          {/* Search */}
          <button
            className="navbar__action-btn"
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            id="search-toggle"
            aria-label="Rechercher"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </button>

          {/* Cart */}
          <button
            className="navbar__action-btn navbar__cart-btn"
            onClick={toggleCart}
            id="cart-toggle"
            aria-label="Panier"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            {cartCount > 0 && (
              <span className="navbar__cart-badge">{cartCount}</span>
            )}
          </button>

          {/* User */}
          {isAuthenticated ? (
            <Link to="/mon-compte" className="navbar__action-btn" aria-label="Mon Compte">
              <User size={20} />
            </Link>
          ) : (
            <Link to="/auth" className="navbar__action-btn" aria-label="Connexion">
              <User size={20} />
            </Link>
          )}

          {/* Admin Link (desktop only) */}
          <Link to="/admin" className="navbar__admin-link" id="admin-link" aria-label="Administration">
            <Settings size={18} />
          </Link>

          {/* Mobile Burger */}
          <button
            className={`navbar__burger ${isMobileOpen ? 'navbar__burger--open' : ''}`}
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            id="mobile-menu-toggle"
            aria-label="Menu"
            aria-expanded={isMobileOpen}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className={`navbar__search ${isSearchOpen ? 'navbar__search--open' : ''}`}>
        <form className="navbar__search-form container" onSubmit={handleSearch}>
          <input
            type="text"
            className="navbar__search-input"
            placeholder="Rechercher un produit..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            id="search-input"
          />
          <button type="submit" className="btn btn-primary btn-sm" id="search-submit">
            Rechercher
          </button>
        </form>
      </div>

      {/* Mobile Overlay Backdrop */}
      <div
        className={`navbar__mobile-overlay ${isMobileOpen ? 'navbar__mobile-overlay--open' : ''}`}
        onClick={closeMobile}
        aria-hidden="true"
      />

      {/* Mobile Drawer */}
      <div
        className={`navbar__mobile ${isMobileOpen ? 'navbar__mobile--open' : ''}`}
        id="mobile-menu"
        aria-hidden={!isMobileOpen}
      >
        {/* Drawer Header */}
        <div className="navbar__mobile-header">
          <span className="navbar__mobile-header-title">Menu</span>
          <button
            className="navbar__mobile-close"
            onClick={closeMobile}
            aria-label="Fermer le menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="navbar__mobile-nav" aria-label="Navigation mobile">
          <p className="navbar__mobile-section-label">Navigation</p>
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`navbar__mobile-link ${location.pathname === link.path ? 'navbar__mobile-link--active' : ''}`}
              onClick={closeMobile}
            >
              <span className="navbar__mobile-link-icon">{link.icon}</span>
              <span className="navbar__mobile-link-label">{link.label}</span>
              <ChevronRight size={16} className="navbar__mobile-link-arrow" />
            </Link>
          ))}

          <div className="navbar__mobile-divider" />

          <p className="navbar__mobile-section-label">Mon Espace</p>

          <Link
            to={isAuthenticated ? '/mon-compte' : '/auth'}
            className="navbar__mobile-link"
            onClick={closeMobile}
          >
            <span className="navbar__mobile-link-icon"><User size={18} /></span>
            <span className="navbar__mobile-link-label">
              {isAuthenticated ? `Mon Compte — ${user?.name?.split(' ')[0]}` : 'Connexion / Inscription'}
            </span>
            <ChevronRight size={16} className="navbar__mobile-link-arrow" />
          </Link>

          <Link
            to="/admin"
            className="navbar__mobile-link"
            onClick={closeMobile}
          >
            <span className="navbar__mobile-link-icon"><Settings size={18} /></span>
            <span className="navbar__mobile-link-label">Administration</span>
            <ChevronRight size={16} className="navbar__mobile-link-arrow" />
          </Link>
        </nav>

        {/* Drawer Footer */}
        <div className="navbar__mobile-footer">
          <button
            className="btn btn-outline"
            onClick={() => { closeMobile(); toggleCart(); }}
            id="mobile-cart-btn"
          >
            <ShoppingCart size={16} />
            Panier {cartCount > 0 && `(${cartCount})`}
          </button>
          {!isAuthenticated && (
            <Link to="/auth" className="btn btn-primary" onClick={closeMobile} id="mobile-auth-btn">
              Se connecter
            </Link>
          )}
          {isAuthenticated && (
            <button
              className="btn btn-primary"
              onClick={() => { logout(); closeMobile(); }}
              id="mobile-logout-btn"
            >
              Déconnexion
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
