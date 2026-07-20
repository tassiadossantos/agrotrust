import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.module';
import { ethers } from 'ethers';

const AGROTRUST_ABI = [
  'event LoteCriado(bytes32 indexed idLote, address indexed produtor, bytes32 hashDadosIniciais, uint256 timestamp)',
  'event EventoRegistrado(bytes32 indexed idLote, uint8 indexed tipo, bytes32 hashDados, address indexed operador, uint256 timestamp)',
  'event TransferenciaRegistrada(bytes32 indexed idLote, address indexed de, address indexed para, uint256 timestamp)',
];

@Injectable()
export class BlockchainIndexer implements OnModuleInit {
  private readonly logger = new Logger(BlockchainIndexer.name);
  private provider: ethers.JsonRpcProvider;
  private contract: ethers.Contract;
  private isRunning = false;

  constructor(
    private configService: ConfigService,
    @Inject(DATABASE_POOL) private pool: Pool,
  ) {}

  async onModuleInit() {
    const rpcUrl = this.configService.get<string>(
      'POLYGON_RPC_URL',
      'https://polygon-rpc.com',
    );
    this.provider = new ethers.JsonRpcProvider(rpcUrl);

    const contractAddress = this.configService.get<string>('CONTRACT_ADDRESS');
    if (contractAddress) {
      this.contract = new ethers.Contract(
        contractAddress,
        AGROTRUST_ABI,
        this.provider,
      );
      this.logger.log(`Indexer connected to contract: ${contractAddress}`);
    }
  }

  async start() {
    if (!this.contract) {
      this.logger.warn('Contract not configured, indexer not starting');
      return;
    }

    if (this.isRunning) {
      this.logger.warn('Indexer already running');
      return;
    }

    this.isRunning = true;
    this.logger.log('Starting blockchain indexer...');

    // Backfill historical events
    await this.backfill();

    // Listen for new events
    this.contract.on(
      'LoteCriado',
      async (idLote, produtor, hashDadosIniciais, timestamp) => {
        await this.processLoteCriado(idLote, produtor, hashDadosIniciais, timestamp);
      },
    );

    this.contract.on(
      'EventoRegistrado',
      async (idLote, tipo, hashDados, operador, timestamp) => {
        await this.processEventoRegistrado(idLote, tipo, hashDados, operador, timestamp);
      },
    );

    this.contract.on(
      'TransferenciaRegistrada',
      async (idLote, de, para, timestamp) => {
        await this.processTransferencia(idLote, de, para, timestamp);
      },
    );

    this.logger.log('Indexer started successfully');
  }

  async stop() {
    if (!this.isRunning) return;

    this.isRunning = false;
    if (this.contract) {
      this.contract.removeAllListeners();
    }
    this.logger.log('Indexer stopped');
  }

  private async backfill() {
    this.logger.log('Starting backfill...');

    const lastProcessed = await this.getLastProcessedBlock();
    const fromBlock = lastProcessed || 0;

    try {
      const loteFilter = this.contract.filters.LoteCriado();
      const events = await this.contract.queryFilter(loteFilter, fromBlock);

      for (const event of events) {
        if ('args' in event) {
          await this.processLoteCriado(
            event.args[0],
            event.args[1],
            event.args[2],
            event.args[3],
          );
        }
      }

      this.logger.log(`Backfill completed: ${events.length} events processed`);
    } catch (error) {
      this.logger.error('Backfill failed:', error);
    }
  }

  private async processLoteCriado(
    idLote: string,
    produtor: string,
    hashDadosIniciais: string,
    timestamp: bigint,
  ) {
    const txHash = idLote; // In real implementation, get from event
    const blockNumber = await this.provider.getBlockNumber();

    await this.pool.query(
      `INSERT INTO blockchain_events_log (event_type, lote_id, data, block_number, tx_hash, log_index, processed)
       VALUES ('LOTE_CRIADO', $1, $2, $3, $4, 0, true)
       ON CONFLICT (tx_hash, log_index) DO NOTHING`,
      [
        idLote,
        JSON.stringify({ produtor, hashDadosIniciais, timestamp: timestamp.toString() }),
        blockNumber,
        txHash,
      ],
    );

    this.logger.log(`LoteCriado indexed: ${idLote}`);
  }

  private async processEventoRegistrado(
    idLote: string,
    tipo: number,
    hashDados: string,
    operador: string,
    timestamp: bigint,
  ) {
    const blockNumber = await this.provider.getBlockNumber();
    const txHash = `0x${crypto.randomBytes(32).toString('hex')}`; // Mock

    await this.pool.query(
      `INSERT INTO blockchain_events_log (event_type, lote_id, data, block_number, tx_hash, log_index, processed)
       VALUES ($1, $2, $3, $4, $5, 0, true)
       ON CONFLICT (tx_hash, log_index) DO NOTHING`,
      [
        `EVENTO_${tipo}`,
        idLote,
        JSON.stringify({ tipo, hashDados, operador, timestamp: timestamp.toString() }),
        blockNumber,
        txHash,
      ],
    );

    this.logger.log(`EventoRegistrado indexed: ${idLote} - tipo ${tipo}`);
  }

  private async processTransferencia(
    idLote: string,
    de: string,
    para: string,
    timestamp: bigint,
  ) {
    const blockNumber = await this.provider.getBlockNumber();
    const txHash = `0x${crypto.randomBytes(32).toString('hex')}`; // Mock

    await this.pool.query(
      `INSERT INTO blockchain_events_log (event_type, lote_id, data, block_number, tx_hash, log_index, processed)
       VALUES ('TRANSFERENCIA', $1, $2, $3, $4, 0, true)
       ON CONFLICT (tx_hash, log_index) DO NOTHING`,
      [
        idLote,
        JSON.stringify({ de, para, timestamp: timestamp.toString() }),
        blockNumber,
        txHash,
      ],
    );

    this.logger.log(`Transferencia indexed: ${idLote}`);
  }

  private async getLastProcessedBlock(): Promise<number | null> {
    const result = await this.pool.query(
      'SELECT MAX(block_number) as max_block FROM blockchain_events_log WHERE processed = true',
    );

    return result.rows[0]?.max_block || null;
  }
}
