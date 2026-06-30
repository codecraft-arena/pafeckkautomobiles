import { products as localProducts } from '../data/products';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const fetchProducts = async (category = '') => {
  try {
    const url = category ? `${API_URL}/products?category=${category}` : `${API_URL}/products`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('API non disponible');
    return await response.json();
  } catch (error) {
    console.warn("L'API backend n'est pas joignable. Utilisation des données locales temporaires.");
    if (category) {
      return localProducts.filter(p => p.category === category);
    }
    return localProducts;
  }
};

export const fetchProductById = async (id) => {
  try {
    const response = await fetch(`${API_URL}/products/${id}`);
    if (!response.ok) throw new Error('Produit non trouvé ou API non disponible');
    return await response.json();
  } catch (error) {
    console.warn("L'API backend n'est pas joignable. Utilisation des données locales temporaires.");
    return localProducts.find(p => p.id === parseInt(id)) || null;
  }
};

export const sendMessageToChatbot = async (message) => {
  try {
    const response = await fetch(`${API_URL}/chatbot/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message }),
    });

    if (!response.ok) throw new Error('Erreur chatbot');
    return await response.json();
  } catch (error) {
    console.error('Erreur API Chatbot:', error);
    throw error;
  }
};
