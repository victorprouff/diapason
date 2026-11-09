FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html style.css tuner.js sw.js manifest.json /usr/share/nginx/html/

# Version du cache du service worker = empreinte du contenu des assets.
# Change automatiquement dès qu'un fichier change, sans dépendre de git.
RUN cd /usr/share/nginx/html \
 && HASH=$(cat index.html style.css tuner.js manifest.json | sha256sum | cut -c1-8) \
 && sed -i "s/const CACHE  = 'diapason-[^']*'/const CACHE  = 'diapason-$HASH'/" sw.js \
 && grep -q "diapason-$HASH" sw.js

EXPOSE 80
