import { useState } from 'react';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import './Contact.css';

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${apiUrl}/contact/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (!response.ok) throw new Error("Une erreur est survenue lors de l'envoi.");

      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => setSent(false), 8000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  return (
    <main className="contact-page" id="contact-page">
      <div className="contact-page__header">
        <div className="container">
          <h1 className="contact-page__title animate-fadeInUp">
            Nous <span className="text-gradient">Contacter</span>
          </h1>
          <p className="contact-page__subtitle animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
            Une question ? N'hésitez pas à nous écrire
          </p>
        </div>
      </div>
      <div className="contact-page__content container">
        <div className="contact-page__info">
          {[
            { icon: <MapPin size={24} />, title: 'Adresse', text: 'Yaoundé - Nkoldongo / Ambam' },
            { icon: <Phone size={24} />, title: 'Téléphone', text: '655380542 / 769595422' },
            { icon: <Mail size={24} />, title: 'Email', text: 'mvomochristian13@gmail.com' },
            { icon: <Clock size={24} />, title: 'Horaires', text: 'Lun - Sam: 8h - 18h' },
          ].map((item, i) => (
            <div className="contact-card glass" key={i}>
              <span className="contact-card__icon flex items-center justify-center">{item.icon}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
        <form className="contact-form glass" onSubmit={handleSubmit} id="contact-form">
          <h2 className="contact-form__title">Envoyez-nous un message</h2>
          <div className="contact-form__row">
            <div className="contact-form__group">
              <label>Nom complet</label>
              <input type="text" className="input-field" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required placeholder="Votre nom" />
            </div>
            <div className="contact-form__group">
              <label>Email</label>
              <input type="email" className="input-field" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required placeholder="votre@email.com" />
            </div>
          </div>
          <div className="contact-form__group">
            <label>Sujet</label>
            <input type="text" className="input-field" value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} required placeholder="Sujet de votre message" />
          </div>
          <div className="contact-form__group">
            <label>Message</label>
            <textarea className="input-field contact-form__textarea" value={form.message} onChange={e => setForm({...form, message: e.target.value})} required placeholder="Votre message..." rows="5"></textarea>
          </div>
          
          {error && <div className="error-message" style={{color: '#ef4444', marginBottom: '1rem', fontSize: '0.9rem'}}>{error}</div>}
          
          {sent && (
            <div className="success-banner animate-fadeIn" style={{background: '#d1fae5', color: '#065f46', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', fontSize: '0.9rem', border: '1px solid #6ee7b7'}}>
              ✓ Votre message a été envoyé, et un administrateur vous répondra dans peu de temps.
            </div>
          )}

          <button 
            type="submit" 
            className={`btn ${sent ? 'btn-secondary' : 'btn-primary'} btn-lg`} 
            style={{width:'100%'}}
            disabled={loading}
          >
            {loading ? 'Envoi...' : sent ? '✓ Message envoyé !' : 'Envoyer le message'}
          </button>
        </form>

      </div>
    </main>
  );
};

export default Contact;
