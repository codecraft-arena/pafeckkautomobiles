const db = require("../config/db");

// Base URL configuration from environment
const MONETBIL_API_BASE = process.env.MONETBIL_API_BASE || 'https://api.monetbil.com';
const MONETBIL_SERVICE_KEY = process.env.MONETBIL_SERVICE_KEY || 'j9XjZzkFqjeL5fk34e1RNq98thRRwvYf';
const PUBLIC_URL = process.env.PUBLIC_URL || 'http://localhost:5000';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Check if we should use sandbox/mock mode
// We use sandbox mode if the service key is the default test key or if explicitly configured
const isSandbox = MONETBIL_SERVICE_KEY === 'j9XjZzkFqjeL5fk34e1RNq98thRRwvYf' || process.env.NODE_ENV !== 'production';

/**
 * 1. Checkout via Monetbil Widget v2.1
 * POST /api/payment/checkout-widget
 */
exports.checkoutWidget = async (req, res) => {
  try {
    const { orderId } = req.body;
    const userId = req.user.id;

    if (!orderId) {
      return res.status(400).json({ error: "L'identifiant de la commande est requis." });
    }

    // Récupérer la commande
    const [orders] = await db.query("SELECT * FROM orders WHERE id = ? AND user_id = ?", [orderId, userId]);
    if (orders.length === 0) {
      return res.status(404).json({ error: "Commande non trouvée." });
    }

    const order = orders[0];
    if (order.status === 'validee') {
      return res.status(400).json({ error: "Cette commande a déjà été payée." });
    }

    // Récupérer les informations utilisateur
    const [users] = await db.query("SELECT * FROM users WHERE id = ?", [userId]);
    const user = users[0];

    // Générer une référence de transaction unique
    const paymentId = 'MB-' + Date.now() + '-' + orderId;

    // Enregistrer le paymentId temporaire et la méthode dans la commande
    await db.query(
      "UPDATE orders SET payment_id = ?, payment_method = 'monetbil_widget' WHERE id = ?",
      [paymentId, orderId]
    );

    const amount = parseFloat(order.total_amount);

    if (isSandbox) {
      console.log(`[MONETBIL SANDBOX] Initialisation du widget pour la commande #${orderId} (${amount} FCFA)`);
      // Générer une URL vers notre page de paiement simulée
      const mockPaymentUrl = `${PUBLIC_URL}/api/payment/sandbox?paymentId=${paymentId}&amount=${amount}&orderId=${orderId}`;
      return res.json({
        success: true,
        payment_url: mockPaymentUrl,
        sandbox: true
      });
    }

    // Appel à la véritable API Monetbil Widget v2.1
    const widgetUrl = `${MONETBIL_API_BASE}/widget/v2.1/${MONETBIL_SERVICE_KEY}`;
    
    const payload = {
      amount: amount,
      currency: "XAF",
      country: "CM",
      payment_ref: paymentId,
      user: userId,
      email: user.email,
      first_name: user.name.split(' ')[0] || '',
      last_name: user.name.split(' ').slice(1).join(' ') || '',
      return_url: `${FRONTEND_URL}/mon-compte?payment_ref=${paymentId}`,
      notify_url: `${PUBLIC_URL}/api/payment/notification`
    };

    const response = await fetch(widgetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (data.success || data.payment_url) {
      // Mettre à jour l'order avec l'URL de paiement réelle si retournée
      return res.json({
        success: true,
        payment_url: data.payment_url
      });
    } else {
      console.error("Monetbil Widget Error:", data);
      return res.status(500).json({ error: "Erreur lors de la génération du lien de paiement Monetbil." });
    }

  } catch (error) {
    console.error("Widget checkout error:", error);
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
};

/**
 * 2. Checkout via Monetbil Direct API v1 (Paiement Direct dans le panier)
 * POST /api/payment/checkout-direct
 */
exports.checkoutDirect = async (req, res) => {
  try {
    const { orderId, phonenumber } = req.body;
    const userId = req.user.id;

    if (!orderId || !phonenumber) {
      return res.status(400).json({ error: "L'identifiant de la commande et le numéro de téléphone sont requis." });
    }

    // Valider le format du numéro (ex: Cameroun doit commencer par 237 ou avoir 9 chiffres)
    let cleanPhone = phonenumber.replace(/[\s+]/g, '');
    if (cleanPhone.length === 9) {
      cleanPhone = '237' + cleanPhone; // ajouter l'indicatif Cameroun par défaut
    }

    if (!cleanPhone.startsWith('237') || cleanPhone.length !== 12) {
      return res.status(400).json({ error: "Format de numéro invalide. Utilisez un numéro camerounais valide (ex: 2376xxxxxxxx)." });
    }

    // Déterminer l'opérateur basé sur le préfixe
    const prefix = cleanPhone.slice(3, 5); // les deux chiffres après 237 (ex: 23767... -> 67)
    let operator = '';
    const mtnPrefixes = ['67', '650', '651', '652', '653', '654', '680', '681', '682', '683', '684', '69', '655', '656', '657', '658', '659', '685', '686', '687', '688', '689'];
    // Orange prefixes include 69, 655-659, but also 69... Let's use simple match or check operators list
    // In Cameroon: 67, 68, 650-654 is MTN. 69, 655-659 is Orange. Express Union is EU.
    const cleanPrefix = cleanPhone.slice(3); // 9 digits part starting with 6...
    const firstDigit = cleanPrefix[0];
    const secondDigit = cleanPrefix[1];
    const firstTwo = cleanPrefix.slice(0, 2);
    const firstThree = cleanPrefix.slice(0, 3);

    if (mtnPrefixes.includes(firstTwo) || mtnPrefixes.includes(firstThree)) {
      operator = 'CM_MTNMOBILEMONEY';
    } else {
      operator = 'CM_ORANGEMONEY'; // Default fallback to Orange
    }

    // Récupérer la commande
    const [orders] = await db.query("SELECT * FROM orders WHERE id = ? AND user_id = ?", [orderId, userId]);
    if (orders.length === 0) {
      return res.status(404).json({ error: "Commande non trouvée." });
    }

    const order = orders[0];
    if (order.status === 'validee') {
      return res.status(400).json({ error: "Cette commande a déjà été payée." });
    }

    const amount = parseFloat(order.total_amount);
    const paymentId = 'MB-DIR-' + Date.now() + '-' + orderId;

    // Enregistrer le paymentId et la méthode
    await db.query(
      "UPDATE orders SET payment_id = ?, payment_method = ? WHERE id = ?",
      [paymentId, operator, orderId]
    );

    if (isSandbox) {
      console.log(`[MONETBIL SANDBOX] Paiement Direct simulé pour la commande #${orderId} (${amount} FCFA) vers le numéro ${cleanPhone}`);
      
      // En mode sandbox, on simule une réponse de placePayment acceptée
      const ussdCode = operator === 'CM_MTNMOBILEMONEY' ? '*126*1#' : '#150#';
      const channelName = operator === 'CM_MTNMOBILEMONEY' ? 'MTN Mobile Money' : 'Orange Money';

      // On déclenche automatiquement la validation après 5 secondes en arrière-plan pour le test
      setTimeout(async () => {
        try {
          console.log(`[MONETBIL SANDBOX] Auto-validation de la transaction directe ${paymentId}`);
          await db.query(
            "UPDATE orders SET status = 'validee' WHERE payment_id = ?",
            [paymentId]
          );
        } catch (e) {
          console.error("Sandbox auto-validation error:", e);
        }
      }, 5000);

      return res.json({
        status: "REQUEST_ACCEPTED",
        message: "payment pending",
        channel_ussd: ussdCode,
        channel_name: channelName,
        channel: operator,
        paymentId: paymentId,
        sandbox: true
      });
    }

    // Appel à la véritable API de paiement Direct v1
    const directApiUrl = `${MONETBIL_API_BASE}/payment/v1/placePayment`;

    const payload = {
      service: MONETBIL_SERVICE_KEY,
      phonenumber: cleanPhone,
      amount: amount,
      currency: "XAF",
      country: "CM",
      operator: operator,
      payment_ref: paymentId,
      notify_url: `${PUBLIC_URL}/api/payment/notification`
    };

    const response = await fetch(directApiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    return res.json(data);

  } catch (error) {
    console.error("Direct checkout error:", error);
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
};

/**
 * 3. Webhook de Notification Monetbil (Appelé de manière asynchrone par Monetbil)
 * POST /api/payment/notification
 */
exports.handleNotification = async (req, res) => {
  try {
    // Les paramètres peuvent être envoyés en POST body ou query params selon la config de Monetbil
    const params = { ...req.query, ...req.body };
    console.log("[MONETBIL WEBHOOK] Notification reçue:", params);

    const paymentId = params.paymentId || params.payment_id || params.transaction_uuid;
    const status = parseInt(params.status);
    const paymentRef = params.payment_ref;

    if (!paymentId) {
      return res.status(400).send("paymentId manquant");
    }

    // Trouver la commande associée au paymentId ou paymentRef
    let order = null;
    if (paymentId) {
      const [rows] = await db.query("SELECT * FROM orders WHERE payment_id = ?", [paymentId]);
      if (rows.length > 0) order = rows[0];
    }
    
    if (!order && paymentRef) {
      // Essayer de chercher par référence de paiement (qui contient orderId à la fin)
      const [rows] = await db.query("SELECT * FROM orders WHERE payment_id = ?", [paymentRef]);
      if (rows.length > 0) order = rows[0];
    }

    if (!order) {
      console.warn(`[MONETBIL WEBHOOK] Aucune commande trouvée pour la transaction ${paymentId}`);
      return res.status(404).send("Commande non trouvée");
    }

    // Statuts Monetbil : 1 = Succès, 0 = Échec, -1 = Annulé
    if (status === 1) {
      console.log(`[MONETBIL WEBHOOK] Commande #${order.id} PAYÉE avec succès !`);
      await db.query("UPDATE orders SET status = 'validee' WHERE id = ?", [order.id]);
    } else if (status === 0 || status === -1) {
      console.log(`[MONETBIL WEBHOOK] Commande #${order.id} ÉCHOUÉE/ANNULÉE (Status: ${status})`);
      await db.query("UPDATE orders SET status = 'annulee' WHERE id = ?", [order.id]);
    } else {
      console.log(`[MONETBIL WEBHOOK] Statut de transaction ignoré : ${status}`);
    }

    // Toujours répondre avec HTTP 200 à Monetbil pour acquitter la réception
    res.status(200).send("OK");

  } catch (error) {
    console.error("Webhook error:", error);
    res.status(500).send("Erreur interne");
  }
};

/**
 * 4. Interroger manuellement le statut d'un paiement (Utile pour le polling du frontend)
 * GET /api/payment/status/:paymentId
 */
exports.checkStatus = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const userId = req.user.id;

    // Trouver la commande dans la DB
    const [orders] = await db.query("SELECT * FROM orders WHERE payment_id = ? AND user_id = ?", [paymentId, userId]);
    if (orders.length === 0) {
      return res.status(404).json({ error: "Commande non trouvée." });
    }

    const order = orders[0];

    // Si la commande est déjà marquée comme validée dans notre DB, pas besoin d'appeler Monetbil
    if (order.status === 'validee') {
      return res.json({ status: 'SUCCESS', orderStatus: 'validee' });
    }
    if (order.status === 'annulee') {
      return res.json({ status: 'FAILED', orderStatus: 'annulee' });
    }

    // Si c'est en sandbox, on simule l'état en retournant le statut actuel en DB
    if (isSandbox) {
      return res.json({
        status: order.status === 'validee' ? 'SUCCESS' : (order.status === 'annulee' ? 'FAILED' : 'PENDING'),
        orderStatus: order.status,
        sandbox: true
      });
    }

    // Appel à checkPayment de Monetbil
    const checkUrl = `${MONETBIL_API_BASE}/payment/v1/checkPayment`;
    
    // checkPayment attend un format form-urlencoded selon le PHP-cUrl du PDF :
    // http_build_query($data, '', '&')
    const formData = new URLSearchParams();
    formData.append('paymentId', paymentId);

    const response = await fetch(checkUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString()
    });

    const data = await response.json();

    if (data.transaction) {
      const monetbilStatus = parseInt(data.transaction.status);
      let newStatus = order.status;

      if (monetbilStatus === 1) {
        newStatus = 'validee';
        await db.query("UPDATE orders SET status = 'validee' WHERE id = ?", [order.id]);
      } else if (monetbilStatus === 0 || monetbilStatus === -1) {
        newStatus = 'annulee';
        await db.query("UPDATE orders SET status = 'annulee' WHERE id = ?", [order.id]);
      }

      return res.json({
        status: monetbilStatus === 1 ? 'SUCCESS' : (monetbilStatus === 0 || monetbilStatus === -1 ? 'FAILED' : 'PENDING'),
        orderStatus: newStatus,
        transaction: data.transaction
      });
    }

    return res.json({
      status: 'PENDING',
      orderStatus: order.status,
      message: data.message || "Paiement en cours"
    });

  } catch (error) {
    console.error("Check status error:", error);
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
};

/**
 * 5. Page de Sandbox de paiement simulé (pour tester le widget en local)
 * GET /api/payment/sandbox
 */
exports.renderSandbox = (req, res) => {
  const { paymentId, amount, orderId } = req.query;

  res.send(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <title>Monetbil Sandbox - Simulation de Paiement</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          background: #121824;
          color: #e2e8f0;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          margin: 0;
        }
        .card {
          background: #1e293b;
          border-radius: 12px;
          padding: 32px;
          max-width: 450px;
          width: 100%;
          box-shadow: 0 10px 25px rgba(0,0,0,0.5);
          border: 1px solid #334155;
          text-align: center;
        }
        .logo {
          font-size: 28px;
          font-weight: bold;
          color: #38bdf8;
          margin-bottom: 20px;
        }
        .badge {
          background: #0f766e;
          color: #2dd4bf;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: bold;
          display: inline-block;
          margin-bottom: 24px;
        }
        .details {
          background: #0f172a;
          padding: 16px;
          border-radius: 8px;
          text-align: left;
          margin-bottom: 24px;
          font-size: 14px;
        }
        .details div {
          margin-bottom: 8px;
          display: flex;
          justify-content: space-between;
        }
        .details div span:first-child {
          color: #94a3b8;
        }
        .btn {
          display: block;
          width: 100%;
          padding: 12px;
          border: none;
          border-radius: 6px;
          font-size: 16px;
          font-weight: bold;
          cursor: pointer;
          margin-bottom: 12px;
          transition: all 0.2s;
        }
        .btn-success {
          background: #10b981;
          color: white;
        }
        .btn-success:hover {
          background: #059669;
        }
        .btn-danger {
          background: #ef4444;
          color: white;
        }
        .btn-danger:hover {
          background: #dc2626;
        }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="logo">Monetbil <span style="color:white">Pay</span></div>
        <div class="badge">SANDBOX SIMULATEUR</div>
        
        <p>Vous simulez un paiement mobile money pour <strong>TCTL E-Commerce</strong>.</p>
        
        <div class="details">
          <div><span>Commande ID :</span><span>#${orderId}</span></div>
          <div><span>Référence de paiement :</span><span style="font-family:monospace">${paymentId}</span></div>
          <div><span>Montant à payer :</span><strong style="color: #38bdf8">${amount} FCFA</strong></div>
          <div><span>Pays :</span><span>Cameroun (CM)</span></div>
        </div>

        <button class="btn btn-success" onclick="completePayment(1)">Simuler Paiement Réussi</button>
        <button class="btn btn-danger" onclick="completePayment(0)">Simuler Échec / Annulation</button>
      </div>

      <script>
        async function completePayment(status) {
          try {
            // Appeler directement le webhook sur notre serveur pour mettre à jour la commande
            const res = await fetch('/api/payment/notification', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                paymentId: '${paymentId}',
                status: status,
                payment_ref: '${paymentId}',
                amount: '${amount}'
              })
            });
            
            // Rediriger le client vers le site principal comme le ferait Monetbil
            window.location.href = '${FRONTEND_URL}/mon-compte?payment_ref=${paymentId}';
          } catch (e) {
            alert("Erreur lors de la simulation : " + e.message);
          }
        }
      </script>
    </body>
    </html>
  `);
};
