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

Le site est servi par un conteneur **nginx** (voir `Dockerfile` et `nginx.conf`) et déployé sur **Dokploy**.

### Configuration Dokploy

1. Créer une **Application** → source **GitHub**, repo `diapason`, branche `main`.
2. Build type : **Dockerfile** (chemin `./Dockerfile`).
3. **Domains** : `diapason.victorprouff.fr`, port conteneur `80`, HTTPS activé (Let's Encrypt).
   > HTTPS est indispensable : le navigateur bloque l'accès au micro sinon.
4. Activer **Autodeploy** : chaque push sur `main` redéploie le site.

### Tester l'image en local

```bash
docker build -t diapason . && docker run --rm -p 8080:80 diapason
# → http://localhost:8080
```

> **Cache service worker** : la version du cache (`sw.js`) est calculée au build à partir de l'empreinte des fichiers du site. Elle change automatiquement dès qu'un fichier est modifié, pas besoin de la bumper manuellement.

## Stack

HTML · CSS · JavaScript vanilla — aucune dépendance, aucun build step (nginx pour servir les fichiers).
