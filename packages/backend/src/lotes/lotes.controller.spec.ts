import { Test, TestingModule } from '@nestjs/testing';
import { LotesController } from './lotes.controller';
import { LotesService } from './lotes.service';

describe('LotesController', () => {
  let controller: LotesController;
  let lotesService: LotesService;

  const mockLotesService = {
    criarLote: jest.fn(),
    registrarAplicacaoInsumo: jest.fn(),
    registrarColheita: jest.fn(),
    registrarRecebimento: jest.fn(),
    registrarTransferencia: jest.fn(),
    obterLote: jest.fn(),
    obterEventosLote: jest.fn(),
    obterCadeiaCustodia: jest.fn(),
    verificarIntegridade: jest.fn(),
    listarLotes: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LotesController],
      providers: [
        { provide: LotesService, useValue: mockLotesService },
      ],
    }).compile();

    controller = module.get<LotesController>(LotesController);
    lotesService = module.get<LotesService>(LotesService);
  });

  afterEach(() => jest.clearAllMocks());

  const mockReq = { user: { id: 'user-1' } };

  describe('criarLote', () => {
    it('should call service.criarLote with user id and body', async () => {
      const body = { cultivar: 'Soja', dataPlantio: '2025-01-15', quantidadePrevista: 1000, dadosPlantio: {} };
      mockLotesService.criarLote.mockResolvedValue({ lote: { id: '1' }, blockchain: {} });

      const result = await controller.criarLote(mockReq, body);

      expect(lotesService.criarLote).toHaveBeenCalledWith('user-1', body);
      expect(result).toHaveProperty('lote');
    });
  });

  describe('registrarAplicacao', () => {
    it('should call service with loteId from param', async () => {
      const body = { produtoAplicado: 'Inseticida' };
      mockLotesService.registrarAplicacaoInsumo.mockResolvedValue({ success: true });

      await controller.registrarAplicacao(mockReq, 'lote-1', body);

      expect(lotesService.registrarAplicacaoInsumo).toHaveBeenCalledWith('user-1', {
        loteId: 'lote-1',
        ...body,
      });
    });
  });

  describe('registrarColheita', () => {
    it('should call service with loteId', async () => {
      const body = { pesoBruto: 5000 };
      mockLotesService.registrarColheita.mockResolvedValue({ success: true });

      await controller.registrarColheita(mockReq, 'lote-1', body);

      expect(lotesService.registrarColheita).toHaveBeenCalledWith('user-1', {
        loteId: 'lote-1',
        ...body,
      });
    });
  });

  describe('registrarRecebimento', () => {
    it('should call service with loteId', async () => {
      const body = { pesoRecebido: 4800 };
      mockLotesService.registrarRecebimento.mockResolvedValue({ success: true });

      await controller.registrarRecebimento(mockReq, 'lote-1', body);

      expect(lotesService.registrarRecebimento).toHaveBeenCalledWith('user-1', {
        loteId: 'lote-1',
        ...body,
      });
    });
  });

  describe('registrarTransferencia', () => {
    it('should call service with loteId', async () => {
      const body = { paraAddress: '0xReceiver', precoNegociado: 50000 };
      mockLotesService.registrarTransferencia.mockResolvedValue({ success: true });

      await controller.registrarTransferencia(mockReq, 'lote-1', body);

      expect(lotesService.registrarTransferencia).toHaveBeenCalledWith('user-1', {
        loteId: 'lote-1',
        ...body,
      });
    });
  });

  describe('obterLote', () => {
    it('should return lote by id', async () => {
      mockLotesService.obterLote.mockResolvedValue({ id: 'lote-1' });

      const result = await controller.obterLote('lote-1');

      expect(lotesService.obterLote).toHaveBeenCalledWith('lote-1');
      expect(result).toHaveProperty('id', 'lote-1');
    });
  });

  describe('obterEventos', () => {
    it('should return events for a lote', async () => {
      mockLotesService.obterEventosLote.mockResolvedValue([{ tipo: 'PLANTADO' }]);

      const result = await controller.obterEventos('lote-1');

      expect(lotesService.obterEventosLote).toHaveBeenCalledWith('lote-1');
      expect(result).toHaveLength(1);
    });
  });

  describe('obterCadeiaCustodia', () => {
    it('should return custody chain', async () => {
      mockLotesService.obterCadeiaCustodia.mockResolvedValue({
        lote: { id: 'lote-1' },
        eventos: [],
        transferencias: [],
      });

      const result = await controller.obterCadeiaCustodia('lote-1');

      expect(lotesService.obterCadeiaCustodia).toHaveBeenCalledWith('lote-1');
    });
  });

  describe('verificarIntegridade', () => {
    it('should call service with params from query', async () => {
      mockLotesService.verificarIntegridade.mockResolvedValue({ resultado: true });

      const result = await controller.verificarIntegridade('lote-1', 0, '0xhash');

      expect(lotesService.verificarIntegridade).toHaveBeenCalledWith('lote-1', 0, '0xhash');
      expect(result.resultado).toBe(true);
    });
  });

  describe('listarLotes', () => {
    it('should return paginated lotes with defaults', async () => {
      mockLotesService.listarLotes.mockResolvedValue({ lotes: [], total: 0, page: 1, totalPages: 0 });

      const result = await controller.listarLotes(mockReq, 1, 20);

      expect(lotesService.listarLotes).toHaveBeenCalledWith('user-1', 1, 20);
    });
  });
});
