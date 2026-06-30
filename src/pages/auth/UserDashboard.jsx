import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  LogOut,
  Package,
  User,
  Download,
  Loader2,
  CreditCard,
  Smartphone,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import "./UserDashboard.css";

const UserDashboard = () => {
  const { user, token, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({});

  // States for Monetbil Payment Modal
  const [showModal, setShowModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrderAmount, setSelectedOrderAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("direct"); // 'direct' or 'widget'
  const [phoneNumber, setPhoneNumber] = useState("");
  const [paymentStep, setPaymentStep] = useState("select"); // 'select', 'pending', 'success', 'failed'
  const [ussdInstructions, setUssdInstructions] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [pollInterval, setPollInterval] = useState(null);

  // Clean up polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [pollInterval]);

  const handleInitiatePayment = (orderId, amount) => {
    setSelectedOrderId(orderId);
    setSelectedOrderAmount(amount);
    setPaymentStep("select");
    setErrorMessage("");
    // Use user's profile phone if available
    setPhoneNumber(profile?.phone || "");
    setShowModal(true);
  };

  const handleStartDirectPayment = async (e) => {
    e.preventDefault();
    if (!phoneNumber) {
      alert("Veuillez saisir votre numéro de téléphone.");
      return;
    }

    setLoading(true);
    setErrorMessage("");
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/payment/checkout-direct`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: selectedOrderId,
          phonenumber: phoneNumber,
        }),
      });

      const data = await response.json();

      if (response.ok && data.status === "REQUEST_ACCEPTED") {
        setUssdInstructions({
          ussd: data.channel_ussd,
          channel: data.channel_name,
          paymentId: data.paymentId,
        });
        setPaymentStep("pending");
        startPolling(data.paymentId);
      } else {
        setErrorMessage(data.error || "Erreur lors de l'initialisation du paiement direct.");
      }
    } catch (error) {
      console.error("Direct payment error:", error);
      setErrorMessage("Impossible de contacter le serveur de paiement.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartWidgetPayment = async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/payment/checkout-widget`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: selectedOrderId,
        }),
      });

      const data = await response.json();

      if (response.ok && data.payment_url) {
        window.location.href = data.payment_url;
      } else {
        setErrorMessage(data.error || "Erreur lors de la génération du lien de paiement.");
      }
    } catch (error) {
      console.error("Widget payment error:", error);
      setErrorMessage("Impossible de contacter le serveur de paiement.");
    } finally {
      setLoading(false);
    }
  };

  const startPolling = (paymentId) => {
    if (pollInterval) clearInterval(pollInterval);

    const interval = setInterval(async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const response = await fetch(`${apiUrl}/payment/status/${paymentId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await response.json();

        if (data.status === "SUCCESS") {
          clearInterval(interval);
          setPaymentStep("success");
          setTimeout(async () => {
            setShowModal(false);
            // Refresh orders list
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            const ordersRes = await fetch(`${apiUrl}/user/orders`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (ordersRes.ok) {
              setOrders(await ordersRes.json());
            }
          }, 3000);
        } else if (data.status === "FAILED") {
          clearInterval(interval);
          setPaymentStep("failed");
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
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/auth");
      return;
    }

    const fetchData = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const headers = {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        };

        // Fetch orders
        const ordersRes = await fetch(`${apiUrl}/user/orders`, {
          headers,
        });
        if (ordersRes.ok) {
          setOrders(await ordersRes.json());
        }

        // Fetch profile
        const profileRes = await fetch(
          `${apiUrl}/user/profile`,
          { headers },
        );
        if (profileRes.ok) {
          const profileData = await profileRes.json();
          setProfile(profileData);
          setProfileData(profileData);
        }

        // Fetch stats
        const statsRes = await fetch(`${apiUrl}/user/stats`, {
          headers,
        });
        if (statsRes.ok) {
          setStats(await statsRes.json());
        }
      } catch (err) {
        console.error("Erreur:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token, isAuthenticated, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleUpdateProfile = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/user/profile`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(profileData),
      });

      if (response.ok) {
        setProfile(profileData);
        setEditingProfile(false);
        alert("Profil mis à jour avec succès");
      }
    } catch (err) {
      console.error("Erreur:", err);
      alert("Erreur lors de la mise à jour");
    }
  };

  const downloadOrderInvoice = (orderId) => {
    alert(`Téléchargement de la facture pour la commande #${orderId}`);
  };

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
        }}
      >
        <Loader2 className="animate-spin" size={48} />
      </div>
    );
  }

  return (
    <main
      className="user-dashboard"
      style={{
        background: "var(--color-bg-primary)",
        minHeight: "100vh",
        paddingTop: "120px",
        paddingBottom: "40px",
      }}
    >
      <div className="container">
        <div className="dashboard-layout">
          {/* Sidebar */}
          <aside className="dashboard-sidebar">
            <div
              className="user-card"
              style={{
                background:
                  "linear-gradient(135deg, var(--color-sky) 0%, var(--color-navy) 100%)",
                padding: "24px",
                borderRadius: "12px",
                color: "white",
                marginBottom: "24px",
              }}
            >
              <div className="user-avatar">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <h2
                style={{
                  fontSize: "20px",
                  fontWeight: "bold",
                  marginTop: "16px",
                  marginBottom: "4px",
                }}
              >
                {user?.name}
              </h2>
              <p style={{ fontSize: "12px", opacity: "0.8" }}>{user?.email}</p>
            </div>

            <nav className="dashboard-nav">
              <button
                className={`nav-link ${activeTab === "orders" ? "active" : ""}`}
                onClick={() => setActiveTab("orders")}
              >
                <ShoppingBag size={20} />
                <span>Mes Commandes</span>
              </button>
              <button
                className={`nav-link ${activeTab === "profile" ? "active" : ""}`}
                onClick={() => setActiveTab("profile")}
              >
                <User size={20} />
                <span>Mon Profil</span>
              </button>
              <button className="nav-link logout" onClick={handleLogout}>
                <LogOut size={20} />
                <span>Déconnexion</span>
              </button>
            </nav>
          </aside>

          {/* Main Content */}
          <div className="dashboard-content">
            {/* Stats Cards */}
            {stats && (
              <div className="stats-grid">
                <div className="stat-card">
                  <ShoppingBag
                    size={24}
                    style={{ color: "var(--color-sky)" }}
                  />
                  <div>
                    <p style={{ fontSize: "12px", color: "#999" }}>
                      Commandes totales
                    </p>
                    <h3 style={{ fontSize: "24px", fontWeight: "bold" }}>
                      {stats.total_orders}
                    </h3>
                  </div>
                </div>
                <div className="stat-card">
                  <Package size={24} style={{ color: "var(--color-green)" }} />
                  <div>
                    <p style={{ fontSize: "12px", color: "#999" }}>
                      Articles achetés
                    </p>
                    <h3 style={{ fontSize: "24px", fontWeight: "bold" }}>
                      {stats.total_items}
                    </h3>
                  </div>
                </div>
                <div className="stat-card">
                  <ShoppingBag
                    size={24}
                    style={{ color: "var(--color-orange)" }}
                  />
                  <div>
                    <p style={{ fontSize: "12px", color: "#999" }}>
                      Montant dépensé
                    </p>
                    <h3 style={{ fontSize: "24px", fontWeight: "bold" }}>
                      {(stats.total_spent / 1000).toFixed(0)}K FCFA
                    </h3>
                  </div>
                </div>
              </div>
            )}

            {/* Tab Content */}
            {activeTab === "orders" && (
              <div className="tab-content">
                <h2
                  style={{
                    fontSize: "20px",
                    fontWeight: "bold",
                    marginBottom: "20px",
                  }}
                >
                  Mes Commandes
                </h2>

                {orders.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "40px 20px",
                      color: "#999",
                    }}
                  >
                    <Package
                      size={48}
                      style={{ margin: "0 auto 16px", opacity: "0.5" }}
                    />
                    <p>Aucune commande pour le moment</p>
                  </div>
                ) : (
                  <div className="orders-list">
                    {orders.map((order) => (
                      <div key={order.id} className="order-card">
                        <div className="order-header">
                          <div>
                            <h3 style={{ fontWeight: "bold" }}>
                              Commande #{order.id}
                            </h3>
                            <p style={{ fontSize: "12px", color: "#999" }}>
                              {new Date(order.created_at).toLocaleDateString(
                                "fr-FR",
                              )}
                            </p>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <p style={{ fontSize: "14px", fontWeight: "bold" }}>
                              {order.total_amount} FCFA
                            </p>
                            <span
                              className={`status-badge status-${order.status}`}
                            >
                              {order.status}
                            </span>
                          </div>
                        </div>

                        {order.items && (
                          <div className="order-items">
                            {order.items.map((item) => (
                              <div
                                key={item.id}
                                className="order-item"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "12px",
                                  padding: "8px 0",
                                  borderTop: "1px solid #333",
                                }}
                              >
                                <img
                                  src={item.image_url}
                                  alt={item.name}
                                  style={{
                                    width: "40px",
                                    height: "40px",
                                    borderRadius: "4px",
                                    objectFit: "cover",
                                  }}
                                />
                                <div style={{ flex: 1 }}>
                                  <p
                                    style={{
                                      fontSize: "14px",
                                      fontWeight: "500",
                                    }}
                                  >
                                    {item.name}
                                  </p>
                                  <p
                                    style={{ fontSize: "12px", color: "#999" }}
                                  >
                                    x{item.quantity}
                                  </p>
                                </div>
                                <p
                                  style={{
                                    fontSize: "14px",
                                    fontWeight: "bold",
                                  }}
                                >
                                  {item.price_at_time} FCFA
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div
                          style={{
                            borderTop: "1px solid #333",
                            paddingTop: "12px",
                            marginTop: "12px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <p style={{ fontSize: "12px", color: "#999" }}>
                            {order.item_count} article(s)
                          </p>
                          <div style={{ display: "flex", gap: "8px" }}>
                            {order.status === "en_attente" && (
                              <button
                                style={{
                                  background: "var(--color-sky)",
                                  border: "none",
                                  color: "var(--color-bg-primary)",
                                  padding: "6px 12px",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  fontSize: "12px",
                                  fontWeight: "bold",
                                }}
                                onClick={() => handleInitiatePayment(order.id, order.total_amount)}
                              >
                                <CreditCard size={14} />
                                Payer
                              </button>
                            )}
                            <button
                              style={{
                                background: "transparent",
                                border: "1px solid var(--color-sky)",
                                color: "var(--color-sky)",
                                padding: "6px 12px",
                                borderRadius: "4px",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                fontSize: "12px",
                              }}
                              onClick={() => downloadOrderInvoice(order.id)}
                            >
                              <Download size={14} />
                              Facture
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "profile" && (
              <div className="tab-content">
                <h2
                  style={{
                    fontSize: "20px",
                    fontWeight: "bold",
                    marginBottom: "20px",
                  }}
                >
                  Mon Profil
                </h2>

                <div className="profile-form">
                  {editingProfile ? (
                    <>
                      <div className="form-group">
                        <label>Nom</label>
                        <input
                          type="text"
                          value={profileData.name || ""}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              name: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "10px",
                            background: "#222",
                            border: "1px solid #333",
                            borderRadius: "4px",
                            color: "white",
                          }}
                        />
                      </div>

                      <div className="form-group">
                        <label>Email</label>
                        <input
                          type="email"
                          value={profileData.email || ""}
                          disabled
                          style={{
                            width: "100%",
                            padding: "10px",
                            background: "#222",
                            border: "1px solid #333",
                            borderRadius: "4px",
                            color: "#999",
                            opacity: "0.6",
                          }}
                        />
                      </div>

                      <div className="form-group">
                        <label>Téléphone</label>
                        <input
                          type="tel"
                          value={profileData.phone || ""}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              phone: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "10px",
                            background: "#222",
                            border: "1px solid #333",
                            borderRadius: "4px",
                            color: "white",
                          }}
                        />
                      </div>

                      <div className="form-group">
                        <label>Adresse</label>
                        <input
                          type="text"
                          value={profileData.address || ""}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              address: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "10px",
                            background: "#222",
                            border: "1px solid #333",
                            borderRadius: "4px",
                            color: "white",
                          }}
                        />
                      </div>

                      <div className="form-group">
                        <label>Ville</label>
                        <input
                          type="text"
                          value={profileData.city || ""}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              city: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "10px",
                            background: "#222",
                            border: "1px solid #333",
                            borderRadius: "4px",
                            color: "white",
                          }}
                        />
                      </div>

                      <div className="form-group">
                        <label>Pays</label>
                        <input
                          type="text"
                          value={profileData.country || ""}
                          onChange={(e) =>
                            setProfileData({
                              ...profileData,
                              country: e.target.value,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "10px",
                            background: "#222",
                            border: "1px solid #333",
                            borderRadius: "4px",
                            color: "white",
                          }}
                        />
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: "12px",
                          marginTop: "20px",
                        }}
                      >
                        <button
                          className="btn btn-primary"
                          onClick={handleUpdateProfile}
                          style={{ flex: 1 }}
                        >
                          Sauvegarder
                        </button>
                        <button
                          className="btn btn-outline"
                          onClick={() => {
                            setEditingProfile(false);
                            setProfileData(profile);
                          }}
                          style={{ flex: 1 }}
                        >
                          Annuler
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="profile-info">
                        <div className="info-item">
                          <label>Nom</label>
                          <p>{profile?.name}</p>
                        </div>
                        <div className="info-item">
                          <label>Email</label>
                          <p>{profile?.email}</p>
                        </div>
                        <div className="info-item">
                          <label>Téléphone</label>
                          <p>{profile?.phone || "Non renseigné"}</p>
                        </div>
                        <div className="info-item">
                          <label>Adresse</label>
                          <p>{profile?.address || "Non renseignée"}</p>
                        </div>
                        <div className="info-item">
                          <label>Ville</label>
                          <p>{profile?.city || "Non renseignée"}</p>
                        </div>
                        <div className="info-item">
                          <label>Pays</label>
                          <p>{profile?.country || "Non renseigné"}</p>
                        </div>
                      </div>

                      <button
                        className="btn btn-primary"
                        onClick={() => setEditingProfile(true)}
                        style={{ marginTop: "20px" }}
                      >
                        Modifier le profil
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Monetbil Payment Modal */}
      {showModal && (
        <div className="checkout-modal-overlay">
          <div className="checkout-modal-content">
            <button className="checkout-modal-close" onClick={handleCloseModal}>
              <X size={24} />
            </button>

            {paymentStep === "select" && (
              <>
                <h2 className="checkout-modal-title">Régler la commande</h2>
                <p className="checkout-modal-desc">
                  Commande #{selectedOrderId} &bull; Total: {selectedOrderAmount} FCFA
                </p>

                <div
                  className={`checkout-option-card ${paymentMethod === "direct" ? "selected" : ''}`}
                  onClick={() => setPaymentMethod("direct")}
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
                  className={`checkout-option-card ${paymentMethod === "widget" ? "selected" : ''}`}
                  onClick={() => setPaymentMethod("widget")}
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
                  <div style={{ color: "var(--color-coral)", fontSize: "0.85rem", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "6px" }}>
                    <AlertCircle size={16} /> {errorMessage}
                  </div>
                )}

                {paymentMethod === "direct" ? (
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
                      style={{ width: "100%", marginTop: "1.5rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                      disabled={loading}
                    >
                      {loading ? <Loader2 className="animate-spin" /> : <Smartphone size={20} />}
                      {loading ? "Initialisation..." : "Payer maintenant"}
                    </button>
                  </form>
                ) : (
                  <button
                    onClick={handleStartWidgetPayment}
                    className="btn btn-primary btn-lg"
                    style={{ width: "100%", marginTop: "1.5rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                    disabled={loading}
                  >
                    {loading ? <Loader2 className="animate-spin" /> : <CreditCard size={20} />}
                    {loading ? "Redirection..." : "Ouvrir la page de paiement"}
                  </button>
                )}
              </>
            )}

            {paymentStep === "pending" && ussdInstructions && (
              <div style={{ textAlign: "center" }}>
                <Loader2 className="animate-spin" size={48} style={{ color: "var(--color-sky)", margin: "0 auto 1.5rem" }} />
                <h2 className="checkout-modal-title">Validation sur votre téléphone</h2>
                <p style={{ fontSize: "0.95rem", margin: "1rem 0" }}>
                  Un message de facturation a été envoyé sur votre téléphone <strong>{phoneNumber}</strong> ({ussdInstructions.channel}).
                </p>
                <div className="checkout-ussd-box">
                  <p style={{ fontSize: "0.85rem", color: "#94a3b8", margin: 0 }}>Si aucun message ne s'affiche, veuillez composer :</p>
                  <p className="checkout-ussd-code">{ussdInstructions.ussd}</p>
                  <p style={{ fontSize: "0.8rem", color: "#94a3b8", margin: 0 }}>Puis saisissez votre code PIN pour valider.</p>
                </div>
                <p style={{ fontSize: "0.85rem", color: "var(--color-sky)" }}>
                  En attente de la validation du paiement...
                </p>
              </div>
            )}

            {paymentStep === "success" && (
              <div style={{ textAlign: "center", padding: "1.5rem 0" }}>
                <CheckCircle2 size={64} style={{ color: "var(--color-green)", margin: "0 auto 1.5rem" }} />
                <h2 className="checkout-modal-title" style={{ color: "var(--color-green)" }}>Paiement réussi !</h2>
                <p style={{ fontSize: "0.95rem", marginTop: "1rem" }}>
                  Votre commande #{selectedOrderId} a été validée avec succès.
                </p>
                <p style={{ fontSize: "0.85rem", color: "#94a3b8", marginTop: "0.5rem" }}>
                  Mise à jour des commandes en cours...
                </p>
              </div>
            )}

            {paymentStep === "failed" && (
              <div style={{ textAlign: "center", padding: "1.5rem 0" }}>
                <AlertCircle size={64} style={{ color: "var(--color-coral)", margin: "0 auto 1.5rem" }} />
                <h2 className="checkout-modal-title" style={{ color: "var(--color-coral)" }}>Échec du paiement</h2>
                <p style={{ fontSize: "0.95rem", marginTop: "1rem" }}>
                  {errorMessage || "Une erreur est survenue lors de la validation du paiement."}
                </p>
                <div style={{ display: "flex", gap: "12px", marginTop: "2rem" }}>
                  <button
                    className="btn btn-primary"
                    onClick={() => setPaymentStep("select")}
                    style={{ flex: 1 }}
                  >
                    Réessayer
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={handleCloseModal}
                    style={{ flex: 1 }}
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

export default UserDashboard;
