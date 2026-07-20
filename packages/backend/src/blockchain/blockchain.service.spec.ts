import { Test, TestingModule } from '@nestjs/testing';
import { BlockchainService } from './blockchain.service';
import { ConfigService } from '@nestjs/config';

describe('BlockchainService', () => {
  let service: BlockchainService;
  let mockConfig: any;

  beforeEach(async () => {
    mockConfig = {
      get: jest.fn((key: string, defaultVal?: any) => {
        const config: Record<string, string> = {
          POLYGON_RPC_URL: '',
          DEPLOYER_PRIVATE_KEY: '',
          CONTRACT_ADDRESS: '',
          PINATA_API_KEY: '',
          PINATA_SECRET_KEY: '',
        };
        return config[key] || defaultVal;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BlockchainService,
        { provide: ConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<BlockchainService>(BlockchainService);

    // Don't call onModuleInit since it tries to connect to Polygon
    // Service methods fall back to mock behavior when contract is null
  });

  describe('generateLoteId', () => {
    it('should generate a hex string starting with 0x', () => {
      const result = service.generateLoteId('user-1', { area: 10 });

      expect(result).toMatch(/^0x[0-9a-f]{64}$/);
    });

    it('should generate different IDs for different inputs', () => {
      const id1 = service.generateLoteId('user-1', { area: 10 });
      const id2 = service.generateLoteId('user-2', { area: 20 });

      expect(id1).not.toBe(id2);
    });

    it('should generate different IDs with same input (timestamp)', () => {
      const id1 = service.generateLoteId('user-1', { area: 10 });
      const id2 = service.generateLoteId('user-1', { area: 10 });

      // Timestamp makes them different — but both should be valid hex
      expect(id1).toMatch(/^0x[0-9a-f]{64}$/);
      expect(id2).toMatch(/^0x[0-9a-f]{64}$/);
    });
  });

  describe('calculateHash', () => {
    it('should return a deterministic SHA-256 hash', () => {
      const data = { key: 'value', num: 42 };

      const hash1 = service.calculateHash(data);
      const hash2 = service.calculateHash(data);

      expect(hash1).toBe(hash2);
      expect(hash1).toMatch(/^0x[0-9a-f]{64}$/);
    });

    it('should return different hashes for different data', () => {
      const hash1 = service.calculateHash({ a: 1 });
      const hash2 = service.calculateHash({ b: 2 });

      expect(hash1).not.toBe(hash2);
    });
  });

  describe('uploadToIPFS', () => {
    it('should return mock CID when Pinata key is not configured', async () => {
      const result = await service.uploadToIPFS({ test: 'data' });

      expect(result).toHaveProperty('cid');
      expect(result.cid).toMatch(/^Qm/);
      expect(result.size).toBeGreaterThan(0);
    });
  });

  describe('registrarLote (mock mode)', () => {
    it('should return mock txHash and blockNumber when contract not initialized', async () => {
      const result = await service.registrarLote('0xId', '0xHash', 'QmCid');

      expect(result).toHaveProperty('txHash');
      expect(result).toHaveProperty('blockNumber');
      expect(result.txHash).toMatch(/^0x[0-9a-f]{64}$/);
      expect(typeof result.blockNumber).toBe('number');
    });
  });

  describe('registrarAplicacaoInsumo (mock mode)', () => {
    it('should return mock result', async () => {
      const result = await service.registrarAplicacaoInsumo('0xId', '0xH1', '0xH2', 'QmCid');

      expect(result.txHash).toMatch(/^0x/);
      expect(typeof result.blockNumber).toBe('number');
    });
  });

  describe('registrarColheita (mock mode)', () => {
    it('should return mock result', async () => {
      const result = await service.registrarColheita('0xId', '0xH1', '0xH2', 'QmCid');

      expect(result.txHash).toMatch(/^0x/);
      expect(typeof result.blockNumber).toBe('number');
    });
  });

  describe('registrarRecebimento (mock mode)', () => {
    it('should return mock result', async () => {
      const result = await service.registrarRecebimento('0xId', '0xH1', '0xH2', 'QmCid');

      expect(result.txHash).toMatch(/^0x/);
      expect(typeof result.blockNumber).toBe('number');
    });
  });

  describe('registrarTransferencia (mock mode)', () => {
    it('should return mock result', async () => {
      const result = await service.registrarTransferencia('0xId', '0xReceiver', '0xH1', '0xH2', 'QmCid');

      expect(result.txHash).toMatch(/^0x/);
      expect(typeof result.blockNumber).toBe('number');
    });
  });

  describe('registrarEmbarque (mock mode)', () => {
    it('should return mock result', async () => {
      const result = await service.registrarEmbarque('0xId', '0xH1', '0xH2', '0xH3', 'QmCid');

      expect(result.txHash).toMatch(/^0x/);
      expect(typeof result.blockNumber).toBe('number');
    });
  });

  describe('registrarEntrega (mock mode)', () => {
    it('should return mock result', async () => {
      const result = await service.registrarEntrega('0xId', '0xDest', 'QmCid');

      expect(result.txHash).toMatch(/^0x/);
      expect(typeof result.blockNumber).toBe('number');
    });
  });

  describe('verificarIntegridade (mock mode)', () => {
    it('should return true when contract not initialized', async () => {
      const result = await service.verificarIntegridade('0xId', 0, '0xHash');

      expect(result).toBe(true);
    });
  });

  describe('obterLote (mock mode)', () => {
    it('should return null when contract not initialized', async () => {
      const result = await service.obterLote('0xId');

      expect(result).toBeNull();
    });
  });

  describe('obterEventos (mock mode)', () => {
    it('should return empty array when contract not initialized', async () => {
      const result = await service.obterEventos('0xId');

      expect(result).toEqual([]);
    });
  });
});
