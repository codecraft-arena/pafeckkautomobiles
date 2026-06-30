import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Users, Wrench, Laptop, Truck, DollarSign, ShieldCheck, Rocket, Search, 
  Car, Settings, Disc, Lightbulb, Zap, Shield, Droplet, Cpu, User, 
  ChevronRight, Hash, Clock, Star, ArrowRight, Tag, ShoppingBag 
} from 'lucide-react';
import ProductCard from "../components/ProductCard";
import { formatPrice } from "../data/products";
import { useProducts } from "../context/ProductContext";
import { vehicleBrands } from "../data/vehicles";
import "./Home.css";

const heroSlides = [
  {
    image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=800&h=800&fit=crop",
    title: "Pièces Auto d'Origine",
    tag: "Haute Qualité",
  },
  {
    image: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800&h=800&fit=crop",
    title: "Collection Lifestyle & Mode",
    tag: "Campus Style",
  },
  {
    image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&h=800&fit=crop",
    title: "Technologie & Gadgets",
    tag: "Vie Connectée",
  }
];

const Home = () => {
  const navigate = useNavigate();
  const { products } = useProducts();
  const [currentSlide, setCurrentSlide] = useState(0);
  
  // Dynamic Boutique Category Tabs
  const [boutiqueTab, setBoutiqueTab] = useState("all"); // "all", "lifestyle", "tech"

  // Vehicle Search State
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [searchType, setSearchType] = useState("vehicle"); // "vehicle" or "plate"
  const [plateNumber, setPlateNumber] = useState("");

  // Countdown timer state for Flash Sale (target end of day)
  const [timeLeft, setTimeLeft] = useState({ hours: 4, minutes: 34, seconds: 12 });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const target = new Date();
      target.setHours(23, 59, 59, 999); // target end of today
      
      const difference = target - now;
      if (difference <= 0) {
        return { hours: 0, minutes: 0, seconds: 0 };
      }
      
      return {
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60)
      };
    };

    setTimeLeft(calculateTimeLeft());
    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Products filtering
  const trendingAuto = products.filter(p => p.category === 'auto' && p.featured).slice(0, 6);
  
  const filteredBoutique = products.filter(p => {
    if (boutiqueTab === "all") {
      return (p.category === 'lifestyle' || p.category === 'tech') && p.featured;
    }
    return p.category === boutiqueTab && p.featured;
  }).slice(0, 6);

  // Auto-advance slides every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const goToSlide = useCallback((index) => {
    setCurrentSlide(index);
  }, []);

  // Handlers for vehicle search
  const handleBrandChange = (e) => {
    setSelectedBrand(e.target.value);
    setSelectedModel("");
    setSelectedYear("");
  };

  const handleModelChange = (e) => {
    setSelectedModel(e.target.value);
    setSelectedYear("");
  };

  const handleYearChange = (e) => {
    setSelectedYear(e.target.value);
  };

  const handleSearch = () => {
    if (searchType === "vehicle") {
      if (selectedBrand && selectedModel && selectedYear) {
        navigate(`/pieces-auto?brand=${selectedBrand}&model=${selectedModel}&year=${selectedYear}`);
      }
    } else {
      if (plateNumber) {
        navigate(`/pieces-auto?plate=${plateNumber}`);
      }
    }
  };

  const currentBrandData = vehicleBrands.find(b => b.id === selectedBrand);
  const currentModelData = currentBrandData?.models.find(m => m.id === selectedModel);

  // Hardcoded sub-shop details for "Best Selling Stores" layout
  const storeUniverses = [
    {
      id: "tech",
      name: "PAFECKK Tech & Gadgets",
      slogan: "High-tech & Accessoires",
      icon: <Laptop size={20} />,
      items: products.filter(p => p.category === "tech").slice(0, 3)
    },
    {
      id: "style",
      name: "PAFECKK Style & Mode",
      slogan: "Vêtements & Confort",
      icon: <User size={20} />,
      items: products.filter(p => p.category === "lifestyle").slice(0, 3)
    },
    {
      id: "outils",
      name: "PAFECKK Outillage & Pro",
      slogan: "Outils de professionnel",
      icon: <Wrench size={20} />,
      items: products.filter(p => p.category === "auto" && p.subCategory === "moteur").slice(0, 3)
    },
    {
      id: "entretien",
      name: "PAFECKK Entretien Auto",
      slogan: "Nettoyage & Fluides",
      icon: <Droplet size={20} />,
      items: products.filter(p => p.category === "auto" && p.subCategory === "suspension").slice(0, 3)
    }
  ];

  return (
    <main className="home" id="home-page">
      {/* Hero Section */}
      <section className="hero" id="hero-section">
        <div className="hero__content container">
          <div className="hero__text">
            <div className="hero__badge animate-fadeInUp">
              <span className="hero__badge-dot"></span>
              Bienvenue chez PAFECKK Automobiles
            </div>
            <h1
              className="hero__title animate-fadeInUp"
              style={{ animationDelay: "0.1s" }}
            >
              Pièces Auto, <span className="text-gradient">Lifestyle</span> &{" "}
              <span className="text-gradient-ocean">Tech</span>
            </h1>
            <p
              className="hero__subtitle animate-fadeInUp"
              style={{ animationDelay: "0.2s" }}
            >
              Une initiative étudiante pour vous accompagner dans vos projets automobiles,
              votre style de vie et vos besoins technologiques. Qualité et proximité au campus.
            </p>
            
            <div
              className="hero__actions animate-fadeInUp"
              style={{ animationDelay: "0.3s" }}
            >
              <Link
                to="/pieces-auto"
                className="btn btn-primary btn-lg"
                id="hero-shop-btn"
              >
                <Wrench size={18} />
                Découvrir Nos Pièces
              </Link>
              <Link
                to="/boutique"
                className="btn btn-secondary btn-lg"
                id="hero-boutique-btn"
              >
                Visiter la Boutique
              </Link>
            </div>

            {/* Stats */}
            <div
              className="hero__stats animate-fadeInUp"
              style={{ animationDelay: "0.4s" }}
            >
              <div className="hero__stat">
                <span className="hero__stat-number">500+</span>
                <span className="hero__stat-label">Produits</span>
              </div>
              <div className="hero__stat-divider"></div>
              <div className="hero__stat">
                <span className="hero__stat-number">1200+</span>
                <span className="hero__stat-label">Clients</span>
              </div>
              <div className="hero__stat-divider"></div>
              <div className="hero__stat">
                <span className="hero__stat-number">98%</span>
                <span className="hero__stat-label">Satisfaction</span>
              </div>
            </div>
          </div>

          {/* Right Side Slider Card */}
          <div className="hero__showcase animate-fadeInUp" style={{ animationDelay: "0.2s" }}>
            <div className="hero__slider-card">
              <img
                src={heroSlides[currentSlide].image}
                alt={heroSlides[currentSlide].title}
                className="hero__slider-img"
              />
              <div className="hero__slider-overlay">
                <span className="hero__slider-tag">{heroSlides[currentSlide].tag}</span>
                <h3 className="hero__slider-title">{heroSlides[currentSlide].title}</h3>
              </div>
            </div>
            
            {/* Slideshow Dots */}
            <div className="hero__dots">
              {heroSlides.map((_, index) => (
                <button
                  key={index}
                  className={`hero__dot ${index === currentSlide ? "hero__dot--active" : ""}`}
                  onClick={() => goToSlide(index)}
                  aria-label={`Slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
      
      {/* Search Section */}
      <section className="vehicle-search" id="vehicle-search-section">
        <div className="container">
          <div className="search-tabs">
            <div 
              className={`search-tab ${searchType === "vehicle" ? "search-tab--active" : ""}`}
              onClick={() => setSearchType("vehicle")}
            >
              <Car size={18} className="inline mr-2" /> Par Véhicule
            </div>
            <div 
              className={`search-tab ${searchType === "plate" ? "search-tab--active" : ""}`}
              onClick={() => setSearchType("plate")}
            >
              <Hash size={18} className="inline mr-2" /> Par Plaque
            </div>
          </div>

          <div className="vehicle-search__card">
            {searchType === "vehicle" ? (
              <div className="vehicle-search__grid">
                <div className="search-field">
                  <label><Car size={16} /> Marque</label>
                  <select 
                    className="input-field" 
                    value={selectedBrand} 
                    onChange={handleBrandChange}
                  >
                    <option value="">Sélectionner une marque</option>
                    {vehicleBrands.map(brand => (
                      <option key={brand.id} value={brand.id}>{brand.name}</option>
                    ))}
                  </select>
                </div>
                <div className="search-field">
                  <label><Settings size={16} /> Modèle</label>
                  <select 
                    className="input-field" 
                    value={selectedModel} 
                    onChange={handleModelChange}
                    disabled={!selectedBrand}
                  >
                    <option value="">Sélectionner un modèle</option>
                    {currentBrandData?.models.map(model => (
                      <option key={model.id} value={model.id}>{model.name}</option>
                    ))}
                  </select>
                </div>
                <div className="search-field">
                  <label><Users size={16} /> Année</label>
                  <select 
                    className="input-field" 
                    value={selectedYear} 
                    onChange={handleYearChange}
                    disabled={!selectedModel}
                  >
                    <option value="">Année</option>
                    {currentModelData?.years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <button 
                  className="btn btn-primary vehicle-search__btn"
                  disabled={!selectedYear}
                  onClick={handleSearch}
                >
                  <Search size={18} /> <span className="ml-2">Rechercher</span>
                </button>
              </div>
            ) : (
              <div className="plate-search__grid">
                <div className="search-field">
                  <label><Hash size={16} /> Immatriculation</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="Ex: LT 123 AA" 
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                  />
                </div>
                <div className="search-field">
                  <label><Car size={16} /> Région</label>
                  <select className="input-field">
                    <option>Littoral (LT)</option>
                    <option>Centre (CE)</option>
                    <option>Ouest (OU)</option>
                    <option>Nord (NO)</option>
                  </select>
                </div>
                <div className="search-field">
                  <label><Settings size={16} /> Type de pièce</label>
                  <select className="input-field">
                    <option>Toutes les pièces</option>
                    <option>Freinage</option>
                    <option>Moteur</option>
                    <option>Suspension</option>
                  </select>
                </div>
                <button 
                  className="btn btn-primary vehicle-search__btn"
                  onClick={handleSearch}
                >
                  <Search size={20} />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Trending Auto Parts / Flash Sale Section */}
      <section className="featured section-padding" id="trending-auto">
        <div className="container">
          <div className="flash-sale-header">
            <div>
              <span className="section-header__tag badge badge-sky">
                Pièces Auto
              </span>
              <h2 className="section-header__title">
                Offres <span className="text-gradient-ocean">Flash</span> & Plus En Vogue
              </h2>
            </div>
            
            {/* Real-time Countdown Timer Box */}
            <div className="countdown-timer">
              <span className="countdown-timer__label">
                <Clock size={14} /> Expire dans :
              </span>
              <span className="countdown-box">{String(timeLeft.hours).padStart(2, '0')}</span>
              <span className="countdown-colon">:</span>
              <span className="countdown-box">{String(timeLeft.minutes).padStart(2, '0')}</span>
              <span className="countdown-colon">:</span>
              <span className="countdown-box">{String(timeLeft.seconds).padStart(2, '0')}</span>
            </div>
          </div>

          <div className="featured__grid">
            {trendingAuto.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </div>

          <div className="featured__cta">
          <Link
              to="/pieces-auto"
              className="btn btn-primary btn-lg"
              id="see-all-auto"
            >
              Parcourir toutes les pièces auto
              <ChevronRight size={18} className="ml-2" />
            </Link>
          </div>
        </div>
      </section>

      {/* Trending Boutique Section / Today's For You! */}
      <section className="featured section-padding" id="trending-boutique" style={{ background: '#FFFFFF', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
        <div className="container">
          <div className="section-header">
            <span className="section-header__tag badge badge-coral">
              Notre Boutique
            </span>
            <h2 className="section-header__title">
              Aujourd'hui <span className="text-gradient">Pour Vous</span> !
            </h2>
            <p className="section-header__subtitle">
              Sélection exclusive des vêtements et gadgets high-tech les plus populaires, mis à jour quotidiennement.
            </p>
          </div>

          {/* Interactive filter tabs */}
          <div className="today-tabs">
            <button 
              className={`today-tab-btn ${boutiqueTab === "all" ? "active" : ""}`}
              onClick={() => setBoutiqueTab("all")}
            >
              Tout en Vogue
            </button>
            <button 
              className={`today-tab-btn ${boutiqueTab === "lifestyle" ? "active" : ""}`}
              onClick={() => setBoutiqueTab("lifestyle")}
            >
              Style & Mode
            </button>
            <button 
              className={`today-tab-btn ${boutiqueTab === "tech" ? "active" : ""}`}
              onClick={() => setBoutiqueTab("tech")}
            >
              Tech & Gadgets
            </button>
          </div>

          <div className="featured__grid">
            {filteredBoutique.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </div>

          <div className="featured__cta">
            <Link
              to="/boutique"
              className="btn btn-primary btn-lg"
              id="see-all-boutique"
            >
              Visiter la boutique complète
              <Rocket size={18} className="ml-2" />
            </Link>
          </div>
        </div>
      </section>

      {/* Parts Categories Section */}
      <section className="parts-categories section-padding" id="parts-categories">
        <div className="container">
          <div className="section-header">
            <span className="section-header__tag badge badge-coral">Catalogue</span>
            <h2 className="section-header__title">Catégories de <span className="text-gradient">Pièces</span></h2>
          </div>
          
          <div className="categories-scroll">
            {[
              { icon: <Settings size={26} />, name: "Moteur", desc: "Filtres, bougies..." },
              { icon: <Disc size={26} />, name: "Freinage", desc: "Disques, plaquettes..." },
              { icon: <Car size={26} />, name: "Suspension", desc: "Amortisseurs..." },
              { icon: <Lightbulb size={26} />, name: "Éclairage", desc: "Phares, feux..." },
              { icon: <Car size={26} />, name: "Carrosserie", desc: "Pare-chocs..." },
              { icon: <Zap size={26} />, name: "Électricité", desc: "Batteries..." },
            ].map((cat, i) => (
              <div key={i} className="part-category-card">
                <div className="part-category-icon">{cat.icon}</div>
                <h3 className="part-category-name">{cat.name}</h3>
                <p className="part-category-count">{cat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Best Selling Univers Section (BeliBeli Store Grid clone) */}
      <section className="univers-section section-padding" id="univers-section">
        <div className="container">
          <div className="section-header">
            <span className="section-header__tag badge badge-sky">Nos Univers</span>
            <h2 className="section-header__title">Découvrez Nos <span className="text-gradient">Boutiques Spécialisées</span></h2>
            <p className="section-header__subtitle">Des départements dédiés pour vous apporter le meilleur de chaque catégorie.</p>
          </div>

          <div className="univers-grid">
            {/* Left Big Card: PAFECKK Auto Mall */}
            <div className="univers-banner-card">
              <div className="univers-banner-card__bg"></div>
              <div className="univers-banner-card__content">
                <span className="univers-banner-card__tag">PAFECKK Auto Mall</span>
                <h3 className="univers-banner-card__title">L'Atelier & Pièces Auto</h3>
                <p className="univers-banner-card__desc">
                  Équipez votre véhicule avec le meilleur rapport qualité-prix. Freinage, électricité, suspension et entretien professionnel.
                </p>
                <Link to="/pieces-auto" className="btn btn-primary univers-banner-card__btn">
                  Visiter le catalogue auto <ArrowRight size={16} className="ml-2" />
                </Link>
              </div>
            </div>

            {/* Right 2x2 Grid of Sub-Shops */}
            <div className="univers-stores">
              {storeUniverses.map((store) => (
                <div className="store-card" key={store.id}>
                  <div className="store-header">
                    <div className="store-logo-wrapper">
                      {store.icon}
                    </div>
                    <div>
                      <h4 className="store-name">{store.name}</h4>
                      <span className="store-slogan">{store.slogan}</span>
                    </div>
                  </div>
                  
                  {/* 3 mini items preview */}
                  <div className="store-items">
                    {store.items.map((item) => (
                      <Link to={`/produit/${item.id}`} className="store-item" key={item.id}>
                        <img src={item.image} alt={item.name} className="store-item__img" />
                        <span className="store-item__price">{formatPrice(item.price).split(' ')[0]}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Slogan Promo Banner */}
      <section className="promo section-padding" id="promo-section" style={{ background: '#F8FAFC' }}>
        <div className="container">
          <div className="promo__banner">
            <div className="promo__content">
              <span className="badge badge-sky" style={{ background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}>
                Offre Spéciale
              </span>
              <h2 className="promo__title">
                Jusqu'à <span className="text-gradient-ocean" style={{ background: 'linear-gradient(135deg, #F87171, #EF4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>30% de Réduction</span>
              </h2>
              <p className="promo__text">
                Sur toute notre gamme de pièces auto. Profitez de nos prix exceptionnels — livraison disponible partout au Cameroun.
              </p>
              <Link
                to="/boutique?cat=auto"
                className="btn btn-secondary btn-lg"
                id="promo-btn"
                style={{ background: 'white', color: '#0F172A' }}
              >
                Profiter de l'offre
              </Link>
            </div>
            <div className="promo__visual">
              <img
                src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=600&h=400&fit=crop"
                alt="Promo Pièces Auto"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="why-us section-padding" id="why-us-section">
        <div className="container">
          <div className="section-header">
            <span className="section-header__tag badge badge-coral">
              Pourquoi Nous
            </span>
            <h2 className="section-header__title">
              La Différence <span className="text-gradient">PAFECKK Automobiles</span>
            </h2>
          </div>

          <div className="why-us__grid">
            {[
              {
                icon: <Wrench size={26} />,
                title: "Qualité Garantie",
                desc: "Tous nos produits sont sélectionnés avec soin et garantis pour votre entière satisfaction.",
              },
              {
                icon: <Truck size={26} />,
                title: "Livraison Rapide",
                desc: "Livraison rapide et fiable sur tout le territoire. Service de qualité pour tous nos clients.",
              },
              {
                icon: <DollarSign size={26} />,
                title: "Prix Compétitifs",
                desc: "Tarifs compétitifs et transparents. La qualité professionnelle à un prix juste.",
              },
              {
                icon: <ShieldCheck size={26} />,
                title: "Support Client",
                desc: "Une équipe professionnelle dévouée à votre écoute pour un service personnalisé.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="why-us__card"
              >
                <div className="why-us__icon">{item.icon}</div>
                <h3 className="why-us__card-title">{item.title}</h3>
                <p className="why-us__card-desc">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="newsletter section-padding" id="newsletter-section" style={{ background: '#FFFFFF', borderTop: '1px solid var(--color-border)' }}>
        <div className="container">
          <div className="newsletter__box">
            <h2 className="newsletter__title">Restez Connecté</h2>
            <p className="newsletter__text">
              Rejoignez notre communauté pour suivre nos actualités et bénéficier de nos offres exclusives.
            </p>
            <form
              className="newsletter__form"
              onSubmit={(e) => e.preventDefault()}
            >
              <input
                type="email"
                className="newsletter__input input-field"
                placeholder="Votre adresse email..."
                id="newsletter-email"
              />
              <button
                type="submit"
                className="btn btn-primary"
                id="newsletter-submit"
              >
                S'inscrire
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Home;
