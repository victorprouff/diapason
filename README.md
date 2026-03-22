# Diapason 🎸

Accordeur de guitare minimaliste, sans publicité. PWA installable, fonctionne hors-ligne.

**→ [diapason.victorprouff.fr](https://diapason.victorprouff.fr)**

## Fonctionnalités

- Détection de hauteur via le microphone (autocorrélation + interpolation parabolique)
- Affichage de la note, de l'octave et de l'écart en cents (−50 / +50)
- Mise en évidence de la corde guitare la plus proche (E A D G B e)
- Thème sombre, zéro dépendance, zéro publicité
- PWA installable sur mobile et desktop, utilisable hors-ligne

## Développement local

```bash
# Un serveur HTTP est nécessaire (le micro est bloqué en file://)
python3 -m http.server 8080
# → http://localhost:8080
```

## Déploiement

Le déploiement est automatisé via GitHub Actions sur chaque push sur `main`.

### Secrets à configurer

Dans **Settings → Secrets and variables → Actions** de ton repo GitHub :

| Secret | Description |
|---|---|
| `FTP_SERVER` | Adresse du serveur FTP (ex: `ftp.example.com`) |
| `FTP_USERNAME` | Identifiant FTP |
| `FTP_PASSWORD` | Mot de passe FTP |
| `FTP_SERVER_DIR` | Répertoire cible sur le serveur (ex: `/www/diapason/`) |

Une fois les secrets en place, chaque push sur `main` déploie automatiquement.
Tu peux aussi déclencher un déploiement manuellement depuis l'onglet **Actions** du repo.

> **Cache service worker** : la version du cache (`sw.js`) est automatiquement mise à jour avec le SHA du commit à chaque déploiement. Pas besoin de la bumper manuellement.

## Stack

HTML · CSS · JavaScript vanilla — aucune dépendance, aucun build step.
