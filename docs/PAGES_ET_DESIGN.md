# steg_form — Inventaire des pages & du design

> Document généré à partir du code source : `Gestion-Formation-Front-main/`
> Stack : TanStack Start + TanStack Router + TanStack Query · React 19 · Vite · Tailwind CSS v4 · shadcn/ui (Radix) · lucide-react
> API : NestJS (`/api`, port 3000) · Front : port 8080

---

## 1. Design system global

### 1.1 Identité visuelle

| Élément | Valeur |
|---|---|
| Nom produit | `steg_form` (logo image + « steg » en texte, « _form » en dégradé) |
| Police titres | **Instrument Serif** (`font-display`) |
| Police texte | **Inter** (`font-sans`, weights 400/500/600/700) |
| Rayon de base | `--radius: 0.625rem` (10 px) — déclinaisons `sm → 4xl` |
| Mode | Clair / sombre (`class="dark"` sur `<html>`, toggle persistant via `useDarkMode`) |
| Langue | Français (`<html lang="fr">`) |
| Scrollbar | Fine (10 px), pouce arrondi, couleur `--input` |
| Focus | Anneau `2px solid var(--ring)` + offset 2 px |

### 1.2 Palette (format OKLCH)

| Token | Clair | Sombre | Usage |
|---|---|---|---|
| `background` | `oklch(0.982 0.008 85)` (crème) | `oklch(0.145 0.035 258)` | Fond de page |
| `foreground` | `oklch(0.2 0.03 255)` | `oklch(0.97 0.008 250)` | Texte |
| `card` | `oklch(1 0 0)` (blanc) | `oklch(0.195 0.04 258)` | Cartes, dialogues |
| `primary` | `oklch(0.42 0.17 255)` (bleu STEG) | `oklch(0.68 0.14 245)` | Boutons, accents, liens |
| `sky` | `oklch(0.62 0.15 235)` | `oklch(0.72 0.13 235)` | Dégradés bleu clair |
| `ochre` | `oklch(0.7 0.15 65)` (ocre) | — | Accents secondaires, halo |
| `secondary` | `oklch(0.945 0.015 250)` | `oklch(0.27 0.04 258)` | Fonds doux, badges |
| `muted` | `oklch(0.955 0.01 250)` | `oklch(0.26 0.035 258)` | Textes secondaires |
| `accent` | `oklch(0.9 0.035 245)` | `oklch(0.3 0.05 252)` | Hover, surbrillance |
| `destructive` | `oklch(0.55 0.21 27)` | `oklch(0.704 0.191 22.216)` | Erreurs, suppressions |
| `border` | `oklch(0.9 0.012 250)` | `oklch(1 0 0 / 12%)` | Bordures |
| `sidebar` | `oklch(0.19 0.055 255)` | `oklch(0.175 0.04 258)` | Sidebar admin (bleu nuit) |
| `sidebar-primary` | `oklch(0.62 0.16 245)` | `oklch(0.68 0.14 245)` | Item actif sidebar |

Couleurs sémantiques complémentaires utilisées dans les pages :
`amber` (paiement en attente), `red` (refus), `emerald` (présence confirmée), `blue` (terminé / information), `violet` (IA), `yellow` (étoiles).

### 1.3 Ombres, rayons et motion

| Token | Rôle |
|---|---|
| `--shadow-soft` | Carte au repos |
| `--shadow-lift` | Carte survolée |
| `--shadow-deep` | Bloc hero / CTA |
| `--shadow-glow` | Halo bleu au survol d'un bouton principal |
| `--ease-out-expo` | Entrées `fade-up`, scroll reveal |
| `--ease-spring` | Micro-interactions |

### 1.4 Utilitaires CSS personnalisés

| Classe | Effet |
|---|---|
| `paper-grain` | Trame de points (radial-gradient 24 px) façon papier |
| `text-gradient-brand` | Texte dégradé `primary → sky` |
| `card-sheen` | Bordure dégradée subtile + fond carte |
| `reveal` / `reveal-left` / `reveal-right` / `reveal-scale` | Apparition au scroll (IntersectionObserver, `is-visible`) |
| `animate-fade-up` | Entrée translatée + opacité, délai via `--anim-delay` |
| `animate-float-slow` | Flottement 7 s (blobs du hero) |
| `shimmer-line` / `skeleton` | Chargement scintillant teinté marque |

### 1.5 Composants UI réutilisés

`Button` (default, destructive, outline, secondary, ghost, link / sm, default, lg, icon) · `Card` · `Badge` · `Input` · `Textarea` · `Label` · `Select` · `Dialog` · `AlertDialog` · `DropdownMenu` · `Tabs` (admin documents en onglets manuels) · `Table` · `Skeleton` · `Sonner` (toasts) · `Command` (recherche globale) · `DayPicker` (react-day-picker) · `StarRating`.

### 1.6 Motifs de design récurrents

- **Cartes** : `rounded-xl`/`rounded-2xl`, `border border-border bg-card`, ombre `--shadow-soft`, hover `-translate-y-1` + `border-primary/30` + `--shadow-lift`.
- **Boutons principaux** : dégradé `from-primary to-sky`, `rounded-full` (public) ou `rounded-lg` (admin), texte blanc, hover `brightness-110` + `--shadow-glow`.
- **Badges d'état** : pilules `rounded-full` avec fond `/10` et texte de la même couleur (bleu = planifié, ambre = en attente, rouge = annulé/refusé, vert = validé, gris = terminé).
- **Titres de page** : `font-display text-4xl/5xl/6xl`, parfois dégradé marque, sous-titre `text-muted-foreground`.
- **Eyebrows** : `text-xs uppercase tracking-widest text-muted-foreground`.
- **Icônes** : lucide, 14–20 px, souvent dans une pastille `h-7/8/9 w-* rounded-md bg-primary/10 text-primary`.
- **Tableaux admin** : en-tête `bg-secondary text-xs uppercase`, lignes `border-t`, hover `bg-secondary/40`.
- **État vide** : cadre `border-dashed`, icône 8–10, titre + texte secondaire + lien d'action.
- **Chargement** : `Loader2 animate-spin text-primary` ou blocs `skeleton`.

---

## 2. Layouts et coquilles

### 2.1 `SiteHeader` — en-tête public

- Header sticky, `bg-background/75`, `backdrop-blur-xl`, hauteur 64 px, largeur max 7xl.
- Gauche : logo + wordmark `steg_form` (partie `_form` en dégradé).
- Navigation desktop : `Accueil`, `À propos`, `Contact` (visiteur) ; connecté : `Mes formations`, `Calendrier` (participant), `Mes sessions` + `Calendrier` (formateur).
- Droite : toggle mode sombre, bouton `Tableau de bord` (admin) ou `Catalogue`, cloche de notifications, avatar rond avec menu (Paramètres / Déconnexion). Visiteur : bouton `Connexion` en dégradé.
- Navigation masquée sous `md`.

### 2.2 `SiteFooter` — pied de page

- Fond `bg-secondary/40`, liseré supérieur dégradé bleu.
- Grille 4 colonnes : marque + description, `Plateforme`, `Société`, `Contact` (adresse Direction de la Formation Bizerte, e-mail, téléphone).
- Barre copyright `© 2026 STEG`.

### 2.3 `PageShell` — coquille publique

`SiteHeader` + contenu + `SiteFooter` + bouton **Retour en haut** (rond, fixe en bas à droite, apparaît après 600 px de scroll, ombre douce).

### 2.4 `AdminShell` — coquille back-office

- **Sidebar** fixe 256 px (`md+`), fond `bg-sidebar` bleu nuit, texte clair.
  - En-tête : logo `logoadmin.png` + `steg_form` + pastille « Admin ».
  - Navigation icônes : Tableau de bord, Formations, Sessions, Formateurs, Participants, Approbations, Paiements, Documents, Évaluations, KPI Formations.
  - Item actif : fond `sidebar-primary`.
  - Pied : bouton Déconnexion + carte utilisateur (avatar/initiales, nom, rôle) + engrenage vers Paramètres.
- **Header** sticky : recherche globale (`⌘K` / `Ctrl+K`), toggle sombre, cloche notifications.
- **Contenu** : fond `bg-secondary/40`, padding `px-6 py-8`, titre `font-display text-4xl md:text-5xl`, sous-titre, zone d'actions à droite.

### 2.5 Overlays globaux

- **ChatBot** flottant : bulle ronde 56 px `bg-primary` en bas à droite ; panneau 320/384 px avec en-tête (bot, rôle, bouton effacer), fil de messages (bulle utilisateur primaire à droite, bot secondaire à gauche), zone de saisie.
- **NotificationBell** : cloche avec compteur rouge (`9+`), panneau 320 px listant les 10 dernières notifications, non lues teintées `bg-primary/5`.
- **Toaster** Sonner en bas de page.
- **Recherche globale** : `CommandDialog` avec groupes Formations / Sessions / Formateurs / Participants.

---

## 3. Pages publiques

### 3.1 `/` — Accueil

**Accès** : public. **Composants** : `PageShell`.

| Section | Design |
|---|---|
| **Hero** | Fond trame `paper-grain` + deux blobs flous (bleu en haut à droite, ocre flottant à gauche). Badge pilule « Nouvelle version · Juin 2026 » avec point ocre pulsant. H1 `text-5xl md:text-7xl` avec « ingénierie de formation » en dégradé italique. Paragraphe descriptif. Boutons : principal dégradé (Catalogue / Accéder à la plateforme) + secondaire contour. Statistiques en 3 colonnes (formations, formateurs, satisfaction) en chiffres `font-display` dégradés. |
| **Carte session** | Colonne droite : carte `card-sheen` ombre profonde, en-tête « Prochaine session » + badge ocre « Inter », lignes icônes (date, participants, formateur, certificat), bloc présences avec barre de progression dégradée 93 %, encart QR code en pointillés. |
| **Fonctionnalités** | Bande `bg-card/50` bordée. Titre « Une plateforme, cinq métiers couverts. » + grille 2×2 de cartes (icône carrée dégradée, titre serif, description), apparition en cascade. |
| **Catalogue à l'affiche** | 3 cartes formations : image 16/9 avec zoom + voile bleu au survol, catégorie, type, titre, description tronquée 3 lignes, durée + prix en pied. Visiteur : cartes atténuées non cliquables. Squelettes pendant le chargement. |
| **CTA final** | Bloc `rounded-3xl` dégradé `primary → sky`, trame, halo blanc, titre serif, deux boutons (blanc plein / contour blanc). |

### 3.2 `/a-propos` — À propos

- Conteneur `max-w-4xl`, eyebrow « À propos », H1 `text-5xl md:text-7xl` avec « avec excellence » en bleu primaire.
- Trois paragraphes `text-lg text-muted-foreground` sur la STEG, le cycle de formation et le centre de Bizerte.
- Grille de 3 cartes statistiques (`1958`, `450+`, `35`) : chiffre `font-display text-4xl text-primary` + libellé.

### 3.3 `/contact` — Contact

- Grille 2 colonnes (`md`).
- Gauche : eyebrow, H1 « Parlons de votre projet. », texte, coordonnées avec icônes primaires (Mail, Phone, MapPin).
- Droite : carte formulaire (`rounded-xl border bg-card shadow-sm`) — Prénom, Nom, E-mail pro, Entreprise, textarea message, bouton plein largeur « Envoyer ma demande ». Champs `rounded-md border bg-background`, focus bordure primaire.

### 3.4 `/connexion` — Connexion

**Accès** : public (redirige si déjà connecté selon le rôle).

- Écran scindé 50/50 (`md+`), bouton retour flottant en haut à gauche.
- **Panneau gauche** : fond beige `#e9e6db` (sombre : `sidebar`), logo, titre serif `steg_form`, sous-titre « Espace Formation STEG… », 3 étapes numérotées dans des blocs translucides (Planifiez / Gérez / Certificats), toggle sombre en haut à droite.
- **Panneau droit** : carte `rounded-xl border bg-card p-8`, champs « Identifiant ou Email » (icône Mail) et « Mot de passe » (icône Lock + œil afficher/masquer), focus ring primaire, lien « Mot de passe oublié ? », bouton plein « Se connecter » avec spinner, lien vers `/inscription`.
- Redirection post-login : admin → `/admin`, formateur → `/formateur/dashboard`, participant → `/catalogue`.

### 3.5 `/inscription` — Inscription

- Même écran scindé et même panneau de marque que la connexion.
- Carte formulaire : Nom d'utilisateur, Email, Mot de passe, Confirmation, Rôle (`Select` Participant/Formateur), bouton « S'inscrire ».
- **Succès** : bascule sur `PageShell` avec écran centré — cercle plein primaire avec ✓, titre « Inscription soumise », message de validation par un administrateur, boutons Accueil / Se connecter.

### 3.6 `/catalogue` — Catalogue des formations

**Accès** : authentifié (tout rôle). **URL** : `?page=N`.

- En-tête : halo bleu flou à droite, eyebrow « Catalogue », H1 « N formation(s) à explorer », indication de page, barre de recherche pilule (`max-w-md`, ombre douce) + filtres catégories en pilules (actif : dégradé primaire, inactif : carte bordée).
- Grille responsive 1/2/3 colonnes de cartes `rounded-2xl` : visuel 5/3 (image avec zoom + voile au survol, sinon initiale géante), catégorie en capitales, type + durée, titre serif qui devient primaire au survol, description 2 lignes, prix + « Voir → ».
- États : squelettes (6), vide avec bouton « Réinitialiser les filtres ».
- **Pagination** : boutons ronds 40 px, page active en dégradé, flèches précédent/suivant désactivables, ellipses intelligentes (1 … 4 5 6 … 12), remontée en haut de page.

### 3.7 `/formations/$id` — Détail d'une formation

**Accès** : authentifié.

- Fil d'Ariane « ← Catalogue ».
- Bloc 12 colonnes : image 7/12 dans `card-sheen` (badges catégorie et type en superposition), colonne 5/12 : catégorie en capitales primaires, titre `text-gradient-brand`, description, 3 boîtes statistiques (Niveau / Durée / Tarif).
- **Sections** (Description, Objectifs, Prérequis, Programme si renseignées) : grille 2 colonnes de cartes `card-sheen`, icône dans pastille `bg-primary/10`, texte préformaté.
- **Prochaines sessions** : compteur en pilule, liste de cartes horizontales — tuile date (mois + jour) `bg-primary/5`, infos date/lieu/inscrits avec pastilles d'icônes, formateur, barre de capacité (dégradé, rouge si complet), bouton « S'inscrire » / badge « Inscrit » + bouton « Évaluer » / « Complet ».
- **Assistant IA** (`FormationAiAssistant`) : visible uniquement pour un participant inscrit.
- **Dialogue paiement** : titre avec icône Wallet, texte « paiement en espèces », récapitulatif à en-tête dégradé, montant en gros, mode « Espèces », boutons Annuler / Confirmer.

### 3.8 `/formateurs` — Nos formateurs

**Accès** : authentifié.

- Bandeau d'en-tête `bg-card/50` bordé : eyebrow, H1 avec « passionnés » en bleu, description.
- Grille 3 colonnes de cartes : avatar rond primaire avec initiales, nom, spécialités, note en étoiles + valeur, nombre de sessions, e-mail. Hover : élévation + ombre.
- États : « Chargement… », aucun formateur.

### 3.9 `/profil` — Mon profil

**Accès** : authentifié.

- En-tête : avatar 80 px (ou initiale) avec bouton appareil photo flottant pour upload, nom, e-mail + rôle.
- Sections empilées : `ProfileForm`, `PasswordForm`, et pour un participant `Mes formations` (liste compacte de sessions avec date, lieu et lien Détails).

### 3.10 `/evaluation/$sessionId` — Évaluation de formation

**Accès** : authentifié (participant concerné).

- Retour vers `Mes formations`, titre « Évaluation de la formation », sous-titre formation + date.
- 6 sections numérotées dans des cartes `rounded-2xl border bg-card` avec icône primaire et hint à droite :
  1. **Informations** : grille 2×2 (intitulé, date, formateur, direction).
  2. **Avis sur la formation** : 4 critères.
  3. **Conditions matérielles** : 3 critères.
  4. **Évaluation du formateur** : 4 critères.
  5. **Appréciation globale** : 1 critère.
  6. **Commentaires** : Points forts, Points à améliorer (textareas), note CFP STIR en 5 étoiles.
- **Échelle Likert** : 4 boutons numérotés côte à côte (hauteur 56 px, `rounded-xl`, bordure 2 px) ; sélection = bordure primaire + fond `primary/10` + libellé « Pas du tout satisfait → Très satisfait ».
- Bouton final pleine largeur, désactivé tant que les 12 notes ne sont pas remplies ; états « Envoi… » et « Déjà évalué ».

### 3.11 `/check-in/$token` — Pointage de présence

**Accès** : participant uniquement.

- Carte centrée `max-w-xl` dans `PageShell`, hauteur min 70vh.
- Titre « Pointage de présence », nom de la session, encadré `bg-secondary/50` avec date (format long, plage si plusieurs jours), horaires, lieu/salle.
- Bouton pleine largeur « Confirmer ma présence » (spinner pendant l'envoi).
- Déjà pointé : encadré émeraude avec ✓, « Présence déjà enregistrée » + heure d'arrivée.
- Lien invalide : message d'erreur + bouton « Voir mes formations ».

---

## 4. Espace participant

### 4.1 `/mes-formations` — Mes formations

**Accès** : authentifié (participant ; vue adaptée formateur).

- En-tête : badge « Mon parcours », titre dégradé, description, deux compteurs (Confirmées / Total) et bouton « Calendrier » (participant).
- **En attente de paiement** : cartes ambre (`bg-amber-50/70`, bordure ambre) — icône Wallet, titre, date/lieu, badge « Paiement en attente », montant en espèces.
- **Refusées** : cartes rouges avec icône XCircle, badge « Refusé », montant.
- **Confirmées** : liste de cartes `card-sheen` — vignette formation 32×20, titre + badge « Payé », date/lieu/formateurs avec pastilles, boutons Certificat (ambre), Évaluer, Détails.
- **Documents** : bouton pliable « Documents » ; liste de fichiers avec icône, nom, téléchargement.
- **Bandeau certificat** : encadré ambre avec icône Award, numéro, date d'émission, bouton Télécharger.
- Vide : carte pointillée `paper-grain` avec icône livre, titre et bouton « Parcourir le catalogue ».

### 4.2 `/participant/calendrier` — Calendrier participant

**Accès** : participant uniquement.

- En-tête : badge « Espace participant » avec Sparkles, titre dégradé, compteurs « À venir » / « Sessions », lien « Mes formations ».
- Grille 2 colonnes `1fr / 1.2fr` :
  - **Gauche** : `DayPicker` dans `card-sheen` — jours avec session en gras, primaire et fond `primary/10` arrondi ; aujourd'hui bordé primaire ; navigation en boutons ronds ; légende implicite.
  - **Prochaine session** : carte à en-tête dégradé `primary → sky` « Prochaine session », titre, date/heure, lien détails.
  - **Droite** : titre de la date sélectionnée, compteur de sessions, badge du jour ; cartes de session avec badge type, badge statut coloré (À venir / Passée / Terminée / Annulée), titre serif, 3 infos (heure, lieu, inscrits) avec pastilles, barre de capacité dégradée, « Voir les détails » au survol.
- **Dialogue détail** : hero 160 px avec image assombrie + dégradé, badges catégorie/type/statut, titre serif 3xl, 3 boîtes Niveau/Durée/Tarif, sections Description/Objectifs/Prérequis/Programme, fichiers joints, encadré « Détails de la session » à en-tête dégradé.

---

## 5. Espace formateur

### 5.1 `/formateur/dashboard` — Mes sessions

**Accès** : formateur uniquement.

- En-tête : titre « Mes sessions », description, lien « Voir mes formations suivies → ».
- Grille 3 colonnes de cartes : badge type (`bg-primary/10`), nombre d'inscrits, visuel 16/9 (image ou initiale dégradée), titre serif, date et lieu avec icônes.
- **Documents** : bouton pliable ; zone d'upload en pointillés (PDF, PPT, DOC, images), liste de fichiers avec téléchargement et suppression via `AlertDialog` destructive (« Supprimer ce document ? »).
- Vide : carte centrée avec icône calendrier et lien catalogue.

### 5.2 `/formateur/calendrier` — Calendrier formateur

**Accès** : formateur uniquement.

- En-tête : titre « Mon calendrier », lien « Liste des sessions ».
- Grille `1fr / 1.2fr` :
  - **Calendrier** : `DayPicker` dans une carte bordée, boutons de navigation carrés, `DayButton` personnalisé qui colore chaque jour couvert par une session selon une **palette de 6 couleurs** (rouge, bleu, vert, orange, violet, sarcelle) avec fond translucide. Légende une ligne par session (pastille + titre + date), puis « + N autres sessions ».
  - **Prochaine session** : encadré `bg-primary/5` bordé primaire avec titre, date, horaires.
  - **Droite** : date sélectionnée en serif 2xl, compteur, cartes de session cliquables avec badge type, statut, titre, heure/lieu/participants ; bordure colorée selon l'état (annulée, terminée, à venir).
- **Dialogue détail** : titre avec vignette, badges, description, 3 stats, objectifs/prérequis/programme, fichiers, détails de session dans un encadré `bg-secondary/30`.

---

## 6. Espace administrateur

> Toutes les pages `/admin/*` sont protégées par `requireAuth(["admin"])` et rendues dans `AdminShell`.

### 6.1 `/admin/` — Tableau de bord

- Titre « Bonjour. » + sous-titre. Actions : `Exporter` (contour) et `+ Nouvelle session` (primaire).
- **4 cartes KPI** : icône dans carré teinté (primaire ou ocre), valeur `font-display text-3xl`, libellé en capitales. KPI : Sessions ce mois, Participants actifs, Formations au catalogue, Taux de satisfaction.
- **Graphique « Sessions par mois »** (2/3 de largeur) : 12 barres verticales dégradées `primary → primary/60`, hover opacité, initiales des mois, sélecteur 12 mois / 6 mois / 30j.
- **Activité récente** (1/3) : liste avec pastille d'initiales.
- **Prochaines sessions** : tableau (Formation, Formateur, Date, Lieu, Inscrits, Statut) avec pastilles de statut, lien « Tout voir ».
- Encart astuce avec `kbd ⌘K`.

### 6.2 `/admin/formations` — Formations

- Actions : `Filtres` (contour) + `Nouvelle formation` (primaire).
- Barre de recherche compacte + indication « Origine : Plateforme ».
- **Tableau** : vignette 40 px (image ou initiale), Titre, Catégorie, Format (badge primaire), Durée, Prix HT, nombre de Sessions, actions œil / crayon / corbeille.
- **Pagination** en pied de tableau (Page X sur Y — N formations, boutons Précédent/Suivant).
- **Dialogue création/édition** (`max-w-xl`) : Titre, Description, Catégorie + Type (Catalogue/Intra/Inter), Tarif (DT) + Durée (jours), Programme ; zone image avec aperçu et upload ; zone « Supports PDF » avec liste et fichiers en attente.
- **Dialogue détail** : pastilles catégorie/type/durée/heures, tarif, description, objectifs, prérequis, programme, image.
- **Suppression** : `AlertDialog` « Cette action est irréversible. »

### 6.3 `/admin/sessions` — Sessions

- Action : `Planifier une session`.
- Recherche + « Origine : Plateforme ».
- **Carte de session** (liste verticale) en grille `[80px | 1fr | auto]` : tuile date (mois + jour), titre serif, formateur(s) · lieu, pastille statut (Planifiée bleue / Terminée bleue avec ✓ / Annulée rouge), compteur participants, et boutons icônes : plier/déplier, feuille de présence PDF, QR code de session, envoyer les convocations `.ics`, modifier, supprimer.
- **Panneau déplié** :
  - Participants en chips `bg-secondary`.
  - Bouton « Marquer comme terminée » (bleu).
  - Si terminée : boutons « Certificats » (ambre) et « Texte cert. IA » (violet) ; panneau **Résumé IA** violet avec zone de texte éditable, copier, régénérer, fermer.
  - Si non terminée : section pliable « Générer des documents » listant une convention par participant et un contrat par formateur.
- **Dialogue création/édition** : Formation (Select), Date début / fin (`datetime-local`), Lieu, Capacité max, liste Participants avec recherche et cases à cocher (identifiant mono), liste Formateurs à cocher.
- **Suppression** : `AlertDialog`.

### 6.4 `/admin/formateurs` — Formateurs

- Action : `Ajouter un formateur`.
- Recherche + indication d'origine.
- **Grille 3 colonnes** : avatar rond primaire (photo ou initiales), nom serif, spécialités, note en étoiles, actions œil/crayon/corbeille, pied avec pastille « Disponible » et bouton « Contacter » (mailto).
- **Dialogue création/édition** (`max-w-xl`) : Nom/Prénom, Email, Téléphone (formaté à la sortie de champ), Spécialités, Qualifications ; **documents PDF obligatoires** en création (grille de zones d'upload), documents existants téléchargeables/remplaçables en édition.
- **Dialogue détail** : e-mail, téléphone, note /5, spécialités, qualifications, biographie, disponibilités (jour + plage horaire), documents.
- **Suppression** : `AlertDialog`.

### 6.5 `/admin/participants` — Participants

- Actions : `Exporter` + `Ajouter`.
- Champ de recherche compact.
- **Tableau** : avatar/initiales + nom complet, e-mail, téléphone, statut (pastille « Actif » primaire / « Inactif » rouge), actions : bascule actif/inactif (ToggleRight/Left), modifier, supprimer.
- **Dialogue création/édition** : encart d'information « Un email avec les identifiants sera envoyé », Nom/Prénom en 2 colonnes, Email, Téléphone.
- **Suppression** : `AlertDialog` « Cette action est irréversible. »

### 6.6 `/admin/approbations` — Approbations

- Tableau des utilisateurs en attente : Utilisateur, Email, Rôle (badge primaire), Date, actions ghost « Approuver » (✓ primaire) et « Rejeter » (✕ rouge avec confirmation navigateur).
- États : spinner, carte d'erreur rouge, carte vide « Aucune inscription en attente ».

### 6.7 `/admin/paiements` — Paiements en attente

- Liste de cartes : icône Wallet ambre, titre formation + badge « En attente » ambre, informations utilisateur (+ badge rôle), date, montant `N DT — Espèces`, e-mail et date d'inscription, boutons « Paiement reçu » (plein) et « Refuser » (contour rouge).
- **Dialogue refus** : titre destructif avec triangle d'alerte, explication (l'utilisateur verra « Refusé »), boutons Annuler / Confirmer le refus.
- **Historique** : liste des paiements confirmés, coche bleue, formation, utilisateur, montant, dates (session et paiement).
- Vide : carte pointillée avec icône Wallet, « Aucun paiement en attente ».

### 6.8 `/admin/documents` — Documents & Signatures

- Actions : `SignatureModal` + `Générer un document`.
- **3 cartes stats** : Documents signés (icône Award primaire), Signatures vérifiées (bleu), En attente de vérification (ambre).
- **Onglets** soulignés : « Documents signés » et « Signatures (N en attente) ».
- **Onglet Documents** : liste `divide-y` — icône par type (Convention, Contrat, Certificat), titre, type · taille · date · signataires, badge « Signé », bouton téléchargement.
- **Onglet Signatures** : vignette blanche 96×48 avec image de signature, utilisateur + e-mail + statut (Vérifiée / En attente) + date, bouton « Vérifier » ou badge, bouton supprimer (icône corbeille SVG).
- **Dialogue génération** : Type (Convention / Contrat), Session (Select), puis Participant **ou** Formateur selon le type ; bouton « Générer le document ».
- États vides illustrés par icônes et textes explicatifs.

### 6.9 `/admin/evaluations` — Évaluations

- Filtres : sélecteur Formation, sélecteur Formateur, bouton « Réinitialiser ».
- **4 cartes statistiques** avec liseré supérieur coloré : Évaluations (primaire), Taux de succès (ocre, notes ≥ 4/5), Recommandation (accent), Moyenne générale (/5).
- **4 cartes de moyennes** (si notes détaillées) : Avis formation /4, Conditions /4, Formateur /4, CFP STIR /5, chacune avec icône.
- **Grille de cartes d'évaluation** (3 colonnes) : participant, formation, étoiles + note, commentaire en italique, pied avec date, formateur, mention « Recommandé », bouton « Détail ».
- **Dialogue détail** : bandeau récap `bg-secondary/50`, groupes de notes (Avis / Conditions / Formateur / Global) avec 4 étoiles ocre par ligne et valeur, note CFP STIR en 5 étoiles, commentaire, points forts, points à améliorer.
- Vide : icône MessageSquareText, « Aucune évaluation pour le moment ».

### 6.10 `/admin/kpi` — KPI Formations (barème IT-CFP-002)

- Action : `Exporter Excel` (si données).
- **Vue d'ensemble** (4 `KpiCard`) : Personnel formé (cible 35 %), Réalisation du plan (95 %), Taux d'évaluation MSF (70 %), Satisfaction globale (70 %). Chaque carte : valeur, jauge/progression, sous-titre, bouton d'info ouvrant un dialogue « détail du calcul » (formule, calcul, résultat).
- **Moyennes semestrielles** : 2 cartes S1 / S2 listant MSC, MSF formateur, MSF, MSP, MSR, MSS, avec dialogue de détail par session.
- **Grille d'interprétation** : 3 cartes (Formateur, Conditions, Formation) avec seuils colorés (vert ≥ 70 %, orange 40–69 %, rouge < 40 %).
- **Détail par session** : tableau 12 colonnes (Formation, Formateur, Date, Prévus, Réels, Participation, Conditions, Formateur, Formation, Satisf., Réussite, Interprétation), première colonne sticky, lignes alternées, pourcentages colorés selon les seuils.
- **Synthèse des alertes** : deux cartes — « Formateurs non retenus (< 40 %) — Fiche F048 requise » et « Formations non réussies (< 40 %) — Révision complète nécessaire ».
- Attention : un second rendu KPI (plus ancien, avec semestres et tableaux) coexiste dans le même fichier ; la version affichée est celle décrite ci-dessus.

### 6.11 `/admin/parametres` — Paramètres

- Grille 2 colonnes : `ProfileForm` (informations personnelles), `PasswordForm` (« Mot de passe »).
- **Signature électronique** : carte bordée avec icône `Pen`, description (intégration automatique dans conventions, contrats, certificats et feuilles d'émargement) et `SignaturePad` (« Dessinez ou importez votre signature »), signature existante préchargée, toast de confirmation.

---

## 7. Pages système

### 7.1 404 — Page introuvable

Fond `bg-background`, contenu centré : « 404 » en `text-7xl`, « Page not found », texte explicatif, bouton primaire « Go home ». (Textes en anglais dans le code.)

### 7.2 Erreur globale

Écran centré : titre « This page didn't load », message, boutons « Try again » (primaire) et « Go home » (contour).

---

## 8. Matrice des routes

| Route | Accès | Rôle / garde | Layout |
|---|---|---|---|
| `/` | Public | — | `PageShell` |
| `/a-propos` | Public | — | `PageShell` |
| `/contact` | Public | — | `PageShell` |
| `/connexion` | Public | redirection si connecté | Écran scindé |
| `/inscription` | Public | — | Écran scindé / `PageShell` (succès) |
| `/catalogue` | Authentifié | `requireAuth()` | `PageShell` |
| `/formations/$id` | Authentifié | `requireAuth()` | `PageShell` |
| `/formateurs` | Authentifié | `requireAuth()` | `PageShell` |
| `/mes-formations` | Authentifié | `requireAuth()` | `PageShell` |
| `/profil` | Authentifié | `requireAuth()` | `PageShell` |
| `/evaluation/$sessionId` | Authentifié | `requireAuth()` | `PageShell` |
| `/check-in/$token` | Participant | `requireAuth(["participant"])` | `PageShell` |
| `/participant/calendrier` | Participant | `requireAuth(["participant"])` | `PageShell` |
| `/formateur/dashboard` | Formateur | `requireAuth(["formateur"])` | `PageShell` |
| `/formateur/calendrier` | Formateur | `requireAuth(["formateur"])` | `PageShell` |
| `/admin` (layout) | Admin | `requireAuth(["admin"])` | `AdminShell` (via outlet) |
| `/admin/` | Admin | héritée | `AdminShell` |
| `/admin/formations` | Admin | héritée | `AdminShell` |
| `/admin/sessions` | Admin | héritée | `AdminShell` |
| `/admin/formateurs` | Admin | héritée | `AdminShell` |
| `/admin/participants` | Admin | héritée | `AdminShell` |
| `/admin/approbations` | Admin | héritée | `AdminShell` |
| `/admin/paiements` | Admin | héritée | `AdminShell` |
| `/admin/documents` | Admin | héritée | `AdminShell` |
| `/admin/evaluations` | Admin | héritée | `AdminShell` |
| `/admin/kpi` | Admin | héritée | `AdminShell` |
| `/admin/parametres` | Admin | héritée | `AdminShell` |

---

## 9. Dialogues et overlays inventoriés

| Composant | Pages | Design |
|---|---|---|
| Dialogue paiement | Formation | En-tête dégradé, récapitulatif, montant, espèces |
| Dialogue session | Calendriers formateur / participant | Hero image (participant), badges, stats, sections, fichiers |
| Dialogue formation | Admin formations | Détail complet + image |
| Dialogue formateur | Admin formateurs | Profil, disponibilités, documents |
| Dialogue participant | Admin participants | Formulaire 2 colonnes |
| Dialogue refus paiement | Admin paiements | Alerte destructive |
| Dialogue génération document | Admin documents | Selects en cascade |
| Dialogue détail évaluation | Admin évaluations | Notes étoilées par groupe |
| Dialogue calcul KPI | Admin KPI | Formule et détail chiffré |
| Certificat texte IA | Admin sessions | Génération/édition du texte |
| QR session | Admin sessions | QR code de pointage |
| Signature électronique | Profil / Admin paramètres / Admin documents | `SignaturePad` + `SignatureModal` |
| Confirmations suppression | Admin (toutes listes) | `AlertDialog` destructive |
| Notifications | Header public / admin | Panneau 320 px |
| Recherche globale | Header admin | `CommandDialog` + `⌘K` |
| Chatbot | Toutes pages | Bulle flottante + panneau conversation |

---

*Fin du document.*
