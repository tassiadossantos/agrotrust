FROM node:18-alpine

WORKDIR /app

COPY packages/backend/package*.json ./
RUN npm install

COPY packages/backend/ .

RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start"]
