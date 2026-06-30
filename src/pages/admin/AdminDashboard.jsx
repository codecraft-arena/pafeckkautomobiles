import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Package, ShoppingCart, DollarSign, 
  AlertTriangle, Car, Shirt, Laptop, Download, LogOut, 
  Users, Search, Bell, Filter, FileText, ChevronRight, TrendingUp,
  Shield, Activity, Clock, UserCheck, Plus, Mail
} from 'lucide-react';

import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { categories, formatPrice } from '../../data/products';
import { useProducts } from '../../context/ProductContext';
import ImageUploader from '../../components/ImageUploader';
import AdminAuth from '../auth/AdminAuth';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [revenueData, setRevenueData] = useState([]);
  const [timeframe, setTimeframe] = useState('weekly');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [securityStats, setSecurityStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState('toutes');

  // Product Context and Add Modal state
  const { products, loadProducts } = useProducts();
  const [showAddModal, setShowAddModal] = useState(false);
  const [addStep, setAddStep] = useState(1); // 1: single vs multiple, 2: type, 3: forms
  const [isMultiple, setIsMultiple] = useState(false);
  const [productType, setProductType] = useState('auto'); // 'auto' or 'boutique'

  const initialProductData = {
    name: '',
    category: 'auto',
    price: '',
    old_price: '',
    description: '',
    image_url: '',
    stock: 10,
    badge: '',
    featured: false,
    brand: '',
    model: '',
    sub_category: '',
    item_condition: 'neuf'
  };

  const [singleProduct, setSingleProduct] = useState(initialProductData);
  const [multipleProducts, setMultipleProducts] = useState([
    { ...initialProductData, id: 1 }
  ]);

  const [adminToken, setAdminToken] = useState(localStorage.getItem('adminToken'));

  useEffect(() => {
    if (!adminToken) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const headers = { Authorization: `Bearer ${adminToken}` };
        
        // Fetch Stats
        const statsRes = await fetch(`${apiUrl}/admin/dashboard`, { headers });
        if (statsRes.ok) setStats(await statsRes.json());

        // Fetch Revenue Chart Data
        const chartRes = await fetch(`${apiUrl}/admin/revenue-chart`, { headers });
        if (chartRes.ok) setRevenueData(await chartRes.json());

        // Fetch Security Stats
        const securityRes = await fetch(`${apiUrl}/admin/security-stats`, { headers });
        if (securityRes.ok) setSecurityStats(await securityRes.json());

        // Fetch Activities
        const activitiesRes = await fetch(`${apiUrl}/admin/activities`, { headers });
        if (activitiesRes.ok) setActivities(await activitiesRes.json());

        // Fetch Contact Messages
        const contactRes = await fetch(`${apiUrl}/contact/messages`, { headers });
        if (contactRes.ok) setContactMessages(await contactRes.json());

        // Fetch Orders
        const ordersRes = await fetch(`${apiUrl}/admin/orders`, { headers });
        if (ordersRes.ok) setOrders(await ordersRes.json());
      } catch (err) {


        console.error("Erreur:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [adminToken, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('admin');
    setAdminToken(null);
    setStats(null);
    setLoading(true);
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce produit ?")) {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const res = await fetch(`${apiUrl}/admin/products/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        if (res.ok) {
          alert("Produit supprimé avec succès !");
          loadProducts(); // refresh global products context
          // also refresh stats to keep KPI cards aligned
          const statsRes = await fetch(`${apiUrl}/admin/dashboard`, {
            headers: { Authorization: `Bearer ${adminToken}` }
          });
          if (statsRes.ok) setStats(await statsRes.json());
        } else {
          const err = await res.json();
          alert(err.error || "Une erreur est survenue.");
        }
      } catch (err) {
        console.error(err);
        alert("Erreur de connexion au serveur.");
      }
    }
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    try {
      const headers = { 
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      };

      if (isMultiple) {
        // Submit multiple products sequentially
        for (const prod of multipleProducts) {
          const payload = {
            name: prod.name,
            category: prod.category,
            price: parseFloat(prod.price),
            old_price: prod.old_price ? parseFloat(prod.old_price) : null,
            description: prod.description,
            image_url: prod.image_url,
            images_json: JSON.stringify([prod.image_url]),
            stock: parseInt(prod.stock),
            badge: prod.badge || null,
            featured: prod.featured,
            brand: prod.category === 'auto' ? prod.brand : null,
            model: prod.category === 'auto' ? prod.model : null,
            sub_category: prod.sub_category,
            item_condition: prod.category === 'auto' ? prod.item_condition : 'neuf'
          };

          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
          const res = await fetch(`${apiUrl}/admin/products`, {
            method: "POST",
            headers,
            body: JSON.stringify(payload)
          });

          if (!res.ok) {
            const err = await res.json();
            throw new Error(`Erreur pour "${prod.name}": ${err.error || 'Erreur inconnue'}`);
          }
        }
        alert("Tous les produits ont été ajoutés avec succès !");
      } else {
        // Submit single product (create or update)
        const isEdit = !!singleProduct.id;
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const url = isEdit 
          ? `${apiUrl}/admin/products/${singleProduct.id}` 
          : `${apiUrl}/admin/products`;
        const method = isEdit ? "PUT" : "POST";

        const payload = {
          id: singleProduct.id,
          name: singleProduct.name,
          category: singleProduct.category,
          price: parseFloat(singleProduct.price),
          old_price: singleProduct.old_price ? parseFloat(singleProduct.old_price) : null,
          description: singleProduct.description,
          image_url: singleProduct.image_url,
          images_json: JSON.stringify([singleProduct.image_url]),
          stock: parseInt(singleProduct.stock),
          badge: singleProduct.badge || null,
          featured: singleProduct.featured,
          brand: singleProduct.category === 'auto' ? singleProduct.brand : null,
          model: singleProduct.category === 'auto' ? singleProduct.model : null,
          sub_category: singleProduct.sub_category,
          item_condition: singleProduct.category === 'auto' ? singleProduct.item_condition : 'neuf'
        };

        const res = await fetch(url, {
          method,
          headers,
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Une erreur est survenue lors de l'enregistrement.");
        }

        alert(isEdit ? "Produit mis à jour avec succès !" : "Produit créé avec succès !");
      }

      setShowAddModal(false);
      loadProducts(); // refresh products global context
      // refresh admin stats
      const statsRes = await fetch(`${apiUrl}/admin/dashboard`, { headers });
      if (statsRes.ok) setStats(await statsRes.json());
      // refresh activity logs
      const actRes = await fetch(`${apiUrl}/admin/activities`, { headers });
      if (actRes.ok) setActivities(await actRes.json());

    } catch (err) {
      console.error(err);
      alert(err.message || "Erreur de connexion au serveur.");
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const headers = { 
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      };
      const res = await fetch(`${apiUrl}/admin/orders/${orderId}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        alert("Statut de la commande mis à jour avec succès !");
        
        // Refresh orders list
        const ordersRes = await fetch(`${apiUrl}/admin/orders`, { headers });
        if (ordersRes.ok) setOrders(await ordersRes.json());
        
        // Refresh stats
        const statsRes = await fetch(`${apiUrl}/admin/dashboard`, { headers });
        if (statsRes.ok) setStats(await statsRes.json());
        
        // Refresh activity logs
        const actRes = await fetch(`${apiUrl}/admin/activities`, { headers });
        if (actRes.ok) setActivities(await actRes.json());
      } else {
        const err = await res.json();
        alert(`Erreur : ${err.error || 'Impossible de modifier le statut'}`);
      }
    } catch (err) {
      console.error(err);
      alert("Erreur lors de la mise à jour du statut.");
    }
  };

  // Export functions
  const exportToCSV = (type = 'products') => {
    let headers = [];
    let data = [];
    let filename = `pafeckkautomobiles_${type}_${new Date().toISOString().split('T')[0]}.csv`;

    if (type === 'products' && stats?.top_products) {
      headers = ['ID', 'Nom', 'Categorie', 'Prix', 'Stock', 'Vendus'];
      data = stats.top_products.map(p => [p.id, p.name, p.category, p.price, p.stock, p.total_sold]);
    } else if (type === 'users' && stats?.top_buyers) {
      headers = ['ID', 'Nom', 'Email', 'Total Depense', 'Commandes'];
      data = stats.top_buyers.map(u => [u.id, u.name, u.email, u.total_spent, u.orders_count]);
    }

    const csvContent = [headers.join(','), ...data.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToJSON = () => {
    const dataStr = JSON.stringify(stats, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'pafeckkautomobiles_stats_full.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.setTextColor(255, 140, 0); // PAFECKK Automobiles Orange
    doc.text('PAFECKK AUTOMOBILES ADMIN REPORT', 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
    doc.text(`Timeframe: ${timeframe.toUpperCase()}`, 14, 35);

    // Summary Stats Table
    doc.setTextColor(0);
    doc.setFontSize(14);
    doc.text('Global Performance Metrics', 14, 50);
    
    const summaryData = [
      ['Total Revenue', formatPrice(stats?.total_revenue || 0)],
      ['Total Orders', stats?.total_orders.toLocaleString()],
      ['Active Users', stats?.users_total.toLocaleString()],
      ['Inventory Count', stats?.total_stock.toLocaleString()],
      ['Product Range', (stats?.top_products?.length || 0).toString()],
    ];

    doc.autoTable({
      startY: 55,
      head: [['Metric', 'Value']],
      body: summaryData,
      theme: 'grid',
      headStyles: { fillStyle: [255, 140, 0] }
    });

    // Top Products Table
    doc.text('Best Selling Inventory', 14, doc.lastAutoTable.finalY + 15);
    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 20,
      head: [['Product', 'Category', 'Price', 'Stock', 'Sold']],
      body: stats?.top_products.map(p => [p.name, p.category, formatPrice(p.price), p.stock, p.total_sold]),
    });

    doc.save(`pafeckkautomobiles_report_${timeframe}.pdf`);
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingCart size={20} /> },
    { id: 'products', label: 'Products', icon: <Package size={20} /> },
    { id: 'customers', label: 'Customers', icon: <Users size={20} /> },
    { id: 'reports', label: 'Reports', icon: <FileText size={20} /> },
    { id: 'messages', label: 'Messages', icon: <Mail size={20} /> },
    { id: 'security', label: 'Sécurité', icon: <Shield size={20} /> },
  ];



  const filteredProducts = products?.filter(p => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q) ||
      p.model?.toLowerCase().includes(q) ||
      String(p.id).includes(q)
    );
  }) || [];

  const filteredOrders = orders?.filter(order => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchSearch = 
        order.customer_name?.toLowerCase().includes(q) ||
        order.customer_email?.toLowerCase().includes(q) ||
        order.customer_phone?.toLowerCase().includes(q) ||
        String(order.id).includes(q) ||
        String(order.total_amount).includes(q) ||
        order.status?.toLowerCase().includes(q);
      if (!matchSearch) return false;
    }
    
    if (orderFilter === 'toutes') return true;
    if (orderFilter === 'en_cours') {
      return order.status === 'en_attente' || order.status === 'validee';
    }
    if (orderFilter === 'livrees') {
      return order.status === 'livree';
    }
    return true;
  }) || [];

  const filteredActivities = activities?.filter(act => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      act.action_type?.toLowerCase().includes(q) ||
      act.description?.toLowerCase().includes(q) ||
      act.username?.toLowerCase().includes(q) ||
      act.ip_address?.toLowerCase().includes(q) ||
      String(act.id).includes(q)
    );
  }) || [];

  const filteredMessages = contactMessages?.filter(msg => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      msg.name?.toLowerCase().includes(q) ||
      msg.email?.toLowerCase().includes(q) ||
      msg.message?.toLowerCase().includes(q) ||
      msg.subject?.toLowerCase().includes(q)
    );
  }) || [];

  const filteredCustomers = stats?.top_buyers?.filter(cust => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      cust.name?.toLowerCase().includes(q) ||
      cust.email?.toLowerCase().includes(q) ||
      String(cust.id).includes(q)
    );
  }) || [];

  const filteredDashboardProducts = stats?.top_products?.filter(p => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q);
  }) || [];

  if (!adminToken) {
    return <AdminAuth onLoginSuccess={(token) => setAdminToken(token)} />;
  }

  if (loading) return <div className="admin-loading">Chargement...</div>;

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar__logo">
          <img src="/images/logo-tctl-transparent.png" alt="PAFECKK Automobiles Logo" style={{ height: '32px', width: '32px', objectFit: 'contain' }} />
          <span className="logo-text">PAFECKK Automobiles</span>
        </div>
        
        <nav className="admin-sidebar__nav">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`admin-sidebar__link ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="icon">{tab.icon}</span>
              <span className="label">{tab.label}</span>
            </button>
          ))}
          <button
            className="admin-sidebar__link"
            onClick={() => {
              setAddStep(1);
              setSingleProduct(initialProductData);
              setMultipleProducts([{ ...initialProductData, id: Date.now() }]);
              setShowAddModal(true);
            }}
            style={{
              marginTop: '10px',
              border: '2px dashed var(--admin-orange)',
              color: 'var(--admin-orange)',
              justifyContent: 'center',
              fontWeight: '600'
            }}
          >
            <span className="icon"><Plus size={20} /></span>
            <span className="label">Ajouter un produit</span>
          </button>
        </nav>

        <div className="admin-sidebar__footer">
          <button className="admin-sidebar__link" onClick={handleLogout}>
            <span className="icon"><LogOut size={20} /></span>
            <span className="label">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        {/* Header */}
        <header className="admin-header">
          <div className="admin-header__search">
            <Search size={18} className="search-icon" />
            <input 
              type="text" 
              placeholder="Search stock, order, etc" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <span style={{
                fontSize: '12px',
                color: 'var(--admin-text-muted)',
                marginLeft: 'auto',
                whiteSpace: 'nowrap'
              }}>
                {activeTab === 'products' && `${filteredProducts.length} résultats`}
                {activeTab === 'orders' && `${filteredOrders.length} résultats`}
                {activeTab === 'customers' && `${filteredCustomers.length} résultats`}
                {activeTab === 'messages' && `${filteredMessages.length} résultats`}
                {activeTab === 'security' && `${filteredActivities.length} résultats`}
              </span>
            )}
          </div>
          
          <div className="admin-header__actions">
            <button className="icon-btn relative" title="Notifications">
              <Bell size={20} />
              {((orders?.filter(o => o.status === 'en_attente')?.length || 0) + (contactMessages?.filter(m => m.status === 'en_attente')?.length || 0)) > 0 && (
                <span className="notification-badge">
                  {(orders?.filter(o => o.status === 'en_attente')?.length || 0) + (contactMessages?.filter(m => m.status === 'en_attente')?.length || 0)}
                </span>
              )}
            </button>
            <div className="admin-header__user">
              <img src="https://ui-avatars.com/api/?name=Marcus+George&background=FF8C00&color=fff" alt="User" />
              <div className="user-info">
                <span className="name">Marcus George</span>
                <span className="role">Admin</span>
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard View */}
        {activeTab === 'dashboard' && (
          <div className="dashboard-content animate-fadeIn">
            {/* ... Dashboard content already implemented ... */}
            <h1 className="page-title">Tableau de Bord</h1>
            {/* KPI Cards */}
            <div className="kpi-grid">
               {/* Sales KPI */}
               <div className="kpi-card orange">
                <div className="kpi-card__header">
                  <span className="label">Chiffre d'Affaires</span>
                  <div className="icon-wrap"><DollarSign size={20} /></div>
                </div>
                <div className="kpi-card__value">{formatPrice(stats?.total_revenue || 0)}</div>
                <div className="kpi-card__trend positive">
                  <TrendingUp size={14} /> +3.34% <span className="period">vs sem. dern.</span>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card__header">
                  <span className="label">Commandes</span>
                  <div className="icon-wrap"><ShoppingCart size={20} /></div>
                </div>
                <div className="kpi-card__value">{stats?.total_orders.toLocaleString()}</div>
                <div className="kpi-card__trend negative">
                   -2.89% <span className="period">vs sem. dern.</span>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card__header">
                  <span className="label">Utilisateurs</span>
                  <div className="icon-wrap"><Users size={20} /></div>
                </div>
                <div className="kpi-card__value">{stats?.users_total.toLocaleString()}</div>
                <div className="kpi-card__trend positive">
                   +8.02% <span className="period">vs sem. dern.</span>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card__header">
                  <span className="label">Produits Totaux</span>
                  <div className="icon-wrap"><Package size={20} /></div>
                </div>
                <div className="kpi-card__value">{(stats?.top_products?.length || 0).toLocaleString()}</div>
                <div className="kpi-card__trend neutral">
                  Auto & Boutique <span className="period">articles</span>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card__header">
                  <span className="label">Stock Total</span>
                  <div className="icon-wrap"><AlertTriangle size={20} /></div>
                </div>
                <div className="kpi-card__value">{stats?.total_stock.toLocaleString()}</div>
                <div className="kpi-card__trend positive">
                   Unités <span className="period">dispo</span>
                </div>
              </div>
            </div>

            <div className="charts-grid">
              {/* Revenue Analytics */}
              <div className="chart-container span-2">
                <div className="chart-header">
                  <div>
                    <h2 className="chart-title">Analyse des Revenus</h2>
                    <p className="chart-subtitle">Suivi du chiffre d'affaires</p>
                  </div>
                  <div className="chart-actions">
                    <select 
                      className="timeframe-select"
                      value={timeframe}
                      onChange={(e) => setTimeframe(e.target.value)}
                    >
                      <option value="weekly">Hebdomadaire</option>
                      <option value="monthly">Mensuel</option>
                      <option value="bimonthly">Bimestriel</option>
                      <option value="quarterly">Trimestriel</option>
                      <option value="semiannual">Semestriel</option>
                      <option value="annual">Annuel</option>
                    </select>
                  </div>
                </div>
                <div className="chart-body">
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={revenueData}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--admin-orange)" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="var(--admin-orange)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#888'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#888'}} />
                      <Tooltip 
                        contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}}
                        formatter={(val) => [formatPrice(val), 'Revenue']}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="var(--admin-orange)" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Category Distribution */}
              <div className="chart-container">
                <div className="chart-header">
                  <h2 className="chart-title">Ventes par Catégorie</h2>
                </div>
                <div className="chart-body">
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={stats?.category_sales}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="revenue"
                        nameKey="category"
                      >
                        {stats?.category_sales?.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#FF8C00', '#457B9D', '#A8DADC', '#E63946'][index % 4]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatPrice(val)} />
                      <Legend verticalAlign="bottom" align="center" iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="charts-grid mt-4">
               <div className="chart-container span-2">
                <div className="chart-header">
                  <h2 className="chart-title">Top Produits (Volume)</h2>
                </div>
                <div className="chart-body">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={stats?.top_products?.slice(0, 5) || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10}} />
                      <YAxis axisLine={false} tickLine={false} />
                      <Tooltip cursor={{fill: 'rgba(0,0,0,0.02)'}} />
                      <Bar dataKey="total_sold" fill="var(--admin-orange)" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="chart-container">
                <div className="chart-header">
                  <h2 className="chart-title">Exporter Rapports</h2>
                </div>
                <div className="export-options">
                  <button className="export-btn pdf" onClick={exportToPDF}>
                    <FileText size={20} /> <span>Document PDF</span>
                  </button>
                  <button className="export-btn csv" onClick={() => exportToCSV('products')}>
                    <Download size={20} /> <span>Tableau CSV</span>
                  </button>
                  <button className="export-btn json" onClick={exportToJSON}>
                    <div className="icon-code">JSON</div> <span>Données Brutes</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="tables-grid">
               <div className="table-container span-2">
                <div className="table-header">
                  <h2 className="table-title">Produits les plus vendus</h2>
                  <div className="flex gap-2">
                    <button className="btn btn-sm btn-ghost" onClick={() => exportToCSV('products')}><Download size={14}/> CSV</button>
                    <button className="btn btn-sm btn-ghost" onClick={exportToPDF}><FileText size={14}/> PDF</button>
                  </div>
                </div>
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Catégorie</th>
                      <th>Prix</th>
                      <th>Stock</th>
                      <th>Vendus</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDashboardProducts.map(p => (
                      <tr key={p.id}>
                        <td>
                          <div className="product-cell">
                            <div className="product-info-wrap">
                              <span className="name">{p.name}</span>
                              <span className="id">#{p.id}</span>
                            </div>
                          </div>
                        </td>
                        <td><span className={`category-tag cat-${p.category}`}>{p.category}</span></td>
                        <td>{formatPrice(p.price)}</td>
                        <td>
                          <div className="stock-cell">
                            <div className="stock-bar">
                              <div 
                                className={`fill ${p.stock < 10 ? 'critical' : p.stock < 30 ? 'warning' : 'good'}`} 
                                style={{width: `${Math.min(p.stock, 100)}%`}}
                              ></div>
                            </div>
                            <span className={`value ${p.stock < 10 ? 'text-red-500 font-bold' : ''}`}>{p.stock}</span>
                          </div>
                        </td>
                        <td><strong>{p.total_sold || 0}</strong></td>
                        <td>
                          <button className="action-btn-sm">
                            <ChevronRight size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="table-container">
                <div className="table-header">
                  <h2 className="table-title">Top Clients</h2>
                </div>
                <div className="top-users-list">
                  {filteredCustomers?.map(user => (
                    <div className="user-card" key={user.id}>
                      <div className="user-avatar">
                        {user.name.charAt(0)}
                      </div>
                      <div className="user-details">
                        <span className="name">{user.name}</span>
                        <span className="email">{user.email}</span>
                      </div>
                      <div className="user-spent">
                        <span className="amount">{formatPrice(user.total_spent)}</span>
                        <span className="orders">{user.orders_count} commandes</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Orders View */}
        {activeTab === 'orders' && (
          <div className="dashboard-content animate-fadeIn">
            <div className="flex justify-between items-center mb-8">
              <h1 className="page-title mb-0">Gestion des Commandes</h1>
              <div className="flex gap-2">
                <button 
                  className={`timeframe-select ${orderFilter === 'toutes' ? 'active' : ''}`}
                  onClick={() => setOrderFilter('toutes')}
                  style={{
                    background: orderFilter === 'toutes' ? 'var(--admin-orange)' : 'white',
                    color: orderFilter === 'toutes' ? 'white' : 'var(--admin-text-main)',
                    border: orderFilter === 'toutes' ? 'none' : '1px solid var(--admin-border)'
                  }}
                >
                  Toutes
                </button>
                <button 
                  className={`timeframe-select ${orderFilter === 'en_cours' ? 'active' : ''}`}
                  onClick={() => setOrderFilter('en_cours')}
                  style={{
                    background: orderFilter === 'en_cours' ? 'var(--admin-orange)' : 'white',
                    color: orderFilter === 'en_cours' ? 'white' : 'var(--admin-text-main)',
                    border: orderFilter === 'en_cours' ? 'none' : '1px solid var(--admin-border)'
                  }}
                >
                  En cours
                </button>
                <button 
                  className={`timeframe-select ${orderFilter === 'livrees' ? 'active' : ''}`}
                  onClick={() => setOrderFilter('livrees')}
                  style={{
                    background: orderFilter === 'livrees' ? 'var(--admin-orange)' : 'white',
                    color: orderFilter === 'livrees' ? 'white' : 'var(--admin-text-main)',
                    border: orderFilter === 'livrees' ? 'none' : '1px solid var(--admin-border)'
                  }}
                >
                  Livrées
                </button>
              </div>
            </div>
            <div className="table-container">
               <table className="modern-table">
                  <thead>
                    <tr>
                      <th>ID Commande</th>
                      <th>Client</th>
                      <th>Date</th>
                      <th>Montant</th>
                      <th>Statut</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map(order => (
                      <tr key={order.id}>
                        <td><strong>#ORD-{order.id}</strong></td>
                        <td>
                          <div className="product-info-wrap">
                            <span className="name">{order.customer_name}</span>
                            <span className="id">{order.customer_email} {order.customer_phone ? `| ${order.customer_phone}` : ''}</span>
                          </div>
                        </td>
                        <td>{new Date(order.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
                        <td>{formatPrice(order.total_amount)}</td>
                        <td>
                          <span className={`status-badge ${order.status}`}>
                            {order.status === 'en_attente' ? 'En attente' : order.status === 'validee' ? 'Validée' : order.status === 'livree' ? 'Livrée' : 'Annulée'}
                          </span>
                        </td>
                        <td>
                          <div className="flex gap-2 align-center">
                            <select 
                              className="timeframe-select" 
                              style={{ padding: '4px 8px', fontSize: '12px' }}
                              value={order.status}
                              onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                            >
                              <option value="en_attente">En attente</option>
                              <option value="validee">Validée</option>
                              <option value="livree">Livrée</option>
                              <option value="annulee">Annulée</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: 'var(--admin-text-muted)' }}>
                          Aucune commande trouvée.
                        </td>
                      </tr>
                    )}
                  </tbody>
               </table>
            </div>
          </div>
        )}

        {/* Products View */}
        {activeTab === 'products' && (
          <div className="dashboard-content animate-fadeIn">
            <div className="flex justify-between items-center mb-8">
              <h1 className="page-title mb-0">Gestion du Catalogue</h1>
              <button 
                className="btn btn-primary"
                onClick={() => {
                  setAddStep(1);
                  setSingleProduct(initialProductData);
                  setMultipleProducts([{ ...initialProductData, id: Date.now() }]);
                  setShowAddModal(true);
                }}
              >
                + Ajouter un Produit
              </button>
            </div>
            <div className="table-container">
               <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Catégorie</th>
                      <th>Prix</th>
                      <th>Stock</th>
                      <th>Statut</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts?.map(p => (
                      <tr key={p.id}>
                        <td><strong>{p.name}</strong></td>
                        <td>
                          <span className={`category-tag cat-${p.category}`}>
                            {p.category === 'auto' ? 'Pièces Auto' : p.category === 'lifestyle' ? 'Lifestyle' : 'Tech'}
                          </span>
                        </td>
                        <td>{formatPrice(p.price)}</td>
                        <td>{p.stock}</td>
                        <td><span className="category-tag">Actif</span></td>
                        <td>
                          <div className="flex gap-2">
                             <button 
                               className="action-btn-sm"
                               onClick={() => {
                                 setSingleProduct({
                                   id: p.id,
                                   name: p.name,
                                   category: p.category,
                                   price: p.price,
                                   old_price: p.old_price || '',
                                   description: p.description || '',
                                   image_url: p.image || p.image_url || '',
                                   stock: p.stock,
                                   badge: p.badge || '',
                                   featured: p.featured || false,
                                   brand: p.brand || p.vehicleBrand || '',
                                   model: p.model || p.vehicleModel || '',
                                   sub_category: p.sub_category || p.subCategory || '',
                                   item_condition: p.condition || p.item_condition || 'neuf'
                                 });
                                 setIsMultiple(false);
                                 setProductType(p.category === 'auto' ? 'auto' : 'boutique');
                                 setAddStep(3);
                                 setShowAddModal(true);
                               }}
                             >
                               ✏️
                             </button>
                             <button className="action-btn-sm" onClick={() => handleDeleteProduct(p.id)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
               </table>
            </div>
          </div>
        )}

        {/* Customers View */}
        {activeTab === 'customers' && (
          <div className="dashboard-content animate-fadeIn">
            <h1 className="page-title">Base Clients</h1>
            <div className="table-container">
               <table className="modern-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Email</th>
                      <th>Commandes</th>
                      <th>Total Dépensé</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers?.map(u => (
                      <tr key={u.id}>
                        <td><strong>{u.name}</strong></td>
                        <td>{u.email}</td>
                        <td>{u.orders_count}</td>
                        <td>{formatPrice(u.total_spent)}</td>
                        <td><button className="btn btn-sm btn-outline">Historique</button></td>
                      </tr>
                    ))}
                  </tbody>
               </table>
            </div>
          </div>
        )}

        {/* Reports View */}
        {activeTab === 'reports' && (
          <div className="dashboard-content animate-fadeIn">
            <h1 className="page-title">Rapports & Analyses</h1>
            <div className="charts-grid">
               <div className="chart-container span-2">
                  <h2 className="chart-title mb-4">Évolution des Ventes</h2>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={revenueData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="var(--admin-orange)" />
                    </BarChart>
                  </ResponsiveContainer>
               </div>
               <div className="chart-container">
                  <h2 className="chart-title mb-4">Sources de Trafic</h2>
                  <div className="flex flex-column gap-4">
                     <div className="kpi-card">
                        <span className="label">Recherche Organique</span>
                        <div className="kpi-card__value">45%</div>
                     </div>
                     <div className="kpi-card">
                        <span className="label">Réseaux Sociaux</span>
                        <div className="kpi-card__value">30%</div>
                     </div>
                     <div className="kpi-card">
                        <span className="label">Direct</span>
                        <div className="kpi-card__value">25%</div>
                     </div>
                  </div>
               </div>
            </div>
          </div>
        )}

        {/* Security View */}
        {activeTab === 'security' && (
          <div className="dashboard-content animate-fadeIn">
            <h1 className="page-title">Sécurité & Audit</h1>
            
            <div className="kpi-grid mb-8">
              <div className="kpi-card orange">
                <div className="kpi-card__header">
                  <span className="label">Dernière Connexion</span>
                  <div className="icon-wrap"><Clock size={20} /></div>
                </div>
                <div className="kpi-card__value">
                  {securityStats?.last_global_login ? 
                    new Date(securityStats.last_global_login.last_login).toLocaleTimeString() : 
                    'Aucune'}
                </div>
                <div className="kpi-card__trend neutral">
                  {securityStats?.last_global_login ? 
                    `Par ${securityStats.last_global_login.username}` : 
                    'Vérifiez les logs'}
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card__header">
                  <span className="label">Administrateurs Actifs</span>
                  <div className="icon-wrap"><UserCheck size={20} /></div>
                </div>
                <div className="kpi-card__value">
                  {securityStats?.admins?.length || 0}
                </div>
                <div className="kpi-card__trend positive">
                  Accès restreint
                </div>
              </div>

              <div className="kpi-card span-2">
                <div className="kpi-card__header">
                  <span className="label">Dernière Action Système</span>
                  <div className="icon-wrap"><Activity size={20} /></div>
                </div>
                <div className="kpi-card__value text-lg">
                  {activities[0]?.description || 'Aucune activité récente'}
                </div>
                <div className="kpi-card__trend neutral">
                  {activities[0] ? new Date(activities[0].created_at).toLocaleString() : ''}
                </div>
              </div>
            </div>

            <div className="tables-grid">
              {/* Activity Logs */}
              <div className="table-container span-2">
                <div className="table-header">
                  <h2 className="table-title">Journal d'Activités</h2>
                </div>
                <div className="activity-timeline mt-4">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>Date & Heure</th>
                        <th>Admin</th>
                        <th>Action</th>
                        <th>Description</th>
                        <th>IP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredActivities.map((act) => (
                        <tr key={act.id}>
                          <td className="whitespace-nowrap">
                            {new Date(act.created_at).toLocaleString('fr-FR', {
                              day: '2-digit', month: '2-digit', year: 'numeric',
                              hour: '2-digit', minute: '2-digit'
                            })}
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="avatar-sm">{act.username.charAt(0).toUpperCase()}</div>
                              <span>{act.username}</span>
                            </div>
                          </td>
                          <td>
                            <span className={`status-badge ${act.action_type.toLowerCase()}`}>
                              {act.action_type}
                            </span>
                          </td>
                          <td className="max-w-xs truncate">{act.description}</td>
                          <td className="text-gray-500 text-xs font-mono">{act.ip_address || '---'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Admin list with last login */}
              <div className="table-container">
                <div className="table-header">
                  <h2 className="table-title">Sessions Admins</h2>
                </div>
                <div className="admin-sessions-list mt-4">
                  {securityStats?.admins?.map((adm) => (
                    <div className="session-item" key={adm.id}>
                      <div className="session-info">
                        <span className="admin-name">{adm.first_name} {adm.last_name}</span>
                        <span className="admin-username">@{adm.username}</span>
                      </div>
                      <div className="session-time">
                        <span className="label">Dernière connexion:</span>
                        <span className="value">
                          {adm.last_login ? 
                            new Date(adm.last_login).toLocaleString('fr-FR') : 
                            'Jamais'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Messages View */}
        {activeTab === 'messages' && (
          <div className="dashboard-content animate-fadeIn">
            <h1 className="page-title">Messages Clients</h1>
            
            <div className="table-container">
              <div className="table-header">
                <h2 className="table-title">Demandes de Contact</h2>
              </div>
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Expéditeur</th>
                    <th>Sujet</th>
                    <th>Message</th>
                    <th>Statut</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMessages.map((msg) => (
                    <tr key={msg.id}>
                      <td className="whitespace-nowrap">
                        {new Date(msg.created_at).toLocaleDateString()}
                      </td>
                      <td>
                        <div className="user-info">
                          <span className="name">{msg.name}</span>
                          <span className="email">{msg.email}</span>
                        </div>
                      </td>
                      <td><strong>{msg.subject}</strong></td>
                      <td>
                        <div className="message-preview truncate max-w-xs" title={msg.message}>
                          {msg.message}
                        </div>
                      </td>
                      <td>
                        <span className={`category-tag ${msg.status === 'traite' ? 'cat-tech' : 'cat-lifestyle'}`}>
                          {msg.status === 'traite' ? 'Traité' : 'En attente'}
                        </span>
                        {msg.admin_username && (
                          <div className="text-xs text-gray-400 mt-1">Par: {msg.admin_username}</div>
                        )}
                      </td>
                      <td>
                        {msg.status === 'en_attente' ? (
                          <button 
                            className="btn btn-sm btn-primary"
                            onClick={async () => {
                              try {
                                const adminToken = localStorage.getItem('adminToken');
                                const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                                const res = await fetch(`${apiUrl}/contact/messages/${msg.id}/handle`, {
                                  method: 'PUT',
                                  headers: { Authorization: `Bearer ${adminToken}` }
                                });
                                if (res.ok) {
                                  setContactMessages(prev => prev.map(m => 
                                    m.id === msg.id ? { ...m, status: 'traite', admin_username: 'Vous' } : m
                                  ));
                                }
                              } catch (err) {
                                console.error(err);
                              }
                            }}
                          >
                            Marquer Lu
                          </button>
                        ) : (
                          <button className="btn btn-sm btn-ghost" disabled style={{opacity: 0.5}}>Terminé</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {contactMessages.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center py-8 text-gray-400">Aucun message reçu.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}


      </main>

      {showAddModal && (
        <div className="admin-modal-overlay animate-fadeIn">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2 className="admin-modal-title">
                {singleProduct.id ? "Modifier le Produit" : "Ajouter Nouveau(x) Produit(s)"}
              </h2>
              <button 
                type="button"
                className="admin-modal-close" 
                onClick={() => setShowAddModal(false)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmitProduct}>
              <div className="admin-modal-body">
                {addStep === 1 && (
                  <div>
                    <h3 style={{ marginBottom: '1.5rem', fontWeight: 600 }}>Quel mode d'ajout préférez-vous ?</h3>
                    <div 
                      className="step-option-card"
                      onClick={() => {
                        setIsMultiple(false);
                        setAddStep(2);
                      }}
                    >
                      <div className="step-option-icon">📦</div>
                      <div className="step-option-content">
                        <span className="step-option-title">Un seul produit</span>
                        <span className="step-option-desc">Ajouter un produit individuellement avec toutes ses caractéristiques.</span>
                      </div>
                    </div>
                    <div 
                      className="step-option-card"
                      onClick={() => {
                        setIsMultiple(true);
                        setMultipleProducts([{ ...initialProductData, id: Date.now() }]);
                        setAddStep(3);
                      }}
                    >
                      <div className="step-option-icon">📚</div>
                      <div className="step-option-content">
                        <span className="step-option-title">Plusieurs produits</span>
                        <span className="step-option-desc">Ajouter un lot de plusieurs produits simultanément.</span>
                      </div>
                    </div>
                  </div>
                )}

                {addStep === 2 && !isMultiple && (
                  <div>
                    <h3 style={{ marginBottom: '1.5rem', fontWeight: 600 }}>Quel type de produit ajoutez-vous ?</h3>
                    <div 
                      className="step-option-card"
                      onClick={() => {
                        setProductType('auto');
                        setSingleProduct(prev => ({ ...prev, category: 'auto', sub_category: 'moteur' }));
                        setAddStep(3);
                      }}
                    >
                      <div className="step-option-icon">🚗</div>
                      <div className="step-option-content">
                        <span className="step-option-title">Pièces Auto</span>
                        <span className="step-option-desc">Catégorie réservée aux pièces détachées automobiles (freins, moteur, etc.).</span>
                      </div>
                    </div>
                    <div 
                      className="step-option-card"
                      onClick={() => {
                        setProductType('boutique');
                        setSingleProduct(prev => ({ ...prev, category: 'lifestyle', sub_category: 'vetements' }));
                        setAddStep(3);
                      }}
                    >
                      <div className="step-option-icon">🛍️</div>
                      <div className="step-option-content">
                        <span className="step-option-title">Boutique (Lifestyle & Tech)</span>
                        <span className="step-option-desc">Catégorie lifestyle (mode, vêtements) et informatique (gadgets, PC).</span>
                      </div>
                    </div>
                  </div>
                )}

                {addStep === 3 && !isMultiple && (
                  <div className="form-grid">
                    <div className="form-group full-width">
                      <label className="form-label">Nom du Produit *</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        required 
                        value={singleProduct.name}
                        onChange={e => setSingleProduct({ ...singleProduct, name: e.target.value })}
                        placeholder="Ex: Kit de Plaquettes de Frein, Polo Classic, etc."
                      />
                    </div>

                    {productType === 'boutique' && (
                      <div className="form-group">
                        <label className="form-label">Sous-Catégorie Principale *</label>
                        <select 
                          className="form-input"
                          value={singleProduct.category}
                          onChange={e => setSingleProduct({ 
                            ...singleProduct, 
                            category: e.target.value,
                            sub_category: e.target.value === 'lifestyle' ? 'vetements' : 'ordinateurs'
                          })}
                        >
                          <option value="lifestyle">Boutique - Lifestyle & Mode</option>
                          <option value="tech">Boutique - Tech & Informatique</option>
                        </select>
                      </div>
                    )}

                    <div className="form-group">
                      <label className="form-label">Sous-catégorie *</label>
                      {singleProduct.category === 'auto' ? (
                        <select 
                          className="form-input"
                          value={singleProduct.sub_category}
                          onChange={e => setSingleProduct({ ...singleProduct, sub_category: e.target.value })}
                        >
                          <option value="moteur">Moteur</option>
                          <option value="freinage">Freinage</option>
                          <option value="suspension">Suspension</option>
                          <option value="eclairage">Éclairage</option>
                          <option value="carrosserie">Carrosserie</option>
                          <option value="electricite">Électricité</option>
                        </select>
                      ) : singleProduct.category === 'lifestyle' ? (
                        <select 
                          className="form-input"
                          value={singleProduct.sub_category}
                          onChange={e => setSingleProduct({ ...singleProduct, sub_category: e.target.value })}
                        >
                          <option value="vetements">Vêtements</option>
                          <option value="accessoires">Accessoires</option>
                          <option value="chaussures">Chaussures</option>
                        </select>
                      ) : (
                        <select 
                          className="form-input"
                          value={singleProduct.sub_category}
                          onChange={e => setSingleProduct({ ...singleProduct, sub_category: e.target.value })}
                        >
                          <option value="ordinateurs">Ordinateurs</option>
                          <option value="peripheriques">Périphériques</option>
                          <option value="gadgets">Gadgets</option>
                        </select>
                      )}
                    </div>

                    {singleProduct.category === 'auto' && (
                      <>
                        <div className="form-group">
                          <label className="form-label">Marque du Véhicule *</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            required 
                            value={singleProduct.brand}
                            onChange={e => setSingleProduct({ ...singleProduct, brand: e.target.value })}
                            placeholder="Ex: Toyota, Honda, Hyundai"
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Modèle du Véhicule *</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            required 
                            value={singleProduct.model}
                            onChange={e => setSingleProduct({ ...singleProduct, model: e.target.value })}
                            placeholder="Ex: Hilux, Civic, Tucson"
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">État du Produit *</label>
                          <select 
                            className="form-input"
                            value={singleProduct.item_condition}
                            onChange={e => setSingleProduct({ ...singleProduct, item_condition: e.target.value })}
                          >
                            <option value="neuf">Neuf</option>
                            <option value="reconditionne">Reconditionné</option>
                            <option value="occasion">D'occasion</option>
                          </select>
                        </div>
                      </>
                    )}

                    <div className="form-group">
                      <label className="form-label">Prix (FCFA) *</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        required 
                        value={singleProduct.price}
                        onChange={e => setSingleProduct({ ...singleProduct, price: e.target.value })}
                        placeholder="Ex: 25000"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Ancien Prix (FCFA) (Optionnel)</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        value={singleProduct.old_price}
                        onChange={e => setSingleProduct({ ...singleProduct, old_price: e.target.value })}
                        placeholder="Ex: 30000"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Quantité en Stock *</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        required 
                        value={singleProduct.stock}
                        onChange={e => setSingleProduct({ ...singleProduct, stock: e.target.value })}
                        placeholder="Ex: 50"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Badge (Optionnel)</label>
                      <input 
                        type="text" 
                        className="form-input" 
                        value={singleProduct.badge}
                        onChange={e => setSingleProduct({ ...singleProduct, badge: e.target.value })}
                        placeholder="Ex: Promo, Nouveau, Populaire"
                      />
                    </div>

                    <div className="form-group full-width">
                      <label className="form-label">Image du produit *</label>
                      <ImageUploader 
                        imageUrl={singleProduct.image_url}
                        onChange={url => setSingleProduct({ ...singleProduct, image_url: url })}
                        category={singleProduct.category}
                        brand={singleProduct.brand}
                        model={singleProduct.model}
                        adminToken={adminToken}
                        id="single-product-image"
                      />
                    </div>

                    <div className="form-group full-width">
                      <label className="form-label">Description du Produit *</label>
                      <textarea 
                        className="form-input" 
                        rows="3"
                        required 
                        value={singleProduct.description}
                        onChange={e => setSingleProduct({ ...singleProduct, description: e.target.value })}
                        placeholder="Description détaillée du produit..."
                      ></textarea>
                    </div>

                    <div className="form-group full-width" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input 
                        type="checkbox" 
                        id="single-featured" 
                        checked={singleProduct.featured}
                        onChange={e => setSingleProduct({ ...singleProduct, featured: e.target.checked })}
                      />
                      <label htmlFor="single-featured" className="form-label" style={{ margin: 0, cursor: 'pointer' }}>
                        Mettre en vedette (Featured)
                      </label>
                    </div>
                  </div>
                )}

                {addStep === 3 && isMultiple && (
                  <div className="multiple-rows-container">
                    <h3 style={{ fontWeight: 600, color: 'var(--admin-text-main)' }}>Formulaires Multiples</h3>
                    {multipleProducts.map((prod, index) => (
                      <div className="multiple-row-item" key={prod.id}>
                        <div className="multiple-row-header">
                          <span className="multiple-row-title">Produit #{index + 1}</span>
                          {multipleProducts.length > 1 && (
                            <button 
                              type="button" 
                              className="remove-row-btn"
                              onClick={() => setMultipleProducts(multipleProducts.filter(p => p.id !== prod.id))}
                            >
                              Supprimer cette ligne
                            </button>
                          )}
                        </div>

                        <div className="form-grid">
                          <div className="form-group">
                            <label className="form-label">Type de Produit *</label>
                            <select 
                              className="form-input"
                              value={prod.category === 'auto' ? 'auto' : 'boutique'}
                              onChange={e => {
                                const val = e.target.value;
                                const updated = [...multipleProducts];
                                updated[index] = { 
                                  ...prod, 
                                  category: val === 'auto' ? 'auto' : 'lifestyle',
                                  sub_category: val === 'auto' ? 'moteur' : 'vetements'
                                };
                                setMultipleProducts(updated);
                              }}
                            >
                              <option value="auto">Pièces Auto</option>
                              <option value="boutique">Boutique (Lifestyle/Tech)</option>
                            </select>
                          </div>

                          <div className="form-group">
                            <label className="form-label">Nom du Produit *</label>
                            <input 
                              type="text" 
                              className="form-input" 
                              required 
                              value={prod.name}
                              onChange={e => {
                                const updated = [...multipleProducts];
                                updated[index].name = e.target.value;
                                setMultipleProducts(updated);
                              }}
                              placeholder="Nom"
                            />
                          </div>

                          {prod.category !== 'auto' && (
                            <div className="form-group">
                              <label className="form-label">Catégorie Boutique *</label>
                              <select 
                                className="form-input"
                                value={prod.category}
                                onChange={e => {
                                  const updated = [...multipleProducts];
                                  updated[index].category = e.target.value;
                                  updated[index].sub_category = e.target.value === 'lifestyle' ? 'vetements' : 'ordinateurs';
                                  setMultipleProducts(updated);
                                }}
                              >
                                <option value="lifestyle">Lifestyle & Mode</option>
                                <option value="tech">Tech & Informatique</option>
                              </select>
                            </div>
                          )}

                          <div className="form-group">
                            <label className="form-label">Sous-Catégorie *</label>
                            {prod.category === 'auto' ? (
                              <select 
                                className="form-input"
                                value={prod.sub_category}
                                onChange={e => {
                                  const updated = [...multipleProducts];
                                  updated[index].sub_category = e.target.value;
                                  setMultipleProducts(updated);
                                }}
                              >
                                <option value="moteur">Moteur</option>
                                <option value="freinage">Freinage</option>
                                <option value="suspension">Suspension</option>
                                <option value="eclairage">Éclairage</option>
                                <option value="carrosserie">Carrosserie</option>
                                <option value="electricite">Électricité</option>
                              </select>
                            ) : prod.category === 'lifestyle' ? (
                              <select 
                                className="form-input"
                                value={prod.sub_category}
                                onChange={e => {
                                  const updated = [...multipleProducts];
                                  updated[index].sub_category = e.target.value;
                                  setMultipleProducts(updated);
                                }}
                              >
                                <option value="vetements">Vêtements</option>
                                <option value="accessoires">Accessoires</option>
                                <option value="chaussures">Chaussures</option>
                              </select>
                            ) : (
                              <select 
                                className="form-input"
                                value={prod.sub_category}
                                onChange={e => {
                                  const updated = [...multipleProducts];
                                  updated[index].sub_category = e.target.value;
                                  setMultipleProducts(updated);
                                }}
                              >
                                <option value="ordinateurs">Ordinateurs</option>
                                <option value="peripheriques">Périphériques</option>
                                <option value="gadgets">Gadgets</option>
                              </select>
                            )}
                          </div>

                          {prod.category === 'auto' && (
                            <>
                              <div className="form-group">
                                <label className="form-label">Marque du Véhicule *</label>
                                <input 
                                  type="text" 
                                  className="form-input" 
                                  required 
                                  value={prod.brand}
                                  onChange={e => {
                                    const updated = [...multipleProducts];
                                    updated[index].brand = e.target.value;
                                    setMultipleProducts(updated);
                                  }}
                                  placeholder="Ex: Toyota"
                                />
                              </div>
                              <div className="form-group">
                                <label className="form-label">Modèle du Véhicule *</label>
                                <input 
                                  type="text" 
                                  className="form-input" 
                                  required 
                                  value={prod.model}
                                  onChange={e => {
                                    const updated = [...multipleProducts];
                                    updated[index].model = e.target.value;
                                    setMultipleProducts(updated);
                                  }}
                                  placeholder="Ex: Hilux"
                                />
                              </div>
                              <div className="form-group">
                                <label className="form-label">État *</label>
                                <select 
                                  className="form-input"
                                  value={prod.item_condition}
                                  onChange={e => {
                                    const updated = [...multipleProducts];
                                    updated[index].item_condition = e.target.value;
                                    setMultipleProducts(updated);
                                  }}
                                >
                                  <option value="neuf">Neuf</option>
                                  <option value="reconditionne">Reconditionné</option>
                                  <option value="occasion">D'occasion</option>
                                </select>
                              </div>
                            </>
                          )}

                          <div className="form-group">
                            <label className="form-label">Prix (FCFA) *</label>
                            <input 
                              type="number" 
                              className="form-input" 
                              required 
                              value={prod.price}
                              onChange={e => {
                                const updated = [...multipleProducts];
                                updated[index].price = e.target.value;
                                setMultipleProducts(updated);
                              }}
                              placeholder="Prix"
                            />
                          </div>

                          <div className="form-group">
                            <label className="form-label">Quantité en Stock *</label>
                            <input 
                              type="number" 
                              className="form-input" 
                              required 
                              value={prod.stock}
                              onChange={e => {
                                const updated = [...multipleProducts];
                                updated[index].stock = e.target.value;
                                setMultipleProducts(updated);
                              }}
                              placeholder="Stock"
                            />
                          </div>

                          <div className="form-group">
                            <label className="form-label">Image *</label>
                            <ImageUploader 
                              imageUrl={prod.image_url}
                              onChange={url => {
                                const updated = [...multipleProducts];
                                updated[index].image_url = url;
                                setMultipleProducts(updated);
                              }}
                              category={prod.category}
                              brand={prod.brand}
                              model={prod.model}
                              adminToken={adminToken}
                              id={`multiple-product-image-${index}`}
                            />
                          </div>

                          <div className="form-group full-width">
                            <label className="form-label">Description *</label>
                            <textarea 
                              className="form-input" 
                              rows="2"
                              required 
                              value={prod.description}
                              onChange={e => {
                                const updated = [...multipleProducts];
                                updated[index].description = e.target.value;
                                setMultipleProducts(updated);
                              }}
                              placeholder="Description..."
                            ></textarea>
                          </div>
                        </div>
                      </div>
                    ))}

                    <button 
                      type="button" 
                      className="btn" 
                      onClick={() => setMultipleProducts([...multipleProducts, { ...initialProductData, id: Date.now() }])}
                      style={{
                        background: '#f1f5f9',
                        color: 'var(--admin-text-main)',
                        border: '1px solid var(--admin-border)',
                        padding: '10px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: 'bold'
                      }}
                    >
                      + Ajouter une autre ligne
                    </button>
                  </div>
                )}
              </div>

              <div className="admin-modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => {
                    if (addStep > 1 && !singleProduct.id) {
                      setAddStep(addStep - 1);
                    } else {
                      setShowAddModal(false);
                    }
                  }}
                  style={{
                    background: '#f1f5f9',
                    color: 'var(--admin-text-main)',
                    border: 'none',
                    padding: '10px 16px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  {addStep > 1 && !singleProduct.id ? "Retour" : "Annuler"}
                </button>

                {addStep === 3 && (
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    style={{
                      background: 'var(--admin-orange)',
                      color: 'white',
                      border: 'none',
                      padding: '10px 16px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: 'bold'
                    }}
                  >
                    Enregistrer
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
