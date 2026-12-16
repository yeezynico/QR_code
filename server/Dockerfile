# Conteneur du back (Node.js + Express) pour le développement en local
FROM node:26-alpine

WORKDIR /app

# Installer les dépendances d'abord (mis en cache tant que package*.json ne change pas)
COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000
CMD ["npm", "run", "dev"]
