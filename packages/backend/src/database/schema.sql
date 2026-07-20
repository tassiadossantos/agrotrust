-- AgroTrust Database Schema
-- PostgreSQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('PRODUTOR', 'COOPERATIVA', 'TRADER', 'EXPORTADOR', 'LABORATORIO', 'AUDITOR')),
    wallet_address VARCHAR(42),
    cpf_cnpj VARCHAR(20),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Producers table
CREATE TABLE produtores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    nome_fazenda VARCHAR(255) NOT NULL,
    endereco TEXT,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    car_number VARCHAR(50), -- Cadastro Ambiental Rural
    inscricao_estadual VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Cooperatives table
CREATE TABLE cooperativas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    razao_social VARCHAR(255) NOT NULL,
    cnpj VARCHAR(20) UNIQUE NOT NULL,
    endereco TEXT,
    capacidade_armazenagem DECIMAL(15, 2), -- em toneladas
    certificacoes TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Traders table
CREATE TABLE traders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    razao_social VARCHAR(255) NOT NULL,
    cnpj VARCHAR(20) UNIQUE NOT NULL,
    endereco TEXT,
    licenca_comercio VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Lotes table
CREATE TABLE lotes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blockchain_id VARCHAR(66) UNIQUE NOT NULL, -- bytes32 hex
    produtor_id UUID NOT NULL REFERENCES produtores(id),
    status VARCHAR(50) NOT NULL DEFAULT 'PLANTADO',
    hash_dados_iniciais VARCHAR(66) NOT NULL, -- SHA-256 hash
    ipfs_cid VARCHAR(255) NOT NULL,
    cultivar VARCHAR(100),
    data_plantio DATE,
    quantidade_prevista DECIMAL(15, 2), -- em kg
    block_number BIGINT,
    tx_hash VARCHAR(66),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Eventos table (blockchain events index)
CREATE TABLE eventos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lote_id UUID NOT NULL REFERENCES lotes(id) ON DELETE CASCADE,
    tipo VARCHAR(50) NOT NULL,
    hash_dados VARCHAR(66) NOT NULL,
    hash_documento VARCHAR(66),
    operador_address VARCHAR(42) NOT NULL,
    ipfs_cid VARCHAR(255),
    block_number BIGINT,
    tx_hash VARCHAR(66) NOT NULL,
    timestamp_block TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Transferencias table
CREATE TABLE transferencias (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lote_id UUID NOT NULL REFERENCES lotes(id) ON DELETE CASCADE,
    de_address VARCHAR(42) NOT NULL,
    para_address VARCHAR(42) NOT NULL,
    hash_contrato VARCHAR(66),
    hash_preco VARCHAR(66),
    block_number BIGINT,
    tx_hash VARCHAR(66) NOT NULL,
    timestamp_block TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents table (off-chain storage metadata)
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lote_id UUID REFERENCES lotes(id) ON DELETE SET NULL,
    tipo VARCHAR(50) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    ipfs_cid VARCHAR(255) NOT NULL,
    hash_sha256 VARCHAR(66) NOT NULL,
    tamanho_bytes BIGINT,
    mime_type VARCHAR(100),
    uploaded_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Blockchain events log (for indexer)
CREATE TABLE blockchain_events_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(50) NOT NULL,
    lote_id VARCHAR(66),
    data JSONB NOT NULL,
    block_number BIGINT NOT NULL,
    tx_hash VARCHAR(66) NOT NULL,
    log_index INT NOT NULL,
    processed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tx_hash, log_index)
);

-- Indexes
CREATE INDEX idx_lotes_produtor ON lotes(produtor_id);
CREATE INDEX idx_lotes_status ON lotes(status);
CREATE INDEX idx_lotes_blockchain_id ON lotes(blockchain_id);
CREATE INDEX idx_eventos_lote ON eventos(lote_id);
CREATE INDEX idx_eventos_tipo ON eventos(tipo);
CREATE INDEX idx_transferencias_lote ON transferencias(lote_id);
CREATE INDEX idx_documents_lote ON documents(lote_id);
CREATE INDEX idx_blockchain_events_log_processed ON blockchain_events_log(processed);
CREATE INDEX idx_blockchain_events_log_lote ON blockchain_events_log(lote_id);

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_lotes_updated_at BEFORE UPDATE ON lotes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_produtores_updated_at BEFORE UPDATE ON produtores
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cooperativas_updated_at BEFORE UPDATE ON cooperativas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
