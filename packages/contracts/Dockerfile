FROM node:18-alpine

WORKDIR /app

COPY packages/contracts/package*.json ./
RUN npm install

COPY packages/contracts/ .

EXPOSE 8545

CMD ["npx", "hardhat", "node", "--hostname", "0.0.0.0"]
