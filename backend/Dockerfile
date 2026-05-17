FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY . .

RUN mkdir -p data

EXPOSE 5000

CMD ["node", "--experimental-sqlite", "server.js"]
