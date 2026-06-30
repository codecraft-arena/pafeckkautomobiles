import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Loader2, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Auth.css';

const AdminAuth = ({ onLoginSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  // Login Form State
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/auth/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Enregistrer le token et les infos admin
        localStorage.setItem('adminToken', data.token);
        localStorage.setItem('admin', JSON.stringify(data.admin));
        if (onLoginSuccess) {
          onLoginSuccess(data.token);
        } else {
          navigate('/admin');
        }
      } else {
        setError(data.error || 'Erreur de connexion');
      }
    } catch (err) {
      console.error('Erreur:', err);
      setError('Impossible de joindre le serveur. Vérifiez votre connexion internet.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="form-container sign-in-container" style={{ width: '100%' }}>
          <form className="auth-form" onSubmit={handleLogin}>
            <div className="mb-4" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 1.5rem' }}>
              <img src="/images/logo-tctl-transparent.png" alt="PAFECKK Automobiles Logo" style={{ height: '60px', width: 'auto', objectFit: 'contain' }} />
            </div>
            <h1 className="auth-title">Connexion Admin</h1>
            <span style={{ fontSize: '12px', marginBottom: '15px', color: '#777' }}>Panel d'administration PAFECKK Automobiles</span>
            
            {error && <div className="auth-error">{error}</div>}

            <div className="auth-input-group">
              <User size={18} />
              <input 
                type="text" 
                placeholder="Email ou Nom d'utilisateur" 
                className="auth-input" 
                required
                value={identifier} 
                onChange={(e) => setIdentifier(e.target.value)} 
              />
            </div>
            <div className="auth-input-group">
              <Lock size={18} />
              <input 
                type="password" 
                placeholder="Mot de passe" 
                className="auth-input" 
                required
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
              />
            </div>

            <button className="btn btn-primary" style={{ marginTop: '20px', width: '100%', background: 'var(--admin-orange)' }} disabled={loading}>
              {loading ? <Loader2 className="animate-spin mx-auto" size={18} /> : "SE CONNECTER AU DASHBOARD"}
            </button>

            <div style={{ marginTop: '20px', textAlign: 'center' }}>
               <Link 
                to="/" 
                style={{ fontSize: '13px', color: '#666', textDecoration: 'none' }}
                className="hover:text-[var(--admin-orange)]"
              >
                ← Retour au site public
              </Link>
            </div>

            <div style={{ marginTop: '30px', padding: '15px', background: '#f8fafc', borderRadius: '8px', fontSize: '11px', color: '#666' }}>
              <strong>🔒 Accès restreint:</strong> Seuls les administrateurs autorisés peuvent se connecter à ce panel.
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminAuth;
