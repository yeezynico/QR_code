# Conteneur du front (React + TypeScript, Vite) pour le développement en local
FROM node:26-alpine

WORKDIR /app

# Installer les dépendances d'abord (mis en cache tant que package*.json ne change pas)
COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 5173
CMD ["npm", "run", "dev"]
