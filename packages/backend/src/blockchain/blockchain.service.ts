import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ethers } from 'ethers';
import * as crypto from 'crypto';

// ABI do contrato AgroTrust (só as funções necessárias)
const AGROTRUST_ABI = [
  'function registrarLote(bytes32 _idLote, bytes32 _hashDadosIniciais, string _ipfsCID) external',
  'function registrarAplicacaoInsumo(bytes32 _idLote, bytes32 _hashAplicacao, bytes32 _hashDocumentoFiscal, string _ipfsCID) external',
  'function registrarColheita(bytes32 _idLote, bytes32 _hashColheita, bytes32 _hashDocumentoColheita, string _ipfsCID) external',
  'function registrarRecebimento(bytes32 _idLote, bytes32 _hashRecebimento, bytes32 _hashLaudo, string _ipfsCID) external',
  'function registrarTransferencia(bytes32 _idLote, address _para, bytes32 _hashContrato, bytes32 _hashPreco, string _ipfsCID) external',
  'function registrarEmbarque(bytes32 _idLote, bytes32 _hashEmbarque, bytes32 _hashBL, bytes32 _hashCertificado, string _ipfsCID) external',
  'function registrarEntrega(bytes32 _idLote, bytes32 _hashDestino, string _ipfsCID) external',
  'function verificarIntegridade(bytes32 _idLote, uint256 _indiceEvento, bytes32 _hashFornecido) view returns (bool)',
  'function obterLote(bytes32 _idLote) view returns (tuple(bytes32 id, address produtor, uint8 status, bytes32 hashDadosIniciais, uint256 timestampCriacao, uint256 timestampUltimaAtualizacao, bool ativo))',
  'function obterEventos(bytes32 _idLote) view returns (tuple(bytes32 hashDados, bytes32 hashDocumento, address operador, uint8 tipo, uint256 timestamp, uint8 statusNovo, string ipfsCID)[])',
  'event LoteCriado(bytes32 indexed idLote, address indexed produtor, bytes32 hashDadosIniciais, uint256 timestamp)',
  'event EventoRegistrado(bytes32 indexed idLote, uint8 indexed tipo, bytes32 hashDados, address indexed operador, uint256 timestamp)',
  'event TransferenciaRegistrada(bytes32 indexed idLote, address indexed de, address indexed para, uint256 timestamp)',
];

interface IPFSResult {
  cid: string;
  size: number;
}

interface TxResult {
  txHash: string;
  blockNumber: number;
}

@Injectable()
export class BlockchainService implements OnModuleInit {
  private readonly logger = new Logger(BlockchainService.name);
  private provider: ethers.JsonRpcProvider;
  private wallet: ethers.Wallet;
  private contract: ethers.Contract;
  private pinataApiKey: string;
  private pinataSecretKey: string;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    // Initialize Polygon provider
    const rpcUrl = this.configService.get<string>(
      'POLYGON_RPC_URL',
      'https://polygon-rpc.com',
    );
    this.provider = new ethers.JsonRpcProvider(rpcUrl);

    // Initialize wallet
    const privateKey = this.configService.get<string>('DEPLOYER_PRIVATE_KEY');
    if (privateKey) {
      this.wallet = new ethers.Wallet(privateKey, this.provider);
    }

    // Initialize contract
    const contractAddress = this.configService.get<string>('CONTRACT_ADDRESS');
    if (contractAddress && this.wallet) {
      this.contract = new ethers.Contract(
        contractAddress,
        AGROTRUST_ABI,
        this.wallet,
      );
      this.logger.log(`Contract connected at: ${contractAddress}`);
    }

    // Pinata credentials
    this.pinataApiKey = this.configService.get<string>('PINATA_API_KEY', '');
    this.pinataSecretKey = this.configService.get<string>(
      'PINATA_SECRET_KEY',
      '',
    );
  }

  /**
   * Generate a unique lote ID using SHA-256
   */
  generateLoteId(userId: string, dados: Record<string, any>): string {
    const data = JSON.stringify({ userId, dados, timestamp: Date.now() });
    const hash = crypto.createHash('sha256').update(data).digest('hex');
    return `0x${hash}`;
  }

  /**
   * Calculate SHA-256 hash of data
   */
  calculateHash(data: Record<string, any>): string {
    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(data))
      .digest('hex');
    return `0x${hash}`;
  }

  /**
   * Upload data to IPFS via Pinata
   */
  async uploadToIPFS(data: Record<string, any>): Promise<IPFSResult> {
    if (!this.pinataApiKey) {
      // Mock for development
      const mockCid = `Qm${crypto.randomBytes(22).toString('base64url').slice(0, 44)}`;
      return { cid: mockCid, size: JSON.stringify(data).length };
    }

    const response = await fetch(
      'https://api.pinata.cloud/pinning/pinJSONToIPFS',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          pinata_api_key: this.pinataApiKey,
          pinata_secret_api_key: this.pinataSecretKey,
        },
        body: JSON.stringify({
          pinataContent: data,
          pinataMetadata: {
            name: `agrotrust-${Date.now()}`,
          },
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`IPFS upload failed: ${response.statusText}`);
    }

    const result = await response.json();
    return {
      cid: result.IpfsHash,
      size: result.PinSize,
    };
  }

  /**
   * Fetch data from IPFS
   */
  async fetchFromIPFS(cid: string): Promise<Record<string, any>> {
    const response = await fetch(
      `https://gateway.pinata.cloud/ipfs/${cid}`,
    );

    if (!response.ok) {
      throw new Error(`IPFS fetch failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Register a new lote on blockchain
   */
  async registrarLote(
    idLote: string,
    hashDados: string,
    ipfsCID: string,
  ): Promise<TxResult> {
    if (!this.contract) {
      this.logger.warn('Contract not initialized, using mock');
      return {
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        blockNumber: Math.floor(Math.random() * 1000000),
      };
    }

    const tx = await this.contract.registrarLote(
      idLote,
      hashDados,
      ipfsCID,
    );
    const receipt = await tx.wait();

    this.logger.log(`Lote registered: ${receipt.hash}`);

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  }

  /**
   * Register application of input on blockchain
   */
  async registrarAplicacaoInsumo(
    idLote: string,
    hashAplicacao: string,
    hashDocumentoFiscal: string,
    ipfsCID: string,
  ): Promise<TxResult> {
    if (!this.contract) {
      return {
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        blockNumber: Math.floor(Math.random() * 1000000),
      };
    }

    const tx = await this.contract.registrarAplicacaoInsumo(
      idLote,
      hashAplicacao,
      hashDocumentoFiscal,
      ipfsCID,
    );
    const receipt = await tx.wait();

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  }

  /**
   * Register harvest on blockchain
   */
  async registrarColheita(
    idLote: string,
    hashColheita: string,
    hashDocumentoColheita: string,
    ipfsCID: string,
  ): Promise<TxResult> {
    if (!this.contract) {
      return {
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        blockNumber: Math.floor(Math.random() * 1000000),
      };
    }

    const tx = await this.contract.registrarColheita(
      idLote,
      hashColheita,
      hashDocumentoColheita,
      ipfsCID,
    );
    const receipt = await tx.wait();

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  }

  /**
   * Register reception at cooperative on blockchain
   */
  async registrarRecebimento(
    idLote: string,
    hashRecebimento: string,
    hashLaudo: string,
    ipfsCID: string,
  ): Promise<TxResult> {
    if (!this.contract) {
      return {
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        blockNumber: Math.floor(Math.random() * 1000000),
      };
    }

    const tx = await this.contract.registrarRecebimento(
      idLote,
      hashRecebimento,
      hashLaudo,
      ipfsCID,
    );
    const receipt = await tx.wait();

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  }

  /**
   * Register property transfer on blockchain
   */
  async registrarTransferencia(
    idLote: string,
    para: string,
    hashContrato: string,
    hashPreco: string,
    ipfsCID: string,
  ): Promise<TxResult> {
    if (!this.contract) {
      return {
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        blockNumber: Math.floor(Math.random() * 1000000),
      };
    }

    const tx = await this.contract.registrarTransferencia(
      idLote,
      para,
      hashContrato,
      hashPreco,
      ipfsCID,
    );
    const receipt = await tx.wait();

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  }

  /**
   * Register shipment on blockchain
   */
  async registrarEmbarque(
    idLote: string,
    hashEmbarque: string,
    hashBL: string,
    hashCertificado: string,
    ipfsCID: string,
  ): Promise<TxResult> {
    if (!this.contract) {
      return {
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        blockNumber: Math.floor(Math.random() * 1000000),
      };
    }

    const tx = await this.contract.registrarEmbarque(
      idLote,
      hashEmbarque,
      hashBL,
      hashCertificado,
      ipfsCID,
    );
    const receipt = await tx.wait();

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  }

  /**
   * Register delivery on blockchain
   */
  async registrarEntrega(
    idLote: string,
    hashDestino: string,
    ipfsCID: string,
  ): Promise<TxResult> {
    if (!this.contract) {
      return {
        txHash: `0x${crypto.randomBytes(32).toString('hex')}`,
        blockNumber: Math.floor(Math.random() * 1000000),
      };
    }

    const tx = await this.contract.registrarEntrega(idLote, hashDestino, ipfsCID);
    const receipt = await tx.wait();

    return {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    };
  }

  /**
   * Verify integrity of event data
   */
  async verificarIntegridade(
    idLote: string,
    indiceEvento: number,
    hashFornecido: string,
  ): Promise<boolean> {
    if (!this.contract) {
      // Mock verification for development
      return true;
    }

    return this.contract.verificarIntegridade(
      idLote,
      indiceEvento,
      hashFornecido,
    );
  }

  /**
   * Get lote from blockchain
   */
  async obterLote(idLote: string) {
    if (!this.contract) {
      return null;
    }

    return this.contract.obterLote(idLote);
  }

  /**
   * Get events from blockchain
   */
  async obterEventos(idLote: string) {
    if (!this.contract) {
      return [];
    }

    return this.contract.obterEventos(idLote);
  }

  /**
   * Get current block number
   */
  async getCurrentBlock(): Promise<number> {
    return this.provider.getBlockNumber();
  }

  /**
   * Get transaction receipt
   */
  async getTxReceipt(txHash: string) {
    return this.provider.getTransactionReceipt(txHash);
  }
}
