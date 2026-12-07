# Changelog

Toutes les modifications notables apportées au projet Gestion des Formations STEG.

Le format est basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.0.0/),
et ce projet adhère au [Versioning Sémantique](https://semver.org/lang/fr/).

## [Non publié] - 2026-12-04

### Ajouté
- `.gitignore` à la racine du monorepo pour ignorer les fichiers communs
- Dossier `docs/` pour centraliser toute la documentation du projet
- Dossier `assets/` pour regrouper les images et logos
- `docs/REFACTORING_REPORT.md` : rapport complet du nettoyage et refactoring
- Ce fichier `CHANGELOG.md` pour suivre les modifications

### Modifié
- **Frontend (21,285 corrections)** : Normalisation des line endings (CRLF → LF)
- `src/components/chatbot.tsx` : Correction des dépendances du useEffect (ligne 35)
- `src/routes/admin.evaluations.tsx` : Déplacement de `avgSection` dans useMemo (ligne 112)
- `src/routes/connexion.tsx` : Ajout de `router` dans les dépendances useEffect (ligne 70)
- `README.md` : Mise à jour de la section "Structure du dépôt" et "Documentation complémentaire"

### Déplacé
#### Documentation
- `AGENTS.md` → `docs/AGENTS.md`
- `COPILOT-IA.md` → `docs/COPILOT-IA.md`
- `DEMO_VIDEO_3MIN.md` → `docs/DEMO_VIDEO_3MIN.md`
- `PAGES_ET_DESIGN.md` → `docs/PAGES_ET_DESIGN.md`
- `PLAN_CONGES_SALAIRES.md` → `docs/PLAN_CONGES_SALAIRES.md`
- `RAPPORT_StegForma.tex` → `docs/RAPPORT_StegForma.tex`
- `RAPPORT_StegForma.txt` → `docs/RAPPORT_StegForma.txt`
- `RAPPORT_StirForma.tex` → `docs/RAPPORT_StirForma.tex`

#### Assets
- `images.jpg` → `assets/images.jpg`
- `logo-sesame.png` → `assets/logo-sesame.png`
- `logo-steg.png` → `assets/logo-steg.png`

### Corrigé
- **ESLint** : 21,285 erreurs de formatage (line endings) corrigées automatiquement
- **React Hooks** : 3 warnings critiques de dépendances manquantes dans useEffect/useMemo
- **TypeScript** : Vérification complète sans erreur (`npm run typecheck`)
- **Build** : Backend et frontend compilent maintenant sans warning

### Vérifié
- ✅ Tests backend : 22/22 passent (planning-copilot, candidats, historique)
- ✅ Linting backend : 0 erreur
- ✅ Linting frontend : 0 erreur (5 warnings mineurs non bloquants)
- ✅ TypeScript : 0 erreur de type
- ✅ Builds : Backend et frontend compilent avec succès
- ✅ Sécurité : Authentification JWT, validation DTOs, protection CSRF
- ✅ Structure : 12 entités, 19 modules, architecture modulaire claire

## Notes de version

### Version actuelle : 1.0.0 (Pre-release)

Le projet est maintenant dans un état stable et prêt pour :
1. Tests d'intégration en environnement de staging
2. Configuration des variables d'environnement de production
3. Déploiement avec HTTPS et CORS restreints
4. Monitoring et logging en production

### Pas de Breaking Changes

Tous les changements effectués sont non destructifs :
- Aucune fonctionnalité supprimée
- Aucune API modifiée
- Aucune route changée
- Aucun composant restructuré
- Toutes les relations de base de données préservées

Les modifications concernent uniquement :
- L'organisation des fichiers (documentation et assets)
- La correction de bugs de linting et warnings
- L'amélioration de la qualité du code (hooks React)
- L'ajout de configuration Git (.gitignore)

---

Pour plus de détails, voir `docs/REFACTORING_REPORT.md`.
