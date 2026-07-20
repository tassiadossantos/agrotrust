# AgroTrust

> Immutable Grain-to-Gate Traceability on Polygon PoS

**[English](#english) | [Português Brasileiro](#português-brasileiro)**

---

# English

## Overview

AgroTrust is a blockchain-powered SaaS platform that provides end-to-end traceability for the Brazilian grain supply chain. Every custody transfer — from planting to export — is recorded immutably on the Polygon PoS blockchain, with full documents stored on IPFS and on-chain SHA-256 hashes guaranteeing data integrity.

Built as a monorepo with three packages: Solidity smart contracts (Hardhat + OpenZeppelin UUPS), a NestJS REST API, and a React SPA with a custom agriculture-themed dark HUD interface.

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                      PRESENTATION LAYER                       │
│   React 18 + Vite 5 + Tailwind CSS 3 · Port 5173            │
│   Zustand state · QR code verification · Lucide icons         │
└──────────────────────────┬───────────────────────────────────┘
                           │  /api → proxy → localhost:3000
┌──────────────────────────┼───────────────────────────────────┐
│                        API LAYER                              │
│   NestJS 10 · TypeScript · JWT auth · Swagger /api/docs      │
│   PostgreSQL 16 · Redis 7 · ethers.js v6 · Pinata IPFS       │
└──────────────────────────┬───────────────────────────────────┘
                           │  Polygon RPC
┌──────────────────────────┼───────────────────────────────────┐
│                     BLOCKCHAIN LAYER                          │
│   AgroTrust.sol · Solidity 0.8.20 · UUPS Upgradeable         │
│   Polygon PoS (137) · IPFS (Pinata) · OpenZeppelin v5        │
└──────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, TypeScript, Vite 5, Tailwind CSS 3, Zustand, Lucide React |
| **Backend** | NestJS 10, TypeScript, PostgreSQL 16, Redis 7, JWT (passport-jwt), Swagger |
| **Smart Contracts** | Solidity 0.8.20, Hardhat, OpenZeppelin Upgradeable (UUPS), AccessControl, Pausable |
| **Storage** | IPFS via Pinata API |
| **Infrastructure** | Docker, Docker Compose, npm Workspaces |

## Project Structure

```
agrotrust/
├── packages/
│   ├── contracts/                    # Solidity smart contracts
│   │   ├── contracts/AgroTrust.sol   # Main contract (UUPS, AccessControl)
│   │   ├── scripts/deploy.ts         # Deployment script
│   │   └── test/                     # Hardhat tests
│   ├── backend/                      # NestJS REST API
│   │   └── src/
│   │       ├── auth/                 # JWT authentication (register, login, profile)
│   │       ├── lotes/                # Lot CRUD + lifecycle events
│   │       ├── blockchain/           # Polygon interaction, IPFS, hashing
│   │       ├── database/             # PostgreSQL connection pool
│   │       └── health.controller.ts  # Health check endpoint
│   └── frontend/                     # React SPA
│       └── src/
│           ├── pages/                # Dashboard, Lotes, CriarLote, Verificar, Login, Register
│           ├── components/           # Layout, sidebar, nav
│           ├── store/                # Zustand auth store
│           └── api/                  # Axios API client
├── docker-compose.yml                # Full stack orchestration
└── package.json                      # npm workspaces root
```

## Smart Contract: AgroTrust.sol

### Lifecycle States

```
NAO_REGISTRADO → PLANTADO → INSUMO_REGISTRADO → COLHIDO
    → ARMAZENADO → VENDIDO → EMBARCADO → ENTREGUE
                                                    ↘ REJEITADO
```

### Roles

| Role | Description |
|------|-------------|
| `PRODUTOR_ROLE` | Registers planting, inputs, and harvest |
| `COOPERATIVA_ROLE` | Receives and stores grain lots |
| `TRADER_ROLE` | Purchases and transfers ownership |
| `EXPORTADOR_ROLE` | Ships and delivers to international buyers |
| `LABORATORIO_ROLE` | Registers quality/certification data |
| `AUDITOR_ROLE` | Read-only access for compliance audits |

### Key Properties

- **Upgradeable** via UUPS proxy pattern
- **Pausable** for emergency stops
- **Access-controlled** with role-based permissions
- **On-chain only hashes** (SHA-256) — full data on IPFS for gas efficiency
- **Optimization:** 200 runs, `viaIR: true`

## Traceability Flow

| Step | Actor | Action | On-Chain | Off-Chain |
|------|-------|--------|----------|-----------|
| 1 | Produtor | Register lot (planting data) | `LoteCriado` event | IPFS pin |
| 2 | Produtor | Record input application | `EventoRegistrado(APLICACAO_INSUMO)` | IPFS pin |
| 3 | Produtor | Record harvest | `EventoRegistrado(COLHEITA)` | IPFS pin |
| 4 | Cooperativa | Receive & inspect | `EventoRegistrado(RECEBIMENTO)` | IPFS pin |
| 5 | Cooperativa | Transfer to trader | `TransferenciaRegistrada` | IPFS pin |
| 6 | Exportador | Register shipment | `EventoRegistrado(EMBARQUE)` | IPFS pin |
| 7 | Exportador | Confirm delivery | `EventoRegistrado(ENTREGA)` | IPFS pin |

Each step generates: SHA-256 hash (on-chain) + full document (IPFS) + immutable blockchain record.

## Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- Git

### Quick Start (Docker)

```bash
git clone https://github.com/your-org/agrotrust.git
cd agrotrust
npm install
docker-compose up -d
```

Services:

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000/api |
| Swagger Docs | http://localhost:3000/api/docs |
| Hardhat Node | http://localhost:8545 |
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |

### Local Development

```bash
# Install all dependencies
npm install

# Start contracts (Hardhat node)
npm run dev:contracts

# Start backend (NestJS with hot-reload)
npm run dev:backend

# Start frontend (Vite dev server)
npm run dev:frontend
```

### Environment Variables

```bash
cp packages/backend/.env.example packages/backend/.env
cp packages/frontend/.env.example packages/frontend/.env
```

Key variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/agrotrust` |
| `JWT_SECRET` | JWT signing secret | — |
| `POLYGON_RPC_URL` | Polygon RPC endpoint | `https://polygon-rpc.com` |
| `DEPLOYER_PRIVATE_KEY` | Wallet private key for signing | — |
| `CONTRACT_ADDRESS` | Deployed AgroTrust contract address | — |
| `PINATA_API_KEY` | Pinata IPFS API key | — |
| `PINATA_SECRET_KEY` | Pinata IPFS secret | — |
| `CORS_ORIGIN` | Frontend URL for CORS | `http://localhost:5173` |

## Scripts Reference

```bash
# Root (monorepo)
npm run dev:contracts    # Start Hardhat node
npm run dev:backend      # Start NestJS API
npm run dev:frontend     # Start Vite dev server
npm run build            # Build all packages
npm run test             # Run all tests
npm run lint             # Lint all packages

# Contracts
npm run compile          # Compile Solidity
npm run test             # Run Hardhat tests
npm run deploy:mumbai    # Deploy to Polygon Mumbai testnet
npm run deploy:mainnet   # Deploy to Polygon mainnet

# Backend
npm run test             # Run Jest unit tests
npm run test:cov         # Run with coverage
npm run test:e2e         # Run end-to-end tests
npm run lint             # ESLint fix

# Frontend
npm run build            # TypeScript + Vite production build
npm run lint             # ESLint
```

## API Endpoints

### Auth (`/api/auth`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login (returns JWT) |
| GET | `/auth/profile` | Get logged-in user profile |

### Lotes (`/api/lotes`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/lotes` | Create new lot |
| GET | `/lotes` | List user's lots (paginated) |
| GET | `/lotes/:id` | Get lot details |
| GET | `/lotes/:id/eventos` | Get lot events |
| GET | `/lotes/:id/cadeia-custodia` | Get full custody chain |
| GET | `/lotes/:id/verificar?evento=&hash=` | Verify event integrity |
| POST | `/lotes/:id/aplicacao` | Register input application |
| POST | `/lotes/:id/colheita` | Register harvest |
| POST | `/lotes/:id/recebimento` | Register reception |
| POST | `/lotes/:id/transferencia` | Register ownership transfer |

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Service health check |

## Testing

```bash
# Backend: 6 test suites, 57 unit tests
cd packages/backend && npm test

# Contracts: Hardhat tests
cd packages/contracts && npm test

# Frontend: TypeScript check
cd packages/frontend && npm run build
```

## Design System

The frontend uses a custom dark HUD theme inspired by agriculture:

| Token | Color | Usage |
|-------|-------|-------|
| `soil` | `#8b7340` | Earth tones, backgrounds |
| `crop` | `#4caf50` | Primary green (active states) |
| `harvest` | `#ffc107` | Gold/amber (highlights, badges) |
| `terracotta` | `#ff5722` | Alert/warning (destructive actions) |
| `hud-bg` | `#0a0d08` | Page background |
| `hud-panel` | `#111610` | Glassmorphism panels |
| `hud-glow` | `#4caf50` | Neon glow effects |

Fonts: **Inter** (body), **Space Grotesk** (display), **JetBrains Mono** (code).

## License

MIT

---

# Português Brasileiro

## Visão Geral

AgroTrust é uma plataforma SaaS baseada em blockchain que fornece rastreabilidade ponta a ponta para a cadeia de suprimentos de grãos brasileiros. Cada transferência de custódia — do plantio à exportação — é registrada de forma imutável na blockchain Polygon PoS, com documentos completos armazenados no IPFS e hashes SHA-256 on-chain garantindo a integridade dos dados.

Construída como monorepo com três pacotes: smart contracts Solidity (Hardhat + OpenZeppelin UUPS), API REST NestJS e SPA React com interface HUD dark customizada inspirada no agronegócio.

## Arquitetura

```
┌──────────────────────────────────────────────────────────────┐
│                    CAMADA DE APRESENTAÇÃO                     │
│   React 18 + Vite 5 + Tailwind CSS 3 · Porta 5173           │
│   Estado Zustand · Verificação QR Code · Ícones Lucide       │
└──────────────────────────┬───────────────────────────────────┘
                           │  /api → proxy → localhost:3000
┌──────────────────────────┼───────────────────────────────────┐
│                       CAMADA DE API                           │
│   NestJS 10 · TypeScript · Auth JWT · Swagger /api/docs      │
│   PostgreSQL 16 · Redis 7 · ethers.js v6 · Pinata IPFS       │
└──────────────────────────┬───────────────────────────────────┘
                           │  Polygon RPC
┌──────────────────────────┼───────────────────────────────────┐
│                   CAMADA BLOCKCHAIN                           │
│   AgroTrust.sol · Solidity 0.8.20 · UUPS Upgradeable         │
│   Polygon PoS (137) · IPFS (Pinata) · OpenZeppelin v5        │
└──────────────────────────────────────────────────────────────┘
```

## Stack Tecnológica

| Camada | Tecnologia |
|--------|-----------|
| **Frontend** | React 18, TypeScript, Vite 5, Tailwind CSS 3, Zustand, Lucide React |
| **Backend** | NestJS 10, TypeScript, PostgreSQL 16, Redis 7, JWT (passport-jwt), Swagger |
| **Smart Contracts** | Solidity 0.8.20, Hardhat, OpenZeppelin Upgradeable (UUPS), AccessControl, Pausable |
| **Armazenamento** | IPFS via API Pinata |
| **Infraestrutura** | Docker, Docker Compose, npm Workspaces |

## Estrutura do Projeto

```
agrotrust/
├── packages/
│   ├── contracts/                    # Smart contracts Solidity
│   │   ├── contracts/AgroTrust.sol   # Contrato principal (UUPS, AccessControl)
│   │   ├── scripts/deploy.ts         # Script de deploy
│   │   └── test/                     # Testes Hardhat
│   ├── backend/                      # API NestJS
│   │   └── src/
│   │       ├── auth/                 # Autenticação JWT (registro, login, perfil)
│   │       ├── lotes/                # CRUD de lotes + eventos do ciclo de vida
│   │       ├── blockchain/           # Interação com Polygon, IPFS, hashing
│   │       ├── database/             # Pool de conexão PostgreSQL
│   │       └── health.controller.ts  # Endpoint de health check
│   └── frontend/                     # SPA React
│       └── src/
│           ├── pages/                # Dashboard, Lotes, CriarLote, Verificar, Login, Register
│           ├── components/           # Layout, sidebar, nav
│           ├── store/                # Estado Zustand (auth store)
│           └── api/                  # Cliente API Axios
├── docker-compose.yml                # Orquestração full stack
└── package.json                      # Raiz do monorepo npm workspaces
```

## Smart Contract: AgroTrust.sol

### Ciclo de Vida dos Estados

```
NAO_REGISTRADO → PLANTADO → INSUMO_REGISTRADO → COLHIDO
    → ARMAZENADO → VENDIDO → EMBARCADO → ENTREGUE
                                                    ↘ REJEITADO
```

### Papéis (Roles)

| Papel | Descrição |
|-------|-----------|
| `PRODUTOR_ROLE` | Registra plantio, insumos e colheita |
| `COOPERATIVA_ROLE` | Recebe e armazena lotes de grãos |
| `TRADER_ROLE` | Compra e transfere propriedade |
| `EXPORTADOR_ROLE` | Embarca e entrega a compradores internacionais |
| `LABORATORIO_ROLE` | Registra dados de qualidade/certificação |
| `AUDITOR_ROLE` | Acesso somente leitura para auditorias de conformidade |

### Propriedades Principais

- **Upgradeável** via padrão proxy UUPS
- **Pausable** para paradas de emergência
- **Controle de acesso** com permissões baseadas em roles
- **On-chain apenas hashes** (SHA-256) — dados completos no IPFS para eficiência de gas
- **Otimização:** 200 runs, `viaIR: true`

## Fluxo de Rastreabilidade

| Etapa | Ator | Ação | On-Chain | Off-Chain |
|-------|------|------|----------|-----------|
| 1 | Produtor | Cadastrar lote (dados de plantio) | Evento `LoteCriado` | Pin IPFS |
| 2 | Produtor | Registrar aplicação de insumo | Evento `EventoRegistrado(APLICACAO_INSUMO)` | Pin IPFS |
| 3 | Produtor | Registrar colheita | Evento `EventoRegistrado(COLHEITA)` | Pin IPFS |
| 4 | Cooperativa | Receber e inspecionar | Evento `EventoRegistrado(RECEBIMENTO)` | Pin IPFS |
| 5 | Cooperativa | Transferir para trader | Evento `TransferenciaRegistrada` | Pin IPFS |
| 6 | Exportador | Registrar embarque | Evento `EventoRegistrado(EMBARQUE)` | Pin IPFS |
| 7 | Exportador | Confirmar entrega | Evento `EventoRegistrado(ENTREGA)` | Pin IPFS |

Cada etapa gera: hash SHA-256 (on-chain) + documento completo (IPFS) + registro imutável na blockchain.

## Primeiros Passos

### Pré-requisitos

- Node.js 18+
- Docker & Docker Compose
- Git

### Início Rápido (Docker)

```bash
git clone https://github.com/sua-org/agrotrust.git
cd agrotrust
npm install
docker-compose up -d
```

Serviços:

| Serviço | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| API Backend | http://localhost:3000/api |
| Documentação Swagger | http://localhost:3000/api/docs |
| Nó Hardhat | http://localhost:8545 |
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |

### Desenvolvimento Local

```bash
# Instalar todas as dependências
npm install

# Iniciar contratos (nó Hardhat)
npm run dev:contracts

# Iniciar backend (NestJS com hot-reload)
npm run dev:backend

# Iniciar frontend (servidor Vite)
npm run dev:frontend
```

### Variáveis de Ambiente

```bash
cp packages/backend/.env.example packages/backend/.env
cp packages/frontend/.env.example packages/frontend/.env
```

Variáveis principais:

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `DATABASE_URL` | String de conexão PostgreSQL | `postgresql://postgres:postgres@localhost:5432/agrotrust` |
| `JWT_SECRET` | Segredo de assinatura JWT | — |
| `POLYGON_RPC_URL` | Endpoint RPC Polygon | `https://polygon-rpc.com` |
| `DEPLOYER_PRIVATE_KEY` | Chave privada da carteira para assinatura | — |
| `CONTRACT_ADDRESS` | Endereço do contrato AgroTrust deployado | — |
| `PINATA_API_KEY` | Chave de API Pinata IPFS | — |
| `PINATA_SECRET_KEY` | Segredo Pinata IPFS | — |
| `CORS_ORIGIN` | URL do frontend para CORS | `http://localhost:5173` |

## Referência de Scripts

```bash
# Raiz (monorepo)
npm run dev:contracts    # Iniciar nó Hardhat
npm run dev:backend      # Iniciar API NestJS
npm run dev:frontend     # Iniciar servidor Vite
npm run build            # Compilar todos os pacotes
npm run test             # Rodar todos os testes
npm run lint             # Lint em todos os pacotes

# Contratos
npm run compile          # Compilar Solidity
npm run test             # Rodar testes Hardhat
npm run deploy:mumbai    # Deploy na testnet Mumbai
npm run deploy:mainnet   # Deploy no Polygon mainnet

# Backend
npm run test             # Rodar testes unitários Jest
npm run test:cov         # Rodar com cobertura
npm run test:e2e         # Rodar testes end-to-end
npm run lint             # ESLint fix

# Frontend
npm run build            # Build TypeScript + Vite produção
npm run lint             # ESLint
```

## Endpoints da API

### Auth (`/api/auth`)

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/auth/register` | Registrar novo usuário |
| POST | `/auth/login` | Login (retorna JWT) |
| GET | `/auth/profile` | Obter perfil do usuário logado |

### Lotes (`/api/lotes`)

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/lotes` | Criar novo lote |
| GET | `/lotes` | Listar lotes do usuário (paginado) |
| GET | `/lotes/:id` | Obter detalhes do lote |
| GET | `/lotes/:id/eventos` | Obter eventos do lote |
| GET | `/lotes/:id/cadeia-custodia` | Obter cadeia de custódia completa |
| GET | `/lotes/:id/verificar?evento=&hash=` | Verificar integridade do evento |
| POST | `/lotes/:id/aplicacao` | Registrar aplicação de insumo |
| POST | `/lotes/:id/colheita` | Registrar colheita |
| POST | `/lotes/:id/recebimento` | Registrar recebimento |
| POST | `/lotes/:id/transferencia` | Registrar transferência de propriedade |

### Health

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/health` | Health check do serviço |

## Testes

```bash
# Backend: 6 suítes de teste, 57 testes unitários
cd packages/backend && npm test

# Contratos: testes Hardhat
cd packages/contracts && npm test

# Frontend: verificação TypeScript
cd packages/frontend && npm run build
```

## Sistema de Design

O frontend utiliza um tema HUD dark customizado inspirado no agronegócio:

| Token | Cor | Uso |
|-------|-----|-----|
| `soil` | `#8b7340` | Tons terrosos, fundos |
| `crop` | `#4caf50` | Verde primário (estados ativos) |
| `harvest` | `#ffc107` | Dourado/ âmbar (destaques, badges) |
| `terracotta` | `#ff5722` | Alerta/aviso (ações destrutivas) |
| `hud-bg` | `#0a0d08` | Fundo da página |
| `hud-panel` | `#111610` | Painéis glassmorphism |
| `hud-glow` | `#4caf50` | Efeitos de brilho neon |

Fontes: **Inter** (corpo), **Space Grotesk** (títulos), **JetBrains Mono** (código).

## Licença

MIT
