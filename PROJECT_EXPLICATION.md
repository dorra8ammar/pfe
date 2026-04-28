# SEOmind - Explication du projet

## 1. Objectif du projet

SEOmind est une application web de dashboard SEO qui permet a un utilisateur de :

- creer un compte et se connecter avec email/mot de passe ou Google ;
- connecter son compte Google Analytics / Search Console ;
- ajouter un site web lie a une propriete Google Analytics ;
- consulter les donnees de trafic, mots-cles, pages les plus consultees et score SEO ;
- recevoir des recommandations SEO et opportunites IA ;
- generer des corrections SEO simples ;
- connecter GitHub pour creer une branche et une Pull Request avec une correction.

Le projet est separe en deux parties :

- `seo_dashboard_backend` : API Django REST.
- `seo_dashboard_frontend` : interface React/Vite.

## 2. Architecture generale

### Backend

Le backend est base sur Django, Django REST Framework et JWT.

Fichiers principaux :

- `config/settings.py` : configuration Django, CORS, JWT, Google OAuth, GitHub OAuth, email.
- `config/urls.py` : routes principales.
- `accounts/views.py` : inscription, connexion, Google login, reset password, gestion admin.
- `analytics_app/views.py` : Google Analytics, Search Console, sites, recommandations, exports, score SEO.
- `analytics_app/ga_utils.py` : fonctions utilitaires Google Analytics.
- `analytics_app/views_github.py` : connexion GitHub, repos, branches, creation PR.
- `analytics_app/models.py` : modeles Website, Analysis, SEORecommendation, GitHubToken.
- `analytics_app/export_utils.py` : exports CSV/PDF.

### Frontend

Le frontend est base sur React, React Router, Axios, Recharts et react-hot-toast.

Fichiers principaux :

- `src/App.jsx` : routes de l'application.
- `src/services/api.js` : client Axios avec refresh JWT.
- `src/pages/Home.jsx` : page d'accueil.
- `src/pages/Login.jsx` : connexion email/password et Google.
- `src/pages/Register.jsx` : inscription.
- `src/pages/Dashboard.jsx` : dashboard principal Google Analytics/Search Console.
- `src/pages/AIRecommendations.jsx` : recommandations IA du site selectionne.
- `src/components/SEORecommendations.jsx` : generation de corrections et integration GitHub.
- `src/components/Navbar.jsx` : navigation, theme, statut admin.
- `src/context/ThemeContext.jsx`, `themeContext.js`, `useTheme.js` : gestion du theme.

## 3. Flux utilisateur principal

1. L'utilisateur cree un compte via `/register`.
2. Le compte est cree en `is_active=False`.
3. Un super admin active le compte depuis `/admin/users`.
4. L'utilisateur se connecte via `/login`.
5. Le frontend stocke `access` et `refresh` dans `localStorage`.
6. Dans `/dashboard`, l'utilisateur clique sur `Connecter Google`.
7. Le backend lance le OAuth Google avec les scopes :
   - Google Analytics readonly ;
   - Search Console readonly.
8. Apres callback Google, le backend sauvegarde les tokens Google.
9. L'utilisateur charge les proprietes Google Analytics.
10. Il ajoute un site avec URL, nom et propriete GA.
11. Il selectionne un site une seule fois dans le dashboard.
12. Le dashboard charge :
   - trafic Analytics ;
   - mots-cles Search Console ;
   - pages les plus consultees ;
   - trafic organique ;
   - score SEO global.
13. La page `IA SEO` lit automatiquement le site selectionne depuis `localStorage`.

## 4. Methodes backend importantes

### `accounts/views.py`

- `RegisterView` : cree un utilisateur inactif en attente d'activation admin.
- `CustomTokenObtainPairView` : refuse la connexion si le compte est inactif.
- `google_auth` : valide le token Google Identity frontend et genere des tokens JWT.
- `forgot_password` : envoie un lien de reset password.
- `reset_password_confirm` : valide uid/token puis remplace le mot de passe.
- `get_user_role` : retourne les infos du user courant.
- `admin_get_users` : liste les utilisateurs, super admin uniquement.
- `admin_create_user` : cree un utilisateur depuis l'admin.
- `admin_update_user` : active/desactive un utilisateur.
- `admin_delete_user` : supprime un utilisateur.
- `admin_get_stats` : stats admin globales.
- `admin_toggle_user_status` : autre endpoint pour activer/desactiver.

### `analytics_app/views.py`

- `normalize_site_url` : normalise une URL avec protocole et `/`.
- `build_google_credentials` : construit les credentials Google et rafraichit le token expire.
- `safe_build_service` : construit un service Google API.
- `build_simulated_search_console_data` : genere des mots-cles simules si Search Console ne retourne rien.
- `WebsiteCreateView` : ajoute un site.
- `WebsiteListView` : liste les sites du user.
- `WebsiteDeleteView` : supprime un site.
- `google_analytics_login` : cree l'URL OAuth Google.
- `google_analytics_callback` : echange le code OAuth contre les tokens Google.
- `list_ga_properties` : liste les proprietes Google Analytics.
- `get_ga_data` : retourne les donnees de trafic GA.
- `verify_ga_property_url` : verifie que l'URL correspond a la propriete GA.
- `get_search_console_data` : retourne les mots-cles Search Console ou des donnees simulees.
- `get_top_pages` : retourne les pages les plus consultees depuis GA.
- `get_organic_traffic` : retourne les utilisateurs issus du trafic organique.
- `get_traffic_trend` : retourne une tendance de trafic.
- `get_seo_recommendations_api` : prepare les donnees GA/GSC/top pages et genere des recommandations.
- `auto_fix_recommendation` : genere une correction technique simple selon la recommandation.
- `export_seo_csv` : export CSV Search Console.
- `export_analytics_csv` : export CSV Analytics.
- `export_full_pdf` : export PDF complet.
- `analyze_site_seo` : audit SEO avance.
- `semantic_analysis` : analyse semantique du contenu.
- `get_seo_score` : calcule un score global et des sous-scores.
- `get_analysis_history` : historique des analyses.
- `get_seo_opportunities` : opportunites SEO depuis GSC et top pages.

### `analytics_app/ga_utils.py`

- `_get_credentials` : recupere et rafraichit les credentials Google.
- `_parse_dates` : transforme les dates en format `YYYY-MM-DD`.
- `fetch_top_pages` : appelle GA4 pour les pages les plus vues.
- `fetch_organic_traffic` : appelle GA4 pour le trafic organic search.
- `fetch_traffic_trend` : appelle GA4 pour une tendance de trafic.

### `analytics_app/views_github.py`

- `github_login` : lance OAuth GitHub.
- `github_callback` : stocke le token GitHub.
- `github_repos` : liste les repos de l'utilisateur.
- `github_branches` : liste les branches d'un repo.
- `github_get_file` : lit un fichier GitHub.
- `github_create_branch_and_pr` : cree une branche, modifie le fichier et ouvre une Pull Request.
- `apply_generic_fix` : applique une correction HTML simple selon le type de correction.

## 5. Methodes frontend importantes

### `src/services/api.js`

- Cree une instance Axios.
- Lit `VITE_API_BASE_URL` ou utilise `http://127.0.0.1:8000/api`.
- Ajoute automatiquement le JWT `access`.
- En cas de `401`, tente un refresh avec `refresh`.
- Redirige vers `/login` si la session est expiree.

### `Dashboard.jsx`

- `fetchSites` : charge les sites de l'utilisateur.
- `fetchProperties` : charge les proprietes GA.
- `handleGoogleConnect` : lance la connexion Google.
- `handleAddSite` : verifie et ajoute un site.
- `handleSiteSelect` : selectionne un site, sauvegarde la selection et charge les donnees.
- `fetchGAData` : charge utilisateurs, sessions, vues.
- `fetchSearchConsole` : charge les mots-cles.
- `fetchTopPages` : charge les pages les plus consultees.
- `fetchOrganicTraffic` : charge le trafic organique.
- `fetchSEOScore` : charge le score SEO.
- `handlePeriodChange` : recharge les donnees selon la periode.
- `handleExport` : telecharge CSV/PDF.

### `AIRecommendations.jsx`

- Lit le site selectionne dans le dashboard.
- Charge le resume IA, le score SEO et les opportunites.
- Affiche les recommandations uniquement pour le site actif.

### `SEORecommendations.jsx`

- Charge les recommandations SEO.
- Appelle le backend pour generer une correction automatique.
- Permet de copier une correction.
- Permet de connecter GitHub, choisir repo/branche/fichier et creer une Pull Request.

### `Navbar.jsx`

- Affiche les liens selon l'etat connecte/non connecte.
- Verifie si l'utilisateur est super admin.
- Gere le logout.
- Permet de changer le theme.

## 6. Simulation pour site recent

Quand Search Console ne retourne aucune ligne, le backend appelle `build_simulated_search_console_data`.

Avant, la simulation etait orientee salle de sport. Elle est maintenant plus generale :

- fitness ;
- restaurant ;
- hotel ;
- e-commerce ;
- sante ;
- education ;
- immobilier ;
- agence digitale ;
- general.

La simulation garde toujours :

- `keyword`
- `clicks`
- `impressions`
- `ctr`
- `position`
- `is_simulated: True`

Le dashboard affiche un bandeau pour prevenir que ces donnees sont simulees.

Important : les pages les plus consultees ne sont pas simulees. Elles viennent de Google Analytics. Pour un site tres recent, il est normal que cette section reste vide si GA n'a pas encore de vues.

## 7. Bugs trouves et corrections appliquees

### Bug 1 - ESLint Fast Refresh

Probleme : `ThemeContext.jsx` exportait a la fois un composant et un hook.

Correction :

- creation de `src/context/themeContext.js` ;
- creation de `src/context/useTheme.js` ;
- `ThemeContext.jsx` garde uniquement `ThemeProvider` ;
- `Navbar.jsx` importe maintenant `useTheme` depuis `useTheme.js`.

### Bug 2 - URL API codee en dur

Probleme : `src/services/api.js` utilisait `http://127.0.0.1:8000/api` directement.

Correction :

- ajout de `VITE_API_BASE_URL` avec fallback local ;
- le refresh token utilise la meme base URL.

### Bug 3 - URLs frontend codees en dur dans le backend

Probleme : certains redirects utilisaient `http://localhost:5173`.

Correction :

- utilisation de `settings.FRONTEND_URL` dans le callback Google Analytics ;
- utilisation de `settings.FRONTEND_URL` pour le lien reset password dans `analytics_app/views.py`.

### Bug 4 - Pages les plus consultees filtrees trop agressivement

Probleme : le frontend supprimait la page `/` et dedoublonnait uniquement par titre.

Correction :

- conservation de `/` ;
- dedoublonnage par `path + title` ;
- conversion securisee de `views` en nombre.

### Bug 5 - Token Google Analytics expire

Probleme : `ga_utils.py` utilisait seulement l'access token.

Correction :

- ajout du refresh token ;
- refresh automatique si le token Google expire.

## 8. Validations lancees

Commandes executees :

- `npm.cmd run build` : OK.
- `npm.cmd run lint` : OK avec warnings seulement.
- `python manage.py check` : OK.
- `python -m compileall analytics_app accounts config` : OK.
- `python manage.py test` : OK mais aucun test n'existe encore.

Warnings restants :

- dependances manquantes dans quelques hooks React :
  - `SEORecommendations.jsx`
  - `AIRecommendations.jsx`
  - `Dashboard.jsx`
  - `Login.jsx`

Ces warnings ne bloquent pas le build, mais il faut les traiter pour eviter des effets React instables.

## 9. Recommandations d'amelioration pour le dashboard

### Priorite haute

1. Ajouter un etat d'erreur visible pour chaque bloc.
   - Aujourd'hui certaines erreurs sont seulement dans `console.error`.
   - Exemple : afficher "Impossible de charger Google Analytics" dans la carte concernee.

2. Separer les loaders.
   - `loading` est partage entre GA et Search Console.
   - Il vaut mieux avoir `loadingGa`, `loadingSearchConsole`, `loadingTopPages`, `loadingSeoScore`.

3. Ajouter un bouton "Actualiser les donnees".
   - Utile apres connexion Google ou changement de propriete.

4. Ajouter une indication "site selectionne".
   - Afficher une petite carte avec nom du site, URL, propriete GA active.

5. Ajouter des tests backend.
   - Tests pour auth, sites, simulation, score SEO, exports.

### Priorite moyenne

1. Ajouter une page "Details du site".
   - Historique des scores.
   - Derniere analyse.
   - Statut Google Analytics / Search Console.

2. Mettre en cache les appels IA/recommandations.
   - Eviter de regenerer toutes les corrections a chaque ouverture.

3. Ameliorer la detection du secteur pour la simulation.
   - Lire le titre HTML du site.
   - Extraire meta description.
   - Puis choisir les mots-cles simules.

4. Ajouter pagination et recherche dans l'admin.
   - Utile si beaucoup d'utilisateurs.

5. Remplacer les `alert()` par des toasts.
   - Interface plus coherente.

### Priorite basse

1. Code splitting frontend.
   - Vite signale un bundle de plus de 500 kB.
   - Charger admin, dashboard, IA et demo en lazy loading.

2. Nettoyer les textes encodes bizarrement.
   - Certains fichiers affichent `Ã©`, `â€™`, etc. dans les sources.
   - Il faut uniformiser en UTF-8.

3. Centraliser les styles.
   - Beaucoup de styles inline.
   - Un design system simple reduirait la duplication.

## 10. Variables d'environnement importantes

### Backend

- `SECRET_KEY`
- `DEBUG`
- `ALLOWED_HOSTS`
- `FRONTEND_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `GOOGLE_WEB_CLIENT_ID`
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `GITHUB_REDIRECT_URI`
- `EMAIL_HOST_USER`
- `EMAIL_HOST_PASSWORD`

### Frontend

- `VITE_API_BASE_URL`
- `VITE_GOOGLE_CLIENT_ID`

## 11. Limites actuelles

- Aucun test automatique reel n'est encore ecrit.
- Les donnees Search Console peuvent etre simulees si le site est recent.
- Les pages les plus consultees ne sont pas simulees.
- Les recommandations IA sont generees de facon locale/regles simples, pas par un vrai LLM.
- L'application utilise SQLite en developpement.
- Les tokens Google/GitHub sont stockes en base, mais il faudrait chiffrer ces tokens en production.

## 12. Resume technique court

SEOmind connecte un utilisateur a Google, lui permet de choisir un site depuis le dashboard, recupere les donnees GA/GSC, calcule un score SEO, affiche des opportunites et genere des recommandations. Si Search Console ne contient pas encore de donnees, le systeme genere des mots-cles simules adaptes au type du site. Une integration GitHub permet de transformer une correction SEO en Pull Request.
