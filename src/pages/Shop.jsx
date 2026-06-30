import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Store, Loader2, Funnel, Check, RotateCcw, Car, ShoppingBag, Monitor, Search } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { categories } from '../data/products';
import { useProducts } from '../context/ProductContext';
import "./Shop.css";

const Shop = ({ mode = 'boutique' }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState(searchParams.get('cat') || 'all');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [sortBy, setSortBy] = useState('default');
  const [priceRange, setPriceRange] = useState([0, 500000]);
  const [selectedSubCats, setSelectedSubCats] = useState([]);
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [selectedVehicleBrand, setSelectedVehicleBrand] = useState("");
  
  const { products, loading } = useProducts();
  const prevModeRef = useRef(mode);

  const isAutoMode = mode === 'auto';
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 9;

  useEffect(() => {
    const cat = searchParams.get('cat');
    const search = searchParams.get('search');
    if (cat) setActiveCategory(cat);
    if (search) setSearchQuery(search);
  }, [searchParams]);

  // Reset filters and page when switching between modes (Auto vs Boutique)
  useEffect(() => {
    if (prevModeRef.current !== mode) {
      setActiveCategory('all');
      setSearchQuery('');
      setPriceRange([0, 500000]);
      setSortBy('default');
      setSelectedSubCats([]);
      setSelectedConditions([]);
      setSelectedVehicleBrand("");
      setSearchParams({});
      setCurrentPage(1);
      prevModeRef.current = mode;
    }
  }, [mode, setSearchParams]);

  const filteredProducts = useMemo(() => {
    let filtered = [...products];

    // Category filter based on mode
    if (isAutoMode) {
      filtered = filtered.filter(p => p.category === 'auto');
    } else {
      if (activeCategory === 'all') {
        filtered = filtered.filter(p => p.category === 'lifestyle' || p.category === 'tech');
      } else {
        filtered = filtered.filter(p => p.category === activeCategory);
      }
    }

    // Sub-category filter
    if (selectedSubCats.length > 0) {
      filtered = filtered.filter(p => selectedSubCats.includes(p.subCategory));
    }

    // Condition filter (Auto only)
    if (isAutoMode && selectedConditions.length > 0) {
      filtered = filtered.filter(p => selectedConditions.includes(p.condition));
    }

    // Vehicle Brand filter (Auto only)
    if (isAutoMode && selectedVehicleBrand) {
      filtered = filtered.filter(p => p.vehicleBrand === selectedVehicleBrand);
    }

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }

    // Price filter
    filtered = filtered.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1]);

    // Sort
    switch (sortBy) {
      case 'price-asc':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        filtered.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }

    return filtered;
  }, [products, activeCategory, searchQuery, sortBy, priceRange, isAutoMode, selectedSubCats, selectedConditions, selectedVehicleBrand]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, searchQuery, sortBy, priceRange, selectedSubCats, selectedConditions, selectedVehicleBrand]);

  // Pagination Logic
  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct);
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);

  const paginate = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };


  const handleCategoryChange = (catId) => {
    setActiveCategory(catId);
    if (catId === 'all') {
      searchParams.delete('cat');
    } else {
      searchParams.set('cat', catId);
    }
    setSearchParams(searchParams);
  };

  const toggleSubCat = (subCat) => {
    setSelectedSubCats(prev => 
      prev.includes(subCat) ? prev.filter(c => c !== subCat) : [...prev, subCat]
    );
  };

  const toggleCondition = (cond) => {
    setSelectedConditions(prev => 
      prev.includes(cond) ? prev.filter(c => c !== cond) : [...prev, cond]
    );
  };

  const resetFilters = useCallback(() => {
    setActiveCategory('all');
    setSearchQuery('');
    setPriceRange([0, 500000]);
    setSortBy('default');
    setSelectedSubCats([]);
    setSelectedConditions([]);
    setSelectedVehicleBrand("");
    setSearchParams({});
  }, [setSearchParams]);

  return (
    <main className="shop" id="shop-page">
      {/* Header */}
      <section className="shop__header">
        <div className="container">
          <h1 className="shop__title animate-fadeInUp">
            {isAutoMode ? (
              <>Nos <span className="text-gradient">Pièces Auto</span></>
            ) : (
              <>Notre <span className="text-gradient">Boutique</span></>
            )}
          </h1>
          <p className="shop__subtitle animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
            {isAutoMode 
              ? "Toutes nos pièces détachées et accessoires au meilleur prix" 
              : "Découvrez notre sélection de vêtements et produits tech"}
          </p>
        </div>
      </section>

      <div className="shop__content container">
        {/* Filters Sidebar */}
        <aside className="shop__sidebar glass" id="shop-filters">
          <div className="shop__sidebar-header">
            <h2 className="flex items-center gap-2"><Funnel size={20} className="text-[var(--color-coral)]" /> Filtres</h2>
          </div>

          <div className="shop__sidebar-content">
            {/* Search */}
            <div className="shop__filter-group">
              <h3 className="shop__filter-title">Rechercher</h3>
              <input
                type="text"
                className="input-field"
                placeholder="Nom du produit..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                id="shop-search-input"
              />
            </div>

            {/* Mode Specific Filters */}
            {isAutoMode ? (
              <>
                {/* Auto Sub-Categories */}
                <div className="shop__filter-group">
                  <h3 className="shop__filter-title">Catégories de Pièces</h3>
                  <div className="shop__checkbox-list">
                    {[
                      { id: 'moteur', name: 'Moteur' },
                      { id: 'freinage', name: 'Freinage' },
                      { id: 'suspension', name: 'Suspension' },
                      { id: 'eclairage', name: 'Éclairage' },
                      { id: 'carrosserie', name: 'Carrosserie' },
                      { id: 'electricite', name: 'Électricité' }
                    ].map(cat => (
                      <label key={cat.id} className="shop__checkbox">
                        <input 
                          type="checkbox" 
                          checked={selectedSubCats.includes(cat.id)}
                          onChange={() => toggleSubCat(cat.id)}
                        />
                        <span>{cat.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Condition */}
                <div className="shop__filter-group">
                  <h3 className="shop__filter-title">État</h3>
                  <div className="shop__checkbox-list">
                    {[
                      { id: 'neuf', name: 'Neuf' },
                      { id: 'reconditionne', name: 'Reconditionné' },
                      { id: 'occasion', name: 'Occasion' }
                    ].map(cond => (
                      <label key={cond.id} className="shop__checkbox">
                        <input 
                          type="checkbox" 
                          checked={selectedConditions.includes(cond.id)}
                          onChange={() => toggleCondition(cond.id)}
                        />
                        <span>{cond.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Vehicle Brand */}
                <div className="shop__filter-group">
                  <h3 className="shop__filter-title">Marque Véhicule</h3>
                  <select 
                    className="input-field shop__select"
                    value={selectedVehicleBrand}
                    onChange={(e) => setSelectedVehicleBrand(e.target.value)}
                  >
                    <option value="">Toutes les marques</option>
                    <option value="toyota">Toyota</option>
                    <option value="honda">Honda</option>
                    <option value="nissan">Nissan</option>
                    <option value="peugeot">Peugeot</option>
                    <option value="renault">Renault</option>
                    <option value="mercedes">Mercedes-Benz</option>
                    <option value="bmw">BMW</option>
                    <option value="volkswagen">Volkswagen</option>
                    <option value="ford">Ford</option>
                    <option value="hyundai">Hyundai</option>
                  </select>
                </div>
              </>
            ) : (
              <>
                {/* Main Boutique Categories (Lifestyle/Tech) */}
                <div className="shop__filter-group">
                  <h3 className="shop__filter-title">Univers</h3>
                  <div className="shop__univers-toggle">
                    <button 
                      className={`btn btn-sm ${activeCategory === 'all' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handleCategoryChange('all')}
                    >Tous</button>
                    <button 
                      className={`btn btn-sm ${activeCategory === 'lifestyle' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handleCategoryChange('lifestyle')}
                    ><ShoppingBag size={14} className="mr-1" /> Mode</button>
                    <button 
                      className={`btn btn-sm ${activeCategory === 'tech' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handleCategoryChange('tech')}
                    ><Monitor size={14} className="mr-1" /> Tech</button>
                  </div>
                </div>

                {/* Boutique Sub-Categories based on Active Main Category */}
                {(activeCategory === 'all' || activeCategory === 'lifestyle') && (
                  <div className="shop__filter-group">
                    <h3 className="shop__filter-title">Catégories Mode</h3>
                    <div className="shop__checkbox-list">
                      {[
                        { id: 'vetements', name: 'Vêtements' },
                        { id: 'accessoires', name: 'Accessoires' },
                        { id: 'chaussures', name: 'Chaussures' }
                      ].map(cat => (
                        <label key={cat.id} className="shop__checkbox">
                          <input 
                            type="checkbox" 
                            checked={selectedSubCats.includes(cat.id)}
                            onChange={() => toggleSubCat(cat.id)}
                          />
                          <span>{cat.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {(activeCategory === 'all' || activeCategory === 'tech') && (
                  <div className="shop__filter-group">
                    <h3 className="shop__filter-title">Catégories Tech</h3>
                    <div className="shop__checkbox-list">
                      {[
                        { id: 'ordinateurs', name: 'Ordinateurs' },
                        { id: 'peripheriques', name: 'Périphériques' },
                        { id: 'gadgets', name: 'Gadgets' }
                      ].map(cat => (
                        <label key={cat.id} className="shop__checkbox">
                          <input 
                            type="checkbox" 
                            checked={selectedSubCats.includes(cat.id)}
                            onChange={() => toggleSubCat(cat.id)}
                          />
                          <span>{cat.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Common Sort */}
            <div className="shop__filter-group">
              <h3 className="shop__filter-title">Trier par</h3>
              <select
                className="input-field shop__select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                id="sort-select"
              >
                <option value="default">Par défaut</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="name">Nom (A-Z)</option>
                <option value="rating">Meilleures notes</option>
              </select>
            </div>

            {/* Price Range */}
            <div className="shop__filter-group">
              <h3 className="shop__filter-title">Prix Max: {new Intl.NumberFormat('fr-FR').format(priceRange[1])} FCFA</h3>
              <div className="shop__price-range">
                <input
                  type="range"
                  min="0"
                  max="500000"
                  step="5000"
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
                  className="shop__range-slider"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="shop__filter-actions">
              <button className="btn btn-primary btn-sm w-full flex items-center justify-center gap-2">
                <Check size={16} /> Appliquer
              </button>
              <button 
                className="btn btn-outline btn-sm w-full flex items-center justify-center gap-2"
                onClick={resetFilters}
              >
                <RotateCcw size={16} /> Réinitialiser
              </button>
            </div>
          </div>
        </aside>

        {/* Products Grid */}
        <div className="shop__main">
          {/* Results count */}
          <div className="shop__results-bar">
            <p className="shop__results-count">
              <strong>{filteredProducts.length}</strong> produit{filteredProducts.length !== 1 ? 's' : ''} trouvé{filteredProducts.length !== 1 ? 's' : ''}
              {activeCategory !== 'all' && (
                <span className="shop__results-cat">
                  {' '}dans <strong>{categories.find(c => c.id === activeCategory)?.name}</strong>
                </span>
              )}
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="animate-spin text-[var(--color-primary)]" size={48} />
            </div>
          ) : currentProducts.length > 0 ? (
            <>
              <div className="shop__grid">
                {currentProducts.map((product, i) => (
                  <ProductCard key={product.id} product={product} index={i} />
                ))}
              </div>

              {/* Pagination UI */}
              {totalPages > 1 && (
                <div className="shop__pagination animate-fadeIn">
                  <button 
                    className="pagination-btn pagination-nav" 
                    onClick={() => paginate(1)}
                    disabled={currentPage === 1}
                    title="Première page"
                  >
                    «
                  </button>
                  <button 
                    className="pagination-btn pagination-nav" 
                    onClick={() => paginate(currentPage - 1)}
                    disabled={currentPage === 1}
                    title="Précédent"
                  >
                    ‹
                  </button>
                  
                  <div className="pagination-numbers">
                    {[...Array(totalPages)].map((_, i) => {
                      const page = i + 1;
                      // Logic to show limited numbers
                      if (
                        page === 1 || 
                        page === totalPages || 
                        (page >= currentPage - 1 && page <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={page}
                            className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                            onClick={() => paginate(page)}
                          >
                            {page}
                          </button>
                        );
                      } else if (
                        page === currentPage - 2 || 
                        page === currentPage + 2
                      ) {
                        return <span key={page} className="pagination-ellipsis">...</span>;
                      }
                      return null;
                    })}
                  </div>

                  <button 
                    className="pagination-btn pagination-nav" 
                    onClick={() => paginate(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    title="Suivant"
                  >
                    ›
                  </button>
                  <button 
                    className="pagination-btn pagination-nav" 
                    onClick={() => paginate(totalPages)}
                    disabled={currentPage === totalPages}
                    title="Dernière page"
                  >
                    »
                  </button>
                </div>
              )}
            </>
          ) : (

            <div className="shop__empty">
              <div className="shop__empty-icon">🔍</div>
              <h3>Aucun produit trouvé</h3>
              <p>Essayez de modifier vos filtres ou votre recherche</p>
              <button
                className="btn btn-secondary"
                onClick={resetFilters}
              >
                Réinitialiser les filtres
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default Shop;
