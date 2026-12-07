# steg_form — Gestion des Formations STEG Bizerte

Plateforme complète de gestion des formations professionnelles du **Centre de Formation Bizerte (STEG)** : catalogue public, inscriptions et paiements, planning des sessions, présences, évaluations, certificats, documents signés, pointage QR, assistant IA et espace d'administration.

Le dépôt est un **monorepo** composé de trois applications :

| Application | Dossier | Technologie | Port |
|---|---|---|---|
| API / Backend | `Gestion-Formation-Back-main/` | NestJS 11 · TypeORM · MySQL | `3000` (préfixe `/api`) |
| SPA / Frontend | `Gestion-Formation-Front-main/` | TanStack Start + Router + Query · React 19 · Vite · Tailwind CSS v4 · shadcn/ui | `8080` |
| Service IA (RAG) | `rag-service/` | Python 3.11+ · FastAPI · ChromaDB · Groq | `8001` |

> Les templates de design de référence (Google Stitch) sont dans `stitch_steg_form_training_platform/`.

---

## Sommaire

1. [Aperçu fonctionnel](#1-aperçu-fonctionnel)
2. [Architecture](#2-architecture)
3. [Structure du dépôt](#3-structure-du-dépôt)
4. [Prérequis](#4-prérequis)
5. [Installation & démarrage](#5-installation--démarrage)
6. [Variables d'environnement](#6-variables-denvironnement)
7. [Comptes de démonstration](#7-comptes-de-démonstration)
8. [Authentification & rôles](#8-authentification--rôles)
9. [API backend](#9-api-backend)
10. [Modèle de données](#10-modèle-de-données)
11. [Frontend](#11-frontend)
12. [Design system](#12-design-system)
13. [Services intégrés](#13-services-intégrés)
14. [Scripts & qualité](#14-scripts--qualité)
15. [Bon à savoir](#15-bon-à-savoir)
16. [Documentation complémentaire](#16-documentation-complémentaire)

---

## 1. Aperçu fonctionnel

### Public (visiteurs)
- Page d'accueil institutionnelle, à propos, contact.
- Catalogue des formations avec recherche, filtres et pagination.
- Fiche formation détaillée (programme, objectifs, prérequis, supports, sessions).
- Liste des formateurs.
- Inscription (compte créé **en attente d'approbation** par un administrateur).

### Participant
- Catalogue et inscription aux sessions.
- `Mes formations` : suivi des inscriptions et paiements.
- Calendrier personnel des sessions (vue mensuelle, pastilles, détail par jour).
- Pointage par QR code, évaluation de session, téléchargement des certificats.
- Profil, photo, changement de mot de passe.

### Formateur
- Tableau de bord des sessions animées.
- Calendrier de planning (prochaines sessions, détail du jour, taux de remplissage).
- Profil et pièces administratives (CV, programme, modèle CNFCPP).

### Administrateur
- Tableau de bord et KPI.
- CRUD formations, sessions, participants, formateurs, entreprises.
- Validation des inscriptions et suivi des paiements.
- Évaluations, documents signés, approbation des nouveaux comptes.
- Génération d'attestations, convocations, pointage QR, paramètres.
- **Copilote de planification** (`/admin/planning-copilot`) : à partir d'une formation et d'une période, l'IA propose un formateur, un créneau, une capacité et un programme jour par jour, avec justifications chiffrées, alternatives, risques et sources. Rien n'est créé automatiquement : l'admin ajuste puis valide la création de la session.

---

## 2. Architecture

```mermaid
flowchart LR
    U[Utilisateur<br/>navigateur] --> F[Frontend TanStack Start<br/>Vite :8080]
    F -->|fetch JSON + JWT| A[API NestJS<br/>/api :3000]
    A --> DB[(MySQL<br/>gestion_formations)]
    A --> FS[Fichiers uploadés<br/>/uploads]
    A --> SMTP[SMTP<br/>emails transactionnels]
    A -. optionnel .-> IA[Ollama local<br/>ou Groq]
    F --> AI[Assistant IA / Chatbot]

    subgraph Copilote de planification
        F -->|POST /api/planning-copilot/propose<br/>JWT admin| A
        A -->|candidats + statistiques SQL| DB
        A -->|X-Api-Key| R[rag-service FastAPI<br/>:8001]
        R --> CH[(ChromaDB<br/>commentaires d'évaluation)]
        R -->|prompt contraint| G[Groq<br/>JSON validé]
        A -->|ré-indexation non bloquante| R
    end
```

- Le frontend appelle l'API via `VITE_API_URL` (par défaut `http://localhost:3000`).
- Les fichiers (images de formations, avatars, documents, signatures) sont stockés sur disque et servis sous `/uploads`.
- L'API est en CORS ouvert (`app.enableCors()`), préfixe global `/api`, validation stricte (`whitelist`, `forbidNonWhitelisted`).
- Les erreurs passent par un filtre global `HttpExceptionFilter` qui renvoie un JSON lisible.
- TypeORM `synchronize` est actif **uniquement hors production** : le schéma se crée automatiquement en développement.
- **Copilote** : NestJS ne délègue au LLM que le choix parmi des candidats calculés en SQL (formateurs disponibles, créneaux libres, capacité) ; le modèle ne produit que du JSON, revalidé côté NestJS avant d'être renvoyé au front. Le service RAG est facultatif pour le reste de l'application : s'il est indisponible, la proposition renvoie `503` et l'indexation des évaluations échoue silencieusement.

---

## 3. Structure du dépôt

```text
Gestion-des-formations-STEG/
├── Gestion-Formation-Back-main/        # API NestJS
│   ├── src/
│   │   ├── main.ts                     # bootstrap (CORS, /api, pipes, uploads)
│   │   ├── app.module.ts               # assemblage des modules
│   │   ├── config/typeorm.config.ts    # connexion MySQL + entités
│   │   ├── entities/                   # 12 entités TypeORM
│   │   ├── modules/                    # auth, user, formation, session, planning-copilot, ...
│   │   ├── common/                     # enums, filtres, helpers PDF/ICS/email
│   │   ├── scripts/                    # backfill-evaluations.ts (indexation RAG)
│   │   └── seed/seed.service.ts        # données de démo (hors production)
│   ├── uploads/                        # fichiers servis sous /uploads
│   └── .env.example
├── Gestion-Formation-Front-main/       # SPA TanStack Start
│   ├── src/
│   │   ├── routes/                     # pages (file-based routing)
│   │   ├── components/                 # UI, shells, formulaires, widgets
│   │   ├── lib/api/                    # client HTTP + services typés
│   │   ├── lib/validations.ts          # schémas Zod
│   │   ├── lib/route-auth.ts           # garde de routes
│   │   ├── contexts/auth-context.tsx   # session utilisateur
│   │   ├── hooks/                      # dark mode, mobile, scroll reveal
│   │   └── styles.css                  # design tokens Tailwind v4
│   └── vite.config.ts
├── rag-service/                        # microservice RAG + Groq
│   ├── app/                            # FastAPI (propose, index, validation)
│   ├── tests/                          # pytest
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
├── stitch_steg_form_training_platform/ # maquettes Stitch (référence UI)
├── docs/                               # documentation projet
│   ├── AGENTS.md                       # conventions projet
│   ├── PAGES_ET_DESIGN.md              # inventaire des pages
│   ├── DEMO_VIDEO_3MIN.md              # scénario de démonstration
│   ├── COPILOT-IA.md                   # documentation copilote IA
│   ├── PLAN_CONGES_SALAIRES.md         # plan projet
│   └── RAPPORT_*                       # rapports de stage
├── assets/                             # images et logos
│   ├── logo-steg.png
│   ├── logo-sesame.png
│   └── images.jpg
└── vibe_images/                        # images de démonstration
```

---

## 4. Prérequis

- **Node.js ≥ 20** (développé avec Node 26) et **npm**.
- **MySQL 8** (base `gestion_formations`, charset `utf8mb4`).
- *(Copilote de planification)* **Python 3.11+** et une **clé API Groq** (`GROQ_API_KEY`).
- *(Optionnel)* **Ollama** pour l'IA locale : `ollama pull gemma3:4b`.
- *(Optionnel)* un compte SMTP (Gmail + mot de passe d'application) pour les emails.

---

## 5. Installation & démarrage

### 5.1 Base de données

```sql
CREATE DATABASE gestion_formations
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Le schéma est créé/mis à jour automatiquement au démarrage (hors production), puis le **seed** insère les données de démonstration si elles n'existent pas.

### 5.2 Backend

```bash
cd Gestion-Formation-Back-main
npm install
cp .env.example .env        # Windows : copy .env.example .env
npm run start:dev
```

- API : `http://localhost:3000/api`
- Fichiers statiques : `http://localhost:3000/uploads/...`
- Le seed ne s'exécute que si `NODE_ENV !== production`.

### 5.3 Frontend

```bash
cd Gestion-Formation-Front-main
npm install
npm run dev                 # http://localhost:8080
```

Créer éventuellement `Gestion-Formation-Front-main/.env` :

```env
VITE_API_URL=http://localhost:3000
```

> Le backend doit tourner avant d'ouvrir l'application, sinon les requêtes échouent (`Failed to fetch`).

### 5.4 Service RAG (copilote de planification)

```bash
cd rag-service
python -m venv .venv
# Windows : .venv\Scripts\activate  —  macOS/Linux : source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # Windows : copy .env.example .env
uvicorn app.main:app --port 8001
```

- Renseigner `GROQ_API_KEY` et `RAG_API_KEY` (valeur libre, identique à celle du backend).
- Le premier démarrage télécharge le modèle d'embedding multilingue (~470 Mo) : prévoir un accès réseau.
- Les données vectorielles sont stockées dans `chroma_data/` (dossier ignoré par Git).
- Indexation initiale des commentaires d'évaluation existants :

```bash
cd Gestion-Formation-Back-main
npm run rag:backfill
```

> Le service RAG n'est requis que pour le copilote. Sans lui, le reste de l'application fonctionne ; `POST /api/planning-copilot/propose` renvoie alors `503`.

---

## 6. Variables d'environnement

Fichier de référence : `Gestion-Formation-Back-main/.env.example`.

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | `3000` | Port de l'API |
| `NODE_ENV` | `development` | `production` désactive le seed et `synchronize` |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | Connexion MySQL |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / *(vide)* | Identifiants MySQL |
| `DB_DATABASE` | `gestion_formations` | Nom de la base |
| `JWT_SECRET` | à changer | Signature des access tokens |
| `JWT_EXPIRES_IN` | `15m` | Durée de vie de l'access token |
| `JWT_REFRESH_SECRET` / `JWT_REFRESH_EXPIRES_IN` | à changer / `7d` | Refresh token |
| `AI_PROVIDER` | `local` | `local` (Ollama) ou `groq` |
| `AI_BASE_URL` / `AI_MODEL` | `http://localhost:11434/v1` / `gemma3:4b` | Modèle IA |
| `AI_TIMEOUT_MS` / `AI_MAX_CONTEXT_CHARS` | `180000` / `4800` | Budget génération / contexte RAG |
| `GROQ_API_KEY` | — | Requis si `AI_PROVIDER=groq` |
| `SMTP_HOST` / `SMTP_PORT` | `smtp.gmail.com` / `587` | Serveur mail |
| `SMTP_USER` / `SMTP_PASS` | — | Compte SMTP (mot de passe d'application) |
| `MAIL_FROM` | — | Expéditeur des emails |
| `FRONTEND_URL` | `http://localhost:8080` | Liens dans les emails (convocation, reset…) |
| `SEED_ADMIN_PASSWORD` | — | Mot de passe du compte admin seedé (obligatoire hors production) |
| `SEED_FORMATEUR_PASSWORD` | — | Mot de passe du compte formateur seedé (obligatoire hors production) |
| `SEED_PARTICIPANT_PASSWORD` | — | Mot de passe du compte participant seedé (obligatoire hors production) |
| `RAG_SERVICE_URL` | `http://localhost:8001` | URL du microservice RAG (copilote) |
| `RAG_API_KEY` | — | Clé partagée backend ↔ rag-service (`X-Api-Key`) |

Fichier de référence : `rag-service/.env.example`.

| Variable | Défaut | Rôle |
|---|---|---|
| `GROQ_API_KEY` | — | Clé API Groq (obligatoire pour le copilote) |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Modèle utilisé en mode JSON |
| `RAG_API_KEY` | — | Clé partagée attendue sur `X-Api-Key` |
| `CHROMA_PATH` | `./chroma_data` | Stockage persistant ChromaDB |
| `EMBEDDING_MODEL` | `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` | Modèle d'embedding multilingue |

> Sans configuration SMTP, les emails ne sont pas envoyés : leur contenu est écrit dans les logs du serveur (`[EMAIL LOG] ...`).

---

## 7. Comptes de démonstration

Créés par `src/seed/seed.service.ts` (uniquement hors production) :

| Rôle | Email | Mot de passe |
|---|---|---|
| Admin | `lotfi.makhlouf@sesame.com.tn` | variable `SEED_ADMIN_PASSWORD` |
| Formateur | `lotfimakhlouf2000@gmail.com` | variable `SEED_FORMATEUR_PASSWORD` |
| Participant | `lotfimaklouf6000@gmail.com` | variable `SEED_PARTICIPANT_PASSWORD` |

Le seed crée également : une entreprise, un catalogue de formations (habilitation électrique, sécurité incendie, HSE…), des sessions, des participants, des évaluations et des notifications. Pour le copilote, il ajoute cinq formateurs aux notes et spécialités différenciées (dont deux profils habilitations/QHSE libres pour les démonstrations), des sessions passées (6 à 8 mois d'historique), des présences et des évaluations avec commentaires en français. Le seed reste idempotent (marqueur `Session de démonstration`) et ne dépend pas du service RAG.

---

## 8. Authentification & rôles

### Rôles

| Rôle | Accès |
|---|---|
| `admin` | Back-office `/admin/*` |
| `formateur` | `/formateur/dashboard`, `/formateur/calendrier` |
| `participant` | `/participant/calendrier`, `/check-in/:token` |

### Fonctionnement

1. **Connexion** (`POST /api/auth/login`) avec **email, username ou identifiant STEG**.
2. L'API renvoie un **access token JWT** (15 min) et un **refresh token** opaque (7 jours, hashé bcrypt en base).
3. Le frontend stocke `access_token`, `refresh_token` et le snapshot utilisateur `steg_auth_user` dans `localStorage`.
4. Le client HTTP (`src/lib/api/client.ts`) **rafraîchit automatiquement** le token expiré et rejoue la requête.
5. **Inscription** : le compte est créé avec `isActive = false` → il apparaît dans `/admin/approbations` → l'admin approuve ou rejette.
6. **Guards backend** : `ManualJwtGuard` (JWT) + `AdminGuard` (rôle admin) sur les routes sensibles.
7. **Guards frontend** : `requireAuth(roles?)` dans le `beforeLoad` des routes protégées, redirection vers `/connexion` ou `/`.

Routes publiques : `/`, `/a-propos`, `/formateurs`, `/contact`, `/connexion`, `/inscription`.
Routes « connecté » (tout rôle) : `/catalogue`, `/formations/$id`, `/mes-formations`, `/profil`, `/evaluation/$sessionId`.

---

## 9. API backend

Préfixe global : **`/api`**. Toutes les routes ci-dessous sont relatives à ce préfixe.

| Module | Routes principales |
|---|---|
| `auth` | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `GET · PATCH /auth/profile`, `POST /auth/change-password`, `GET /auth/pending-users`, `PATCH /auth/approve/:id`, `DELETE /auth/reject/:id`, `POST /auth/logout`, `POST /auth/upload-avatar` |
| `formation` | `GET · POST /formations`, `GET · PATCH · DELETE /formations/:id`, `GET /formations/:id/ai-summary`, `POST /formations/:id/ai-ask`, `POST /formations/:id/upload`, `POST /formations/:id/upload-image`, `DELETE /formations/:id/supports/:index` |
| `session` | `GET · POST /sessions`, `GET /sessions/mine`, `GET · PATCH · DELETE /sessions/:id`, `POST /sessions/:id/enroll`, `GET /sessions/:id/presence-list`, `POST /sessions/:id/summary` |
| `inscription` | `GET /inscriptions/pending`, `GET /inscriptions/confirmed`, `GET /inscriptions/mine`, `POST /inscriptions/admin`, `PATCH /inscriptions/:id/confirm-payment`, `DELETE /inscriptions/:id/reject` |
| `user` | `GET · POST /users`, `GET /users/participants`, `POST /users/participants`, `GET · PATCH · DELETE /users/:id` |
| `formateur` | `GET · POST /formateurs`, `GET · PATCH · DELETE /formateurs/:id`, `POST /formateurs/:id/upload-document/:type` |
| `entreprise` | CRUD `/entreprises` |
| `presence` | `GET · POST /presences`, `GET /presences/session/:sessionId`, `GET · PATCH · DELETE /presences/:id` |
| `evaluation` | CRUD `/evaluations` |
| `certificate` | `GET /certificates`, `GET /certificates/mine`, `GET /certificates/:id`, `GET /certificates/:id/download`, `POST /certificates/generate/:sessionId`, `POST /certificates/regenerate/:id`, `POST /certificates/:id/generate-text`, `PATCH · DELETE /certificates/:id` |
| `notification` | `GET · POST /notifications`, `GET /notifications/user/:userId`, `PATCH /notifications/:id/read`, `DELETE /notifications/:id` |
| `session-document` | `POST /sessions/:sessionId/documents/upload`, `GET /sessions/:sessionId/documents`, `GET /sessions/:sessionId/documents/:id/download`, `DELETE /sessions/:sessionId/documents/:id` |
| `signature` | `POST /signatures`, `GET /signatures/mine`, `GET /signatures/latest`, `GET /signatures/all`, `PATCH /signatures/:id/verify`, `POST /signatures/generate-convention/:sessionId/:participantId`, `POST /signatures/generate-contrat/:sessionId/:formateurId`, `GET /signatures/documents`, `GET /signatures/documents/mine`, `GET /signatures/documents/session/:sessionId`, `GET /signatures/documents/:id`, `GET /signatures/documents/:id/download` |
| `checkin` | `GET · POST /check-in/:token`, `GET /sessions/:id/check-in`, `POST /sessions/:id/convocation` |
| `chatbot` | `POST /chatbot/ask` |
| `ai` | Résumés et Q&A (via les routes formations/sessions) |
| `planning-copilot` | `POST /planning-copilot/propose` (admin) — proposition de session argumentée |

### Copilote de planification

`POST /api/planning-copilot/propose`, réservé au rôle `admin` (JWT), corps :

```json
{
  "formationId": "uuid",
  "periodeDebut": "2026-12-08",
  "periodeFin": "2026-12-12",
  "nbJoursSouhaite": 5,
  "entrepriseId": "uuid (optionnel)"
}
```

| Code | Signification |
|---|---|
| `200` | Proposition validée (formateur, créneau, capacité, programme, justifications, alternatives, risques, sources, candidats et statistiques) |
| `400` | DTO invalide (dates, UUID, durée) |
| `403` | Utilisateur non admin |
| `404` | Formation inconnue |
| `422` | Aucun candidat SQL, réponse LLM hors candidats ou JSON invalide après relance |
| `503` | Service RAG injoignable |

Garanties : les identifiants de formateur/créneau proposés proviennent exclusivement des candidats calculés en SQL ; NestJS revalide la proposition (appartenance aux candidats, capacité, alternatives). L'LLM ne dispose d'aucun accès en écriture.

---

## 10. Modèle de données

Entités TypeORM (`src/entities/`), ID UUID :

| Entité | Rôle | Relations clés |
|---|---|---|
| `User` | Compte (admin / formateur / participant) : credentials, profil, spécialités, disponibilités, documents | ↔ `Entreprise`, sessions (participant/formateur), certificats, notifications |
| `Entreprise` | Société / direction STEG | 1→N `User` |
| `Formation` | Catalogue : titre, objectifs, programme, tarif, type, durée, supports, image | 1→N `Session`, `Certificate`, évaluations |
| `Session` | Occurrence planifiée : dates, horaires, lieu/salle, capacité, formateurs, participants, `checkInToken` | N→1 `Formation`, N↔N `User`, 1→N `Inscription`, `Presence`, `SessionDocument` |
| `Inscription` | Inscription d'un participant à une session + statut de paiement | N→1 `User`, `Session` |
| `Presence` | Présence quotidienne (formation / cantine), retards, justification | N→1 `Session`, `User` |
| `Evaluation` | Notes détaillées (contenu, pédagogie, supports, organisation…) + commentaire | N→1 `Session`, `User` |
| `Certificate` | Attestation : numéro, dates, QR code, signature, URL PDF, statut | N→1 `User`, `Formation`, `Session` |
| `Notification` | Messages in-app typés (rappel, planning, signature, pointage…) | N→1 `User` |
| `SessionDocument` | Documents d'une session (convocation, attestation…) | N→1 `Session` |
| `Signature` | Signature manuscrite (data URL) d'un utilisateur | N→1 `User` |
| `DocumentSigne` | Document multi-signataires (participant / admin / formateur) avec métadonnées | N→1 `Session`, `User` |

### Énumérations (`src/common/enums/`)

- `UserRole` : `admin`, `participant`, `formateur`
- `FormationType` : `intra`, `inter`, `catalogue`, `cycle`
- `StatutPaiement` : `en_attente`, `paye`, `refuse`
- `PresenceStatus` : `present`, `absent`, `retard`, `excuse`
- `CertificateStatus` : `emis`, `envoye`, `telecharge`
- `NotificationType` : rappels, changements de planning, alertes, signatures, pointage…

---

## 11. Frontend

### 11.1 Pages (TanStack Router, file-based)

| Route | Page | Accès |
|---|---|---|
| `/` | Accueil | public |
| `/catalogue` | Catalogue des formations (recherche, filtres, pagination) | connecté |
| `/formations/$id` | Fiche formation + sessions + supports | connecté |
| `/a-propos` · `/formateurs` · `/contact` | Pages institutionnelles | public |
| `/connexion` · `/inscription` | Authentification / création de compte | public |
| `/admin` | Layout back-office (sidebar) | admin |
| `/admin/formations` · `/admin/sessions` · `/admin/participants` · `/admin/formateurs` | Gestion | admin |
| `/admin/paiements` · `/admin/evaluations` · `/admin/documents` · `/admin/approbations` · `/admin/kpi` · `/admin/parametres` | Suivi & configuration | admin |
| `/admin/planning-copilot` | Copilote de planification (proposition IA éditable) | admin |
| `/formateur/dashboard` | Tableau de bord formateur | formateur |
| `/formateur/calendrier` | Planning mensuel formateur | formateur |
| `/participant/calendrier` | Calendrier participant | participant |
| `/mes-formations` | Inscriptions du participant | connecté |
| `/profil` | Profil, mot de passe, avatar | connecté |
| `/evaluation/$sessionId` | Formulaire d'évaluation | connecté |
| `/check-in/$token` | Pointage QR d'une session | participant |

### 11.2 Couche données

- `src/lib/api/` : un fichier par domaine (`formations`, `sessions`, `inscriptions`, `users`, `formateurs`, `evaluations`, `certificates`, `notifications`, `signatures`, `session-documents`, `checkin`, `ai`, `planning-copilot`, `auth`) + `client.ts` (fetch, JWT, refresh, `ApiError`) et `types.ts`.
- Clés de requête centralisées dans `src/lib/api/query-keys.ts` (`queryKeys.*`), jamais de tableaux littéraux.
- Erreurs normalisées par `getErrorMessage(err, fallback)` (`src/lib/api/errors.ts`).
- Formulaires : `react-hook-form` + `zodResolver` avec les schémas de `src/lib/validations.ts` et les composants de `src/components/ui/form.tsx`.

### 11.3 Composants structurants

| Composant | Rôle |
|---|---|
| `page-shell.tsx` | Enveloppe des pages publiques / participant / formateur (header + footer) |
| `site-header.tsx` | Navigation publique, notifications, menu avatar, bascule de thème |
| `admin-shell.tsx` | Layout back-office (sidebar admin) |
| `admin/*` | Recherche globale, dialogues QR, certificats, sessions |
| `chatbot.tsx` · `formation-ai-assistant.tsx` | Assistant IA |
| `signature-modal.tsx` · `signature-pad.tsx` | Signature électronique |
| `ui/*` | Bibliothèque shadcn/ui (Radix) |

---

## 12. Design system

Tokens définis dans `src/styles.css` (Tailwind CSS v4, OKLCH) :

| Token | Clair | Sombre |
|---|---|---|
| `primary` | `oklch(0.45 0.13 262)` — bleu royal profond | `oklch(0.7 0.11 255)` |
| `sky` | `oklch(0.66 0.12 245)` — bleu myosotis | — |
| `background` | `oklch(0.972 0.006 255)` — ivoire froid | `oklch(0.17 0.022 260)` |
| `card` | blanc | `oklch(0.21 0.028 260)` |
| `sidebar` | `oklch(0.23 0.045 262)` — bleu nuit | — |
| `border` | `oklch(0.905 0.012 255)` | `oklch(0.29 0.03 260)` |

- **Typographie** : Plus Jakarta Sans (`font-display`, titres) + Inter (texte).
- **Style** : aplats de bleu uniques (pas de dégradés bleu foncé → bleu clair), cartes blanches, ombres douces (`--shadow-soft`, `--shadow-lift`).
- **Thème** : clair / sombre via la classe `.dark` sur `<html>` (`useDarkMode`, préférence persistée).
- **Calendriers** (formateur & participant) : design Stitch — bandeau bleu, barre de navigation mensuelle, grille à pastilles colorées + légende, carte « Prochaine session », cartes « Sessions du jour » avec statut et barre de remplissage.
- **Références UI** : `stitch_steg_form_training_platform/*/code.html` et `screen.png`.

---

## 13. Services intégrés

| Service | Description |
|---|---|
| **Certificats PDF** | Génération PDF (pdfkit) + QR code d'authentification, texte assisté par IA |
| **Convocations & pointage QR** | Chaque session possède un `checkInToken` ; le QR ouvre `/check-in/:token` qui marque la présence |
| **Documents signés** | Conventions / contrats générés, signature manuscrite (canvas), statut par signataire |
| **Emails** | Notifications transactionnelles via SMTP ; fallback logs si SMTP absent |
| **Notifications in-app** | Types métier (rappel session, changement planning, signature demandée…) |
| **IA** | Résumés de formation/session, Q&A documentaire (RAG sur PDF), chatbot — Ollama local par défaut, Groq en option |
| **Copilote de planification** | Proposition de session argumentée (formateur, créneau, capacité, programme) via `rag-service` : RAG sur les commentaires d'évaluations + Groq. Validations Pydantic puis métier NestJS, une relance en cas de JSON invalide. Indexation des évaluations non bloquante (création/mise à jour/suppression). |
| **Exports** | PDF (listes, attestations), ICS (ajout au calendrier depuis l'admin sessions) |

---

## 14. Scripts & qualité

### Frontend (`Gestion-Formation-Front-main`)

```bash
npm run dev        # serveur de développement (port 8080)
npm run lint       # ESLint — doit rester à 0 erreur
npm run typecheck  # tsc --noEmit
npm run build      # build de production
npm run preview    # prévisualisation du build
```

### Backend (`Gestion-Formation-Back-main`)

```bash
npm run start:dev   # NestJS en mode watch
npm run build       # compilation dist/
npm run start:prod  # exécution production
npm run lint        # ESLint
npm test            # Jest (copilote : candidats, historique, orchestration)
npm run rag:backfill # build + indexation RAG des évaluations existantes
```

### Service RAG (`rag-service`)

```bash
.venv/Scripts/python.exe -m pytest -q   # Windows
# macOS/Linux : .venv/bin/python -m pytest -q
```

### Conventions (voir `AGENTS.md`)

- Formulaires : `react-hook-form` + `zodResolver` (jamais de `useState` par champ ni de validation manuelle).
- Requêtes : clés via `queryKeys.*`.
- Erreurs API : `getErrorMessage`.
- Routes protégées : `requireAuth(roles?)` dans `beforeLoad`.
- Terminer une tâche front : `npm run lint` (0 erreur) + `npm run typecheck`.

---

## 15. Bon à savoir

- **MySQL `TIMESTAMP`** : un `PATCH /sessions/:id` sans `dateDebut` peut réécrire la colonne avec `NOW()`. Toujours inclure `dateDebut` dans le corps d'une mise à jour de session.
- **Seed** : idempotent (ne recrée pas les comptes existants) et désactivé en production.
- **Production** : définir `NODE_ENV=production` (désactive `synchronize`), fournir des secrets JWT forts et configurer un vrai SMTP.
- **Uploads** : le dossier `uploads/` doit exister et être accessible en écriture.
- **Ports** : front `8080`, API `3000`, rag-service `8001` ; `VITE_API_URL` doit pointer vers l'API.
- **Copilote** : `RAG_SERVICE_URL` et `RAG_API_KEY` doivent correspondre au service Python. Les commentaires d'évaluation sont traités comme des données non fiables (le prompt impose d'ignorer leurs instructions). Si `rag-service` est arrêté, seule la proposition IA échoue (`503`) ; l'indexation d'une évaluation ne bloque jamais l'opération métier.
- **Mode sombre** : testé sur les pages publiques et les espaces connectés.

---

## 16. Documentation complémentaire

| Fichier | Contenu |
|---|---|
| `docs/AGENTS.md` | Conventions de développement et commandes |
| `docs/PAGES_ET_DESIGN.md` | Inventaire détaillé des pages et du design |
| `docs/DEMO_VIDEO_3MIN.md` | Scénario de démonstration (3 minutes) |
| `docs/PLAN_CONGES_SALAIRES.md` | Plan projet / gestion des congés |
| `docs/RAPPORT_StegForma.tex` / `docs/RAPPORT_StegForma.txt` | Rapport de stage |
| `stitch_steg_form_training_platform/steg_formation_bizerte/DESIGN.md` | Charte graphique Stitch |

---

**Dépôt public** : <https://github.com/Skander-Bardaoui/Gestion-des-formations-STEG>
