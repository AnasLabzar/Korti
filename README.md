# Salon Salman: app Android + iPhone + site

Had dossier fih kolchi: l'app (file d'attente, carte fidélité, espace coiffeur, écran TV), projet Android, projet iPhone, notifications push, logo o charte graphique.

## Chno kayn f dossier

| Dossier / fichier | Achno huwa |
|---|---|
| `www/` | L'application (site + app installable). `index.html` huwa l'app kamla. |
| `www/confidentialite.html` | Politique de confidentialité (Play Store o App Store kaytlboha). 3mmr les cases sfer. |
| `android/` | Projet Android Studio (Play Store / APK). |
| `ios/` | Projet Xcode (App Store / TestFlight). |
| `functions/` | Cloud Functions: notifications push "C'est votre tour". |
| `firestore.rules` | Règles de sécurité Firebase. |
| `firebase.json`, `.firebaserc` | Config bach tdir deploy b commande wa7da. |
| `.github/workflows/android-apk.yml` | GitHub kaybni lik l'APK Android fabor. |
| `brand/` | Logos SVG o PNG (horizontal, vertical, emblème, blanc). |
| `store/` | Icônes o image l Play Store / App Store. |
| `assets/` | Sources dyal les icônes o splash (`npm run icons` kay3awd ygénérihom). |

## 3 tri9at bach l'app twsl l telephone

| Tri9a | Prix | Notifications ila telephone msddod | Wa9t |
|---|---|---|---|
| **1. App installable mn lien** (Android + iPhone) | Fabor | Android: m7douda · iPhone: la | Lyoum |
| **2. APK Android** (installation directe) | Fabor | Ah (m3a étape 5) | Lyoum |
| **3. Play Store + App Store** | 25 $ Google (mrra wa7da) + 99 $/3am Apple | Ah (m3a étape 5) | 1 ta 2 simanat (review) |

Bda b 1 o 2, o mn b3d douz l 3.

---

## Jdid f v3

| Partie | Chno kaydir |
|---|---|
| **Site dyal salon** (`#accueil`) | Page d'accueil: devanture illustrée, file en direct, tarifs, programme fidélité, adresse, horaires, Instagram, avis Google. |
| **Carte fidélité** (`#carte`) | Carte kat9leb: l9eddam tampons + palier, lour QR code o numéro membre. 5 designs (Réglages → Design de la carte). |
| **Caisse** (onglet Caisse) | Scanner QR dyal carte b caméra (ola photo), ola 9lleb b smiya / téléphone / numéro membre → valider visite, récompense, tampon bonus, annuler. |
| **Tap & Stamp** (`#tap`) | L7la9 kay7ll session 2 d9ay9 → client kayscanni QR dyal caisse ola kay7ll carte dyalo → tampon kayzad bo7do (wa7d f kol session). |
| **Rôles** | Propriétaire, Gérant, Coiffeur, Lecture seule. Kola wa7d kaychouf ghir chno 3ndo l7a9 (o Firestore rules kayt7ekmo f hadchi f serveur). |
| **Succursales** | `branches` f CONFIG. Kola succursale 3ndha file dyalha; les clients o les cartes mchtarkin. Comparaison f Analyse. |
| **Automatisations** (Marketing) | Bienvenue, récompense prête, anniversaire, relance, avis Google, tampons qrbo ysaliw: l'app kat7dd chkoun o katwjjed message WhatsApp; nta katsifto b click. Function `dailyDigest` katsift notification kol sba7 l l'équipe. |
| **Bonus** | Tampons de bienvenue, journée ×2 (ex: tlat), heures creuses ×2, palier Platine, validité dyal tampons (3/6/12/24 chhar). |
| **Journal** | Kol action (chkoun, fo9ach, chno) mktouba, o ma kat9derch tbddl ola tms7. Export CSV. |
| **Export CSV** | Clients, statistiques, journal (kaytftah f Excel / Google Sheets). |

**Caméra**: l'app native fiha permission caméra (Android o iPhone). F site, l'navigateur kaytlb l'autorisation. Ila ma kantch caméra: "Photo du QR code" ola recherche.

**WhatsApp**: l'envoi automatique 100% khass WhatsApp Business API (b flouss, b Meta). Daba l'app katwjjed kolchi o nta katsift b click wa7d.

## Étape 1: Firebase o le site (obligatoire)

Khassk: compte Google, o PC fih **Node.js 22** (nodejs.org).

1. **console.firebase.google.com** → Créer un projet (ex: `salon-salman`).
2. **Firestore Database** → Créer → `europe-west1` → mode production.
3. **Authentication** → activer **Anonyme** o **E-mail/Mot de passe** → **Users → Ajouter**: email o mot de passe dyal **mol l7anout (propriétaire)**.
4. F `firestore.rules`, bddl `proprietaire@exemple.com` b l'email dyal mol l7anout. Had l'compte kayweli "Propriétaire" f awwel connexion. L'équipe (gérant, coiffeurs, lecture seule) kayzidhom huwa mn l'app: **Réglages → Équipe & rôles** (kola wa7d b email o mot de passe dyalo).
5. **⚙ Paramètres du projet → Vos applications → Web `</>`** → copier `firebaseConfig`.
6. 7ll `www/index.html`, l9a `const CONFIG` o 3mmr:
   ```js
   firebase: { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." },
   branches: [
     {id: "salman", name: "Salon Salman"}
     // ila 3ndk succursale okhra: , {id: "annexe", name: "Salon Salman · Annexe"}
   ],
   publicUrl: "https://salon-salman.web.app/",   // lien dyal site (ghadi y3tih lik Firebase f étape 8)
   push: false
   ```
7. F `.firebaserc` bddl `REMPLACEZ-PAR-VOTRE-PROJET` b l'ID dyal projet.
8. F terminal, f had dossier:
   ```
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules,hosting
   ```
   Firebase ghadi y3tik lien bhal `https://salon-salman.web.app`. Hada huwa l'site. 7ttu f `publicUrl` (étape 6) o 3awd `firebase deploy --only hosting`.
9. 7ll `https://.../#admin` → dkhl → Réglages: infos dyal salon (adresse, horaires, lien Google Maps, lien d'avis Google), services, fidélité, paliers, bonus, design dyal carte → **QR codes à imprimer** (wa7d l'entrée bach yakhdo numéro, o wa7d l caisse dyal Tap & Stamp).

**L'app installable**: mlli l'client y7ll l'lien f Android, kayban lih bouton "Installer". F iPhone kayban lih: Partager → "Sur l'écran d'accueil". L'app kat7ll bla barre dyal navigateur, b l'icône dyal Salon Salman, o katkhdm 7tta bla réseau (affichage).

## Étape 2: APK Android (bla Play Store)

**Tri9a sahla, bla 7ta programme:**
1. Dir compte f **github.com** → New repository (privé) → Upload had dossier kaml (bla `node_modules`).
2. Onglet **Actions** → **Android APK** → **Run workflow**.
3. Mn b3d ~10 dqayq, telecharger **salon-salman-apk** → fih `app-debug.apk`.
4. Sifto l telephone Android → 7llo → "Autoriser les sources inconnues" → Installer.

**B Android Studio:** `npm install`, `npm run android`, o f Android Studio: Run.

## Étape 3: Play Store

1. **play.google.com/console** → compte développeur (25 $, mrra wa7da).
2. F Android Studio: **Build → Generate Signed App Bundle** → crée une clé (khbbi l fichier `.jks` o mot de passe: bla bihom ma t9drch tbddl l'app mn b3d).
3. Play Console → Créer une application → upload `app-release.aab`.
4. Fiche: icône `store/play-icon-512.png`, image `store/play-feature-graphic-1024x500.png`, 2 ta 8 captures d'écran dyal telephone, lien `https://.../confidentialite.html`.
5. Comptes nouveaux kaykhasshom test fermé m3a chi testeurs 9bl la production (Play Console kayg9ol lik l3adad o l'mudda).

## Étape 4: App Store (iPhone)

Khassk **Mac** m3a Xcode o compte **Apple Developer** (99 $/3am).
1. `npm install` → `npm run ios` (kay7ll Xcode).
2. Xcode → App → **Signing & Capabilities** → khtar Team → `+ Capability` → **Push Notifications** o **Background Modes → Remote notifications**.
3. **Product → Archive → Distribute → App Store Connect** → TestFlight → Soumettre.
4. App Store Connect: icône `store/appstore-icon-1024.png`, captures, lien de confidentialité.

Apple kayrfd les apps li kaybano ghir site f "boîte". Nta l'app fiha notifications natives, vibrations, écran de démarrage o carte fidélité, walakin l'acceptation f yed Apple.

## Étape 5: Notifications push (telephone msddod)

Bach l'client twslo "C'est votre tour !" o "Vous êtes le prochain", o l7la9 "Nouveau client", 7tta l'app msddoda:

1. Firebase → **Passer au forfait Blaze** (kaytkhless 3la 7sab l'usage, w salon wa7d ghaliban ma kaykhllssch walo; 7tt "budget alert").
2. **Android**: Paramètres du projet → Ajouter une app Android → package `ma.salonsalman.app` → telecharger `google-services.json` → 7tto f `android/app/`. (F GitHub: Settings → Secrets → `GOOGLE_SERVICES_JSON` = contenu dyal fichier.)
3. **iPhone**: Ajouter une app iOS (`ma.salonsalman.app`) → `GoogleService-Info.plist` → jerro f Xcode f dossier `App`. F developer.apple.com: Keys → crée clé **APNs** → upload f Firebase → Cloud Messaging.
4. F `www/index.html`: `push: true`.
5. `cd functions && npm install && cd .. && firebase deploy --only functions,firestore:rules` (fih 3 functions: notifications dyal tour, "Nouveau client", o résumé dyal sba7 `dailyDigest` b Cloud Scheduler).
6. `npx cap sync` o 3awd build dyal l'app.

## Tbddl chi 7aja

- **Couleurs, logo, typographie**: chouf la charte graphique (artifact "Salon Salman") o `brand/`.
- **Icônes o splash**: bddl `assets/icon-only.png`, `assets/splash.png` → `npm run icons`.
- **Les textes**: f `www/index.html`, l'objet `T` (fr o ar).
- **ID dyal l'app** (`ma.salonsalman.app`): f `capacitor.config.json`. Bddlo 9bl awwel upload l Play Store, mn b3d ma kaytbddlch.
- Mn b3d kol tbdil f `www/`: `npx cap sync`.

## Ma tnssach

- Ana jrrbt l'app f navigateur (démo, mode Firebase b simulation, o mode natif b simulation): file, caisse, Tap & Stamp, rôles, journal, automatisations, réglages, arabe, mode sombre. Les règles Firestore ma jrrbthomch 3la émulateur: jrrbhom 9bl ma tftah l'clients (Firebase → Règles → Terrain de jeu). L'APK o l'app iPhone ma bnithomch hna (ma 3ndich Android SDK o Xcode), donc jrrbhom f telephone 9bl ma tnchrhom.
- Les notifications push khasshom étape 5 (Blaze + fichiers Firebase). Bla bihom, l'app katkhdm, o l'alerte katsoni ghir ila l'app m7loula.
- Déclaration CNDP o politique de confidentialité: 3mmr `www/confidentialite.html` 9bl ma tnchr f les stores.
