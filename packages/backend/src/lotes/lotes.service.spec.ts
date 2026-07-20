import { Test, TestingModule } from '@nestjs/testing';
import { LotesService } from './lotes.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DATABASE_POOL } from '../database/database.module';

describe('LotesService', () => {
  let service: LotesService;
  let mockPool: any;
  let mockBlockchain: any;

  const mockLote = {
    id: 'lote-1',
    blockchain_id: '0xabc123',
    produtor_id: 'prod-1',
    status: 'PLANTADO',
    hash_dados_iniciais: '0xhash1',
    ipfs_cid: 'QmCid1',
    cultivar: 'Soja',
    data_plantio: '2025-01-15',
    quantidade_prevista: 1000,
    block_number: 12345,
    tx_hash: '0xtx1',
  };

  beforeEach(async () => {
    mockPool = { query: jest.fn() };
    mockBlockchain = {
      generateLoteId: jest.fn().mockReturnValue('0xgenerated'),
      calculateHash: jest.fn().mockReturnValue('0xhash'),
      uploadToIPFS: jest.fn().mockResolvedValue({ cid: 'QmMock', size: 100 }),
      registrarLote: jest.fn().mockResolvedValue({ txHash: '0xtxhash', blockNumber: 999 }),
      registrarAplicacaoInsumo: jest.fn().mockResolvedValue({ txHash: '0xtx2', blockNumber: 1000 }),
      registrarColheita: jest.fn().mockResolvedValue({ txHash: '0xtx3', blockNumber: 1001 }),
      registrarRecebimento: jest.fn().mockResolvedValue({ txHash: '0xtx4', blockNumber: 1002 }),
      registrarTransferencia: jest.fn().mockResolvedValue({ txHash: '0xtx5', blockNumber: 1003 }),
      verificarIntegridade: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LotesService,
        { provide: DATABASE_POOL, useValue: mockPool },
        { provide: BlockchainService, useValue: mockBlockchain },
      ],
    }).compile();

    service = module.get<LotesService>(LotesService);
  });

  describe('criarLote', () => {
    it('should create a lote successfully', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [{ id: 'prod-1' }] }) // producer lookup
        .mockResolvedValueOnce({ rows: [mockLote] }); // insert lote

      const result = await service.criarLote('user-1', {
        cultivar: 'Soja',
        dataPlantio: '2025-01-15',
        quantidadePrevista: 1000,
        dadosPlantio: { area: 10 },
      });

      expect(result.lote).toEqual(mockLote);
      expect(result.blockchain.txHash).toBe('0xtxhash');
      expect(mockBlockchain.registrarLote).toHaveBeenCalled();
      expect(mockPool.query).toHaveBeenCalledTimes(2);
    });

    it('should throw BadRequestException if user is not a producer', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] });

      await expect(
        service.criarLote('user-1', {
          cultivar: 'Soja',
          dataPlantio: '2025-01-15',
          quantidadePrevista: 1000,
          dadosPlantio: {},
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('registrarAplicacaoInsumo', () => {
    beforeEach(() => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [mockLote] }) // getLoteById
        .mockResolvedValueOnce({ rows: [{ id: 'prod-1' }] }) // producer check
        .mockResolvedValueOnce({ rows: [{ wallet_address: '0x123' }] }) // wallet lookup
        .mockResolvedValueOnce({ rows: [] }); // event insert
    });

    it('should register application successfully', async () => {
      const result = await service.registrarAplicacaoInsumo('user-1', {
        loteId: 'lote-1',
        produtoAplicado: 'Inseticida',
        registroMAPA: 'REG001',
        doseAplicada: '2L/ha',
        dataAplicacao: '2025-02-01',
        condicoesClimaticas: 'Ensolarado',
        equipamento: 'Pulverizador',
        dadosAplicacao: { metodo: 'foliar' },
        notaFiscal: { numero: 123 },
      });

      expect(result.success).toBe(true);
      expect(mockBlockchain.registrarAplicacaoInsumo).toHaveBeenCalled();
    });

    it('should throw BadRequestException if not owner', async () => {
      mockPool.query
        .mockReset()
        .mockResolvedValueOnce({ rows: [mockLote] }) // getLoteById
        .mockResolvedValueOnce({ rows: [{ id: 'other-producer' }] }); // different producer

      await expect(
        service.registrarAplicacaoInsumo('user-2', {
          loteId: 'lote-1',
          produtoAplicado: 'Inseticida',
          registroMAPA: 'REG001',
          doseAplicada: '2L/ha',
          dataAplicacao: '2025-02-01',
          condicoesClimaticas: 'Ensolarado',
          equipamento: 'Pulverizador',
          dadosAplicacao: {},
          notaFiscal: {},
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('registrarColheita', () => {
    it('should register harvest successfully', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [mockLote] })
        .mockResolvedValueOnce({ rows: [{ id: 'prod-1' }] })
        .mockResolvedValueOnce({ rows: [{ wallet_address: '0x123' }] })
        .mockResolvedValueOnce({ rows: [] });

      const result = await service.registrarColheita('user-1', {
        loteId: 'lote-1',
        pesoBruto: 5000,
        pesoLiquido: 4800,
        umidade: 13,
        impurezas: 1,
        dadosColheita: { maquina: 'Colheitadeira' },
        notaFiscal: { numero: 456 },
      });

      expect(result.success).toBe(true);
      expect(mockBlockchain.registrarColheita).toHaveBeenCalled();
    });
  });

  describe('registrarRecebimento', () => {
    it('should register reception successfully', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [mockLote] })
        .mockResolvedValueOnce({ rows: [{ id: 'coop-1' }] })
        .mockResolvedValueOnce({ rows: [{ wallet_address: '0x456' }] })
        .mockResolvedValueOnce({ rows: [] });

      const result = await service.registrarRecebimento('user-1', {
        loteId: 'lote-1',
        pesoRecebido: 4800,
        qualidade: 'A',
        testeGrãos: { pureza: 99 },
        armazemDestino: 'Coop Central',
        dadosRecebimento: { local: 'Coop' },
        laudoLaboratorial: { ph: 6.5 },
      });

      expect(result.success).toBe(true);
    });

    it('should throw if not cooperative', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [mockLote] })
        .mockResolvedValueOnce({ rows: [] });

      await expect(
        service.registrarRecebimento('user-1', {
          loteId: 'lote-1',
          pesoRecebido: 4800,
          qualidade: 'A',
          testeGrãos: {},
          armazemDestino: 'Coop',
          dadosRecebimento: {},
          laudoLaboratorial: {},
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('registrarTransferencia', () => {
    it('should register transfer successfully', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [mockLote] })
        .mockResolvedValueOnce({ rows: [{ wallet_address: '0x123' }] })
        .mockResolvedValueOnce({ rows: [] });

      const result = await service.registrarTransferencia('user-1', {
        loteId: 'lote-1',
        paraAddress: '0xReceiver',
        contratoComercial: { termos: 'pagamento 30 dias' },
        precoNegociado: 50000,
        moeda: 'BRL',
        dadosContrato: { numero: 'CTR001' },
      });

      expect(result.success).toBe(true);
      expect(mockBlockchain.registrarTransferencia).toHaveBeenCalled();
    });
  });

  describe('verificarIntegridade', () => {
    it('should verify integrity returning true', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [mockLote] });

      const result = await service.verificarIntegridade('lote-1', 0, '0xhash');
      expect(result.resultado).toBe(true);
    });

    it('should throw NotFoundException if lote not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] });

      await expect(
        service.verificarIntegridade('nonexistent', 0, '0xhash'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('obterLote', () => {
    it('should return lote by id', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [mockLote] });

      const result = await service.obterLote('lote-1');
      expect(result).toEqual(mockLote);
    });

    it('should throw NotFoundException if not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] });

      await expect(service.obterLote('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('obterEventosLote', () => {
    it('should return events for a lote', async () => {
      const mockEvents = [{ id: 'ev-1', tipo: 'PLANTADO' }];
      mockPool.query.mockResolvedValueOnce({ rows: mockEvents });

      const result = await service.obterEventosLote('lote-1');
      expect(result).toEqual(mockEvents);
    });
  });

  describe('listarLotes', () => {
    it('should return paginated lotes', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [mockLote] })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });

      const result = await service.listarLotes('user-1', 1, 20);

      expect(result.lotes).toEqual([mockLote]);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.totalPages).toBe(1);
    });

    it('should calculate total pages correctly', async () => {
      mockPool.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '55' }] });

      const result = await service.listarLotes('user-1', 1, 20);

      expect(result.totalPages).toBe(3);
    });
  });
});
