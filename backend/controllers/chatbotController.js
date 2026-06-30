const { tavily } = require("@tavily/core");

// Initialisation du client Tavily
const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });

exports.chat = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message requis" });
    }

    // --- RÉCUPÉRATION DE QUELQUES PRODUITS POUR LE CONTEXTE ---
    let productsContext = "";
    try {
      const db = require("../config/db");
      const [products] = await db.query("SELECT name, price, category FROM products WHERE featured = 1 LIMIT 5");
      if (products.length > 0) {
        productsContext = "\nProduits vedettes actuels :\n" + 
          products.map(p => `- ${p.name} (${p.price} FCFA) dans la catégorie ${p.category}`).join("\n");
      }
    } catch (e) {
      console.warn("Could not fetch products for context", e);
    }

    // --- CONSTRUCTION DU CONTEXTE TCTL ---
    const siteContext = `
      Tu es TCTL_ChatBot, l'assistant officiel multilingue du site TCTL (The Car & Tech Lifestyle).
      Tu dois répondre dans la langue utilisée par l'utilisateur (Français, Anglais, etc.).
      TCTL est un site d'e-commerce spécialisé dans :
      1. Pièces Auto (Freinage, Moteur, Suspension, Électricité, etc.).
      2. Lifestyle & Mode (Vêtements, maillots de sport).
      3. Tech & Informatique (Ordinateurs, périphériques).
      Les prix sont en FCFA (XAF). ${productsContext}
      Le ton doit être professionnel, serviable et enthousiaste.
      Réponds à la question suivante en te basant sur ces informations et sur tes recherches :
    `;



    // On combine le contexte avec le message de l'utilisateur pour Tavily
    const contextualQuery = `${siteContext}\nQuestion de l'utilisateur : ${message}`;
    
    const searchResponse = await tvly.search(contextualQuery, {
      searchDepth: "advanced",
      includeAnswer: true,
      maxResults: 5,
    });

    // Tavily retourne une réponse structurée avec un champ 'answer' si includeAnswer est true
    let answer = searchResponse.answer;
    
    if (!answer || answer.length < 10) {
      answer = "Désolé, je n'ai pas pu trouver d'informations précises sur ce sujet dans notre catalogue. N'hésitez pas à contacter notre support ou à parcourir nos catégories Pièces Auto, Tech ou Lifestyle.";
    }

    res.json({
      reply: answer,
      sources: searchResponse.results.map(r => ({
        title: r.title,
        url: r.url
      }))
    });
  } catch (error) {
    console.error("Erreur Chatbot:", error);
    res.status(500).json({ error: "Erreur lors de la communication avec le chatbot" });
  }
};

