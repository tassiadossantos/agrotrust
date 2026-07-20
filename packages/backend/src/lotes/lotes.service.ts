import { Inject, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.module';
import { BlockchainService } from '../blockchain/blockchain.service';

export interface CreateLoteDto {
  cultivar: string;
  dataPlantio: string;
  quantidadePrevista: number;
  dadosPlantio: Record<string, any>;
}

export interface RegistrarAplicacaoDto {
  loteId: string;
  produtoAplicado: string;
  registroMAPA: string;
  doseAplicada: string;
  dataAplicacao: string;
  condicoesClimaticas: string;
  equipamento: string;
  dadosAplicacao: Record<string, any>;
  notaFiscal: Record<string, any>;
}

export interface RegistrarColheitaDto {
  loteId: string;
  pesoBruto: number;
  pesoLiquido: number;
  umidade: number;
  impurezas: number;
  dadosColheita: Record<string, any>;
  notaFiscal: Record<string, any>;
}

export interface RegistrarRecebimentoDto {
  loteId: string;
  pesoRecebido: number;
  qualidade: string;
  testeGrãos: Record<string, any>;
  armazemDestino: string;
  dadosRecebimento: Record<string, any>;
  laudoLaboratorial: Record<string, any>;
}

export interface RegistrarTransferenciaDto {
  loteId: string;
  paraAddress: string;
  contratoComercial: Record<string, any>;
  precoNegociado: number;
  moeda: string;
  dadosContrato: Record<string, any>;
}

@Injectable()
export class LotesService {
  constructor(
    @Inject(DATABASE_POOL) private pool: Pool,
    private blockchainService: BlockchainService,
  ) {}

  async criarLote(userId: string, dto: CreateLoteDto) {
    // Get producer info
    const producerResult = await this.pool.query(
      'SELECT id FROM produtores WHERE user_id = $1',
      [userId],
    );

    if (producerResult.rows.length === 0) {
      throw new BadRequestException('Usuario nao e produtor registrado');
    }

    const produtorId = producerResult.rows[0].id;

    // Generate blockchain ID
    const blockchainId = this.blockchainService.generateLoteId(
      userId,
      dto.dadosPlantio,
    );

    // Calculate hash of initial data
    const hashDados = this.blockchainService.calculateHash(dto.dadosPlantio);

    // Upload to IPFS
    const ipfsResult = await this.blockchainService.uploadToIPFS({
      ...dto.dadosPlantio,
      cultivar: dto.cultivar,
      dataPlantio: dto.dataPlantio,
      quantidadePrevista: dto.quantidadePrevista,
    });

    // Register on blockchain
    const txResult = await this.blockchainService.registrarLote(
      blockchainId,
      hashDados,
      ipfsResult.cid,
    );

    // Save to database
    const result = await this.pool.query(
      `INSERT INTO lotes (blockchain_id, produtor_id, status, hash_dados_iniciais, ipfs_cid, cultivar, data_plantio, quantidade_prevista, block_number, tx_hash)
       VALUES ($1, $2, 'PLANTADO', $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        blockchainId,
        produtorId,
        hashDados,
        ipfsResult.cid,
        dto.cultivar,
        dto.dataPlantio,
        dto.quantidadePrevista,
        txResult.blockNumber,
        txResult.txHash,
      ],
    );

    return {
      lote: result.rows[0],
      blockchain: {
        txHash: txResult.txHash,
        blockNumber: txResult.blockNumber,
      },
    };
  }

  async registrarAplicacaoInsumo(userId: string, dto: RegistrarAplicacaoDto) {
    const lote = await this.getLoteById(dto.loteId);

    // Verify ownership
    const producerResult = await this.pool.query(
      'SELECT id FROM produtores WHERE user_id = $1',
      [userId],
    );

    if (producerResult.rows.length === 0 || producerResult.rows[0].id !== lote.produtor_id) {
      throw new BadRequestException('Usuario nao e o produtor deste lote');
    }

    const hashAplicacao = this.blockchainService.calculateHash(dto.dadosAplicacao);
    const hashNF = this.blockchainService.calculateHash(dto.notaFiscal);

    const ipfsResult = await this.blockchainService.uploadToIPFS({
      ...dto.dadosAplicacao,
      notaFiscal: dto.notaFiscal,
    });

    const txResult = await this.blockchainService.registrarAplicacaoInsumo(
      lote.blockchain_id,
      hashAplicacao,
      hashNF,
      ipfsResult.cid,
    );

    // Save event
    await this.pool.query(
      `INSERT INTO eventos (lote_id, tipo, hash_dados, hash_documento, operador_address, ipfs_cid, block_number, tx_hash, timestamp_block)
       VALUES ($1, 'APLICACAO_INSUMO', $2, $3, $4, $5, $6, $7, NOW())`,
      [lote.id, hashAplicacao, hashNF, await this.getBlockchainAddress(userId), ipfsResult.cid, txResult.blockNumber, txResult.txHash],
    );

    return {
      success: true,
      blockchain: {
        txHash: txResult.txHash,
        blockNumber: txResult.blockNumber,
      },
    };
  }

  async registrarColheita(userId: string, dto: RegistrarColheitaDto) {
    const lote = await this.getLoteById(dto.loteId);

    const producerResult = await this.pool.query(
      'SELECT id FROM produtores WHERE user_id = $1',
      [userId],
    );

    if (producerResult.rows.length === 0 || producerResult.rows[0].id !== lote.produtor_id) {
      throw new BadRequestException('Usuario nao e o produtor deste lote');
    }

    const hashColheita = this.blockchainService.calculateHash(dto.dadosColheita);
    const hashNF = this.blockchainService.calculateHash(dto.notaFiscal);

    const ipfsResult = await this.blockchainService.uploadToIPFS({
      ...dto.dadosColheita,
      notaFiscal: dto.notaFiscal,
    });

    const txResult = await this.blockchainService.registrarColheita(
      lote.blockchain_id,
      hashColheita,
      hashNF,
      ipfsResult.cid,
    );

    await this.pool.query(
      `INSERT INTO eventos (lote_id, tipo, hash_dados, hash_documento, operador_address, ipfs_cid, block_number, tx_hash, timestamp_block)
       VALUES ($1, 'COLHEITA', $2, $3, $4, $5, $6, $7, NOW())`,
      [lote.id, hashColheita, hashNF, await this.getBlockchainAddress(userId), ipfsResult.cid, txResult.blockNumber, txResult.txHash],
    );

    return {
      success: true,
      blockchain: {
        txHash: txResult.txHash,
        blockNumber: txResult.blockNumber,
      },
    };
  }

  async registrarRecebimento(userId: string, dto: RegistrarRecebimentoDto) {
    const lote = await this.getLoteById(dto.loteId);

    const coopResult = await this.pool.query(
      'SELECT id FROM cooperativas WHERE user_id = $1',
      [userId],
    );

    if (coopResult.rows.length === 0) {
      throw new BadRequestException('Usuario nao e cooperativa registrada');
    }

    const hashRecebimento = this.blockchainService.calculateHash(dto.dadosRecebimento);
    const hashLaudo = this.blockchainService.calculateHash(dto.laudoLaboratorial);

    const ipfsResult = await this.blockchainService.uploadToIPFS({
      ...dto.dadosRecebimento,
      laudoLaboratorial: dto.laudoLaboratorial,
    });

    const txResult = await this.blockchainService.registrarRecebimento(
      lote.blockchain_id,
      hashRecebimento,
      hashLaudo,
      ipfsResult.cid,
    );

    await this.pool.query(
      `INSERT INTO eventos (lote_id, tipo, hash_dados, hash_documento, operador_address, ipfs_cid, block_number, tx_hash, timestamp_block)
       VALUES ($1, 'RECEBIMENTO', $2, $3, $4, $5, $6, $7, NOW())`,
      [lote.id, hashRecebimento, hashLaudo, await this.getBlockchainAddress(userId), ipfsResult.cid, txResult.blockNumber, txResult.txHash],
    );

    return {
      success: true,
      blockchain: {
        txHash: txResult.txHash,
        blockNumber: txResult.blockNumber,
      },
    };
  }

  async registrarTransferencia(userId: string, dto: RegistrarTransferenciaDto) {
    const lote = await this.getLoteById(dto.loteId);

    const hashContrato = this.blockchainService.calculateHash(dto.dadosContrato);
    const hashPreco = this.blockchainService.calculateHash({
      preco: dto.precoNegociado,
      moeda: dto.moeda,
      data: new Date().toISOString(),
    });

    const ipfsResult = await this.blockchainService.uploadToIPFS({
      ...dto.dadosContrato,
      preco: dto.precoNegociado,
      moeda: dto.moeda,
    });

    const txResult = await this.blockchainService.registrarTransferencia(
      lote.blockchain_id,
      dto.paraAddress,
      hashContrato,
      hashPreco,
      ipfsResult.cid,
    );

    await this.pool.query(
      `INSERT INTO transferencias (lote_id, de_address, para_address, hash_contrato, hash_preco, block_number, tx_hash, timestamp_block)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [lote.id, await this.getBlockchainAddress(userId), dto.paraAddress, hashContrato, hashPreco, txResult.blockNumber, txResult.txHash],
    );

    return {
      success: true,
      blockchain: {
        txHash: txResult.txHash,
        blockNumber: txResult.blockNumber,
      },
    };
  }

  async verificarIntegridade(loteId: string, indiceEvento: number, hashFornecido: string) {
    const lote = await this.getLoteById(loteId);

    const resultado = await this.blockchainService.verificarIntegridade(
      lote.blockchain_id,
      indiceEvento,
      hashFornecido,
    );

    return {
      loteId,
      indiceEvento,
      resultado,
      timestamp: new Date().toISOString(),
    };
  }

  async obterLote(loteId: string) {
    return this.getLoteById(loteId);
  }

  async obterEventosLote(loteId: string) {
    const result = await this.pool.query(
      'SELECT * FROM eventos WHERE lote_id = $1 ORDER BY created_at ASC',
      [loteId],
    );
    return result.rows;
  }

  async obterCadeiaCustodia(loteId: string) {
    const lote = await this.getLoteById(loteId);
    const eventos = await this.obterEventosLote(loteId);

    const transferencias = await this.pool.query(
      'SELECT * FROM transferencias WHERE lote_id = $1 ORDER BY created_at ASC',
      [loteId],
    );

    return {
      lote,
      eventos,
      transferencias: transferencias.rows,
      totalEventos: eventos.length,
      totalTransferencias: transferencias.rows.length,
    };
  }

  async listarLotes(userId: string, page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const result = await this.pool.query(
      `SELECT l.* FROM lotes l
       JOIN produtores p ON l.produtor_id = p.id
       WHERE p.user_id = $1
       ORDER BY l.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset],
    );

    const countResult = await this.pool.query(
      `SELECT COUNT(*) FROM lotes l
       JOIN produtores p ON l.produtor_id = p.id
       WHERE p.user_id = $1`,
      [userId],
    );

    return {
      lotes: result.rows,
      total: parseInt(countResult.rows[0].count),
      page,
      limit,
      totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit),
    };
  }

  private async getLoteById(loteId: string) {
    const result = await this.pool.query(
      'SELECT * FROM lotes WHERE id = $1',
      [loteId],
    );

    if (result.rows.length === 0) {
      throw new NotFoundException('Lote nao encontrado');
    }

    return result.rows[0];
  }

  private async getBlockchainAddress(userId: string): Promise<string> {
    const result = await this.pool.query(
      'SELECT wallet_address FROM users WHERE id = $1',
      [userId],
    );

    return result.rows[0]?.wallet_address || '';
  }
}
