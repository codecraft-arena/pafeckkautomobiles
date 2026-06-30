import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  Loader2,
} from "lucide-react";
import { FaGoogle } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import "./Auth.css";

const Auth = () => {
  const [isRightPanelActive, setIsRightPanelActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  // Login Form State
  const [loginEmail, setLoginEmail] = useState("user1@test.com");
  const [loginPassword, setLoginPassword] = useState("user123");

  // Register Form State
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await response.json();

      if (response.ok) {
        login(data.token, data.user);
        navigate("/mon-compte");
      } else {
        setError(data.error || "Erreur de connexion");
      }
    } catch (err) {
      console.error("Erreur:", err);
      setError(
        "Impossible de joindre le serveur. Vérifiez votre connexion internet.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (regPassword !== regPasswordConfirm) {
      setError("Les mots de passe ne correspondent pas");
      setLoading(false);
      return;
    }

    if (regPassword.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères");
      setLoading(false);
      return;
    }

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        login(data.token, data.user);
        navigate("/mon-compte");
      } else {
        setError(data.error || "Erreur lors de l'inscription");
      }
    } catch (err) {
      console.error("Erreur:", err);
      setError(
        "Impossible de joindre le serveur. Vérifiez que le backend est lancé.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div
        className={`auth-container ${isRightPanelActive ? "right-panel-active" : ""}`}
      >
        {/* Sign Up Form */}
        <div className="form-container sign-up-container">
          <form className="auth-form" onSubmit={handleRegister}>
            <h1 className="auth-title">Créer un Compte</h1>
            <div className="social-container">
              <a
                href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/google`}
                className="social-btn google-btn"
                title="S'inscrire avec Google"
              >
                <FaGoogle size={20} />
              </a>
            </div>
            <span
              style={{ fontSize: "12px", marginBottom: "12px", color: "#64748B", display: "block" }}
            >
              ou utilisez votre email pour l'inscription
            </span>

            {error && isRightPanelActive && (
              <div className="auth-error">{error}</div>
            )}

            <div className="auth-input-group">
              <User size={18} />
              <input
                type="text"
                placeholder="Nom complet"
                className="auth-input"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
              />
            </div>
            <div className="auth-input-group">
              <Mail size={18} />
              <input
                type="email"
                placeholder="Email"
                className="auth-input"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
              />
            </div>
            <div className="auth-input-group">
              <Lock size={18} />
              <input
                type="password"
                placeholder="Mot de passe"
                className="auth-input"
                required
                minLength="6"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
              />
            </div>
            <div className="auth-input-group">
              <Lock size={18} />
              <input
                type="password"
                placeholder="Confirmer le mot de passe"
                className="auth-input"
                required
                minLength="6"
                value={regPasswordConfirm}
                onChange={(e) => setRegPasswordConfirm(e.target.value)}
              />
            </div>
            <button
              className="btn btn-primary"
              style={{ marginTop: "15px" }}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                "S'INSCRIRE"
              )}
            </button>
          </form>
        </div>

        {/* Sign In Form */}
        <div className="form-container sign-in-container">
          <form className="auth-form" onSubmit={handleLogin}>
            <h1 className="auth-title">Se Connecter</h1>
            <div className="social-container">
              <a
                href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/google`}
                className="social-btn google-btn"
                title="Se connecter avec Google"
              >
                <FaGoogle size={20} />
              </a>
            </div>
            <span
              style={{ fontSize: "12px", marginBottom: "12px", color: "#64748B", display: "block" }}
            >
              ou utilisez votre compte
            </span>

            {error && !isRightPanelActive && (
              <div className="auth-error">{error}</div>
            )}

            <div className="auth-input-group">
              <Mail size={18} />
              <input
                type="email"
                placeholder="Email"
                className="auth-input"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </div>
            <div className="auth-input-group">
              <Lock size={18} />
              <input
                type="password"
                placeholder="Mot de passe"
                className="auth-input"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>
            <a
              href="#"
              style={{
                fontSize: "13px",
                color: "#EF4444",
                margin: "10px 0 6px",
                fontWeight: "500",
              }}
              onClick={(e) => e.preventDefault()}
            >
              Mot de passe oublié ?
            </a>
            <button className="btn btn-primary" disabled={loading}>
              {loading ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                "SE CONNECTER"
              )}
            </button>
            <p style={{ fontSize: "11px", color: "#94A3B8", marginTop: "8px" }}>
              <strong>Demo:</strong> user1@test.com / user123
            </p>
          </form>
        </div>

        {/* Overlay */}
        <div className="overlay-container">
          <div className="overlay">
            <div className="overlay-panel overlay-left">
              <h1 className="auth-overlay-title">Bon retour !</h1>
              <p className="auth-subtitle">
                Pour rester connecté avec nous, veuillez vous connecter avec vos
                informations personnelles
              </p>
              <button
                className="btn btn-outline btn-ghost"
                onClick={() => {
                  setIsRightPanelActive(false);
                  setError("");
                }}
              >
                SE CONNECTER
              </button>
            </div>
            <div className="overlay-panel overlay-right">
              <h1 className="auth-overlay-title">Bonjour, Ami !</h1>
              <p className="auth-subtitle">
                Entrez vos données personnelles et commencez votre voyage avec
                PAFECKK Automobiles
              </p>
              <button
                className="btn btn-outline btn-ghost"
                onClick={() => {
                  setIsRightPanelActive(true);
                  setError("");
                }}
              >
                S'INSCRIRE
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
