# Guide de Déploiement - PAFECKK Automobiles

## Architecture
- **Frontend** : Netlify (React + Vite)
- **Backend** : Railway (Node.js + Express)
- **Base de données** : Railway (MySQL)

## État actuel de la configuration

### ✅ Points vérifiés et configurés

#### 1. Configuration CORS (Backend)
- Fichier : `backend/server.js`
- CORS configuré avec `ALLOWED_ORIGINS` depuis les variables d'environnement
- Supporte les credentials (cookies, headers d'authentification)

#### 2. Variables d'environnement Backend
- Fichier : `backend/.env`
- MySQL configuré avec les variables Railway (MYSQLHOST, MYSQLUSER, MYSQLPASSWORD, MYSQL_DATABASE, MYSQL_PORT)
- JWT_SECRET configuré
- Google OAuth configuré
- FRONTEND_URL et BACKEND_URL configurés

#### 3. Configuration Frontend API
- Fichier : `src/services/api.js`
- Utilise `VITE_API_URL` pour toutes les requêtes API
- Fallback sur `http://localhost:5000/api` en développement
- Tous les composants utilisent cette variable de manière cohérente

#### 4. Connexion MySQL
- Fichier : `backend/config/db.js`
- Supporte les variables Railway (MYSQLHOST, MYSQLUSER, etc.)
- Supporte les variables locales (DB_HOST, DB_USER, etc.)
- Timeout augmenté à 10 secondes pour Railway
- Fallback sur mockStore en cas d'échec de connexion

#### 5. Configuration Netlify
- Fichier : `netlify.toml` créé
- Build command : `npm run build`
- Publish directory : `dist`
- Redirects SPA configurés
- Headers de sécurité configurés

## ⚠️ Actions requises avant déploiement

### 1. Déployer le Backend sur Railway

1. Connectez-vous à Railway
2. Créez un nouveau projet
3. Connectez votre repository GitHub
4. Railway détectera automatiquement le projet Node.js
5. Configurez les variables d'environnement dans Railway :
   - `MYSQLHOST`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQL_DATABASE`, `MYSQL_PORT` (Railway les fournit automatiquement pour MySQL)
   - `JWT_SECRET` (utilisez une valeur sécurisée)
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`
   - `FRONTEND_URL` (à mettre à jour après déploiement Netlify)
   - `BACKEND_URL` (Railway fournit l'URL automatiquement)
   - `ALLOWED_ORIGINS` (à mettre à jour avec le domaine Netlify)

6. Déployez - Railway fournira une URL publique HTTPS

### 2. Déployer le Frontend sur Netlify

1. Connectez-vous à Netlify
2. Créez un nouveau site depuis votre repository GitHub
3. Configurez les variables d'environnement dans Netlify :
   - `VITE_API_URL` = URL du backend Railway (ex: `https://votre-backend.railway.app/api`)

4. Déployez - Netlify fournira un domaine (ex: `votre-site.netlify.app`)

### 3. Mettre à jour les CORS

Une fois le domaine Netlify obtenu :

1. Dans Railway, mettez à jour la variable `ALLOWED_ORIGINS` :
   ```
   https://votre-site.netlify.app,https://pafeckkautomobiles.fouane.gsi2026.com,http://localhost:5173
   ```

2. Dans Railway, mettez à jour la variable `FRONTEND_URL` :
   ```
   https://votre-site.netlify.app
   ```

3. Redéployez le backend Railway pour appliquer les changements

## Communication Frontend ↔ Backend

### Comment ça fonctionne

1. **Frontend (Netlify)** fait des requêtes HTTP vers l'URL du backend (Railway)
2. **Backend (Railway)** reçoit les requêtes et vérifie les headers CORS
3. Si l'origine est autorisée (dans ALLOWED_ORIGINS), le backend traite la requête
4. **Backend** se connecte à **MySQL** (interne à Railway) pour les données
5. **Backend** renvoie la réponse au **frontend**

### Points clés

- ✅ Railway fournit automatiquement une URL HTTPS publique
- ✅ Netlify supporte les variables d'environnement (VITE_API_URL)
- ✅ CORS configuré pour autoriser les origines Netlify
- ✅ Frontend utilise fetch avec l'URL du backend
- ✅ MySQL reste interne à Railway (le backend s'y connecte localement)

## Variables d'environnement requises

### Backend (Railway)
```
NODE_ENV=production
PORT=5000
MYSQLHOST=mysql.railway.internal
MYSQLUSER=root
MYSQLPASSWORD= votre_password
MYSQL_DATABASE=railway
MYSQL_PORT=3306
JWT_SECRET= votre_secret_jwt
GOOGLE_CLIENT_ID= votre_client_id
GOOGLE_CLIENT_SECRET= votre_client_secret
GOOGLE_CALLBACK_URL= https://votre-backend.railway.app/api/auth/google/callback
FRONTEND_URL= https://votre-site.netlify.app
BACKEND_URL= https://votre-backend.railway.app
ALLOWED_ORIGINS= https://votre-site.netlify.app,https://pafeckkautomobiles.fouane.gsi2026.com,http://localhost:5173
MONETBIL_SERVICE_KEY= votre_service_key
```

### Frontend (Netlify)
```
VITE_API_URL= https://votre-backend.railway.app/api
```

## Vérification post-déploiement

1. Testez l'URL du backend : `https://votre-backend.railway.app/api` (doit retourner un message JSON)
2. Testez l'URL du frontend : `https://votre-site.netlify.app`
3. Vérifiez la console du navigateur pour les erreurs CORS
4. Testez l'authentification (login/register)
5. Testez les requêtes API (produits, panier, etc.)
