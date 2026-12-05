FROM node:22-alpine

WORKDIR /app

# Спершу лише маніфести — шар із залежностями кешується,
# поки package.json не змінився.
COPY package*.json ./
RUN npm install

COPY . .

# Аргументи (--host, --port, --photos-dir) передає compose.yaml.
CMD ["node", "src/server.js"]
