# NEW GENERATION — Club sportif de football

Application web en **HTML, CSS, JavaScript et Python (FastAPI)**. Aucun Django.

## Organisation du projet

```text
NEW_GENERATION/
├── index.html              # À la racine : page d'accueil GitHub Pages
├── assets/
│   ├── style.css
│   └── app.js
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── uploads/            # Créé automatiquement pour les photos
├── .gitignore
└── README.md
```

## 1. Démarrer le serveur FastAPI sur ton ordinateur

Installe Python 3.10 ou plus récent. Ouvre VS Code dans le dossier `NEW_GENERATION`.

Dans le terminal :

### Windows
```bash
py -m venv venv
venv\\Scripts\\activate
pip install -r backend/requirements.txt
```

Définis un mot de passe administrateur avant le démarrage :

```powershell
$env:ADMIN_PASSWORD="TonMotDePasseFort"
$env:APP_SECRET="UneLongueCleSecreteAleatoire"
```

Puis lance le serveur :

```bash
uvicorn backend.main:app --reload
```

Le serveur API est disponible à `http://127.0.0.1:8000`.
La documentation interactive FastAPI est disponible à `http://127.0.0.1:8000/docs`.

Pour ouvrir le site, lance l'extension **Live Server** de VS Code depuis `index.html` (ou utilise un serveur statique local). L'application appelle par défaut `http://127.0.0.1:8000/api`.

> Le mot de passe par défaut du code est uniquement prévu pour le premier test local. En production, configure obligatoirement `ADMIN_PASSWORD` et `APP_SECRET` avec des valeurs longues et privées.

## 2. Publier le frontend sur GitHub Pages

1. Crée un dépôt GitHub.
2. Envoie `index.html` à la racine du dépôt, avec le dossier `assets`.
3. Dans GitHub : **Settings → Pages → Deploy from a branch → main → /(root)**.
4. Enregistre. GitHub Pages publiera le frontend.

**Important :** GitHub Pages ne fait pas tourner Python/FastAPI. Il faut déployer le dossier `backend` sur un hébergeur compatible Python qui fournit une URL HTTPS.

Après le déploiement du backend :
- Configure `ADMIN_PASSWORD` et `APP_SECRET` dans les variables d'environnement de l'hébergeur.
- Configure `FRONTEND_ORIGINS` avec l'adresse exacte de ton site GitHub Pages (sans `*`), par exemple `https://ton-compte.github.io`.
- Dans `assets/app.js`, remplace `http://127.0.0.1:8000/api` par `https://URL-DE-TON-API/api`.
- Redéploie le frontend.

## 3. Utiliser l'administration

Sur le site, clique sur **Administration** puis connecte-toi avec le mot de passe défini dans `ADMIN_PASSWORD`.

Depuis le tableau de bord, tu peux :
- ajouter un joueur et importer sa photo (JPG, PNG ou WEBP, maximum 5 Mo) ;
- publier une vidéo avec son lien YouTube ou une URL publique ;
- ajouter une séance d'entraînement avec son horaire et son contenu ;
- publier une communication ou un conseil pour les joueurs, les coachs ou les clubs partenaires ;
- supprimer les contenus.

Les joueurs, vidéos, séances et messages sont conservés dans une base SQLite du serveur. Les photos sont enregistrées dans `backend/uploads`.

## 4. WhatsApp

Le bouton de partage ouvre WhatsApp avec le lien du site. Chaque vidéo publiée dispose aussi de son propre lien de partage.

## 5. À savoir avant la mise en production

Cette version est une première base fonctionnelle. Pour une utilisation réelle par un club, il faudra notamment :
- activer HTTPS et conserver les fichiers SQLite / photos sur un stockage persistant ;
- faire des sauvegardes régulières ;
- ajouter des comptes individuels et des rôles si plusieurs coachs doivent administrer le site ;
- obtenir l'accord des joueurs (et des parents/tuteurs pour les mineurs) avant de publier leurs photos ou vidéos ;
- ajouter une vraie messagerie privée si les membres doivent échanger des messages confidentiels. L'espace actuel est un tableau de communications publiques publiées par l'administrateur.
