import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LotesService } from './lotes.service';

@ApiTags('lotes')
@Controller('lotes')
export class LotesController {
  constructor(private readonly lotesService: LotesService) {}

  @Post()
  @ApiOperation({ summary: 'Criar novo lote' })
  @ApiResponse({ status: 201, description: 'Lote criado com sucesso' })
  async criarLote(
    @Request() req,
    @Body() body: {
      cultivar: string;
      dataPlantio: string;
      quantidadePrevista: number;
      dadosPlantio: Record<string, any>;
    },
  ) {
    return this.lotesService.criarLote(req.user.id, body);
  }

  @Post(':id/aplicacao')
  @ApiOperation({ summary: 'Registrar aplicação de insumo' })
  async registrarAplicacao(
    @Request() req,
    @Param('id') loteId: string,
    @Body() body: any,
  ) {
    return this.lotesService.registrarAplicacaoInsumo(req.user.id, {
      loteId,
      ...body,
    });
  }

  @Post(':id/colheita')
  @ApiOperation({ summary: 'Registrar colheita' })
  async registrarColheita(
    @Request() req,
    @Param('id') loteId: string,
    @Body() body: any,
  ) {
    return this.lotesService.registrarColheita(req.user.id, {
      loteId,
      ...body,
    });
  }

  @Post(':id/recebimento')
  @ApiOperation({ summary: 'Registrar recebimento na cooperativa' })
  async registrarRecebimento(
    @Request() req,
    @Param('id') loteId: string,
    @Body() body: any,
  ) {
    return this.lotesService.registrarRecebimento(req.user.id, {
      loteId,
      ...body,
    });
  }

  @Post(':id/transferencia')
  @ApiOperation({ summary: 'Registrar transferência de propriedade' })
  async registrarTransferencia(
    @Request() req,
    @Param('id') loteId: string,
    @Body() body: any,
  ) {
    return this.lotesService.registrarTransferencia(req.user.id, {
      loteId,
      ...body,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes do lote' })
  async obterLote(@Param('id') id: string) {
    return this.lotesService.obterLote(id);
  }

  @Get(':id/eventos')
  @ApiOperation({ summary: 'Obter eventos do lote' })
  async obterEventos(@Param('id') id: string) {
    return this.lotesService.obterEventosLote(id);
  }

  @Get(':id/cadeia-custodia')
  @ApiOperation({ summary: 'Obter cadeia de custódia completa' })
  async obterCadeiaCustodia(@Param('id') id: string) {
    return this.lotesService.obterCadeiaCustodia(id);
  }

  @Get(':id/verificar')
  @ApiOperation({ summary: 'Verificar integridade de evento' })
  async verificarIntegridade(
    @Param('id') id: string,
    @Query('evento') indiceEvento: number,
    @Query('hash') hash: string,
  ) {
    return this.lotesService.verificarIntegridade(id, indiceEvento, hash);
  }

  @Get()
  @ApiOperation({ summary: 'Listar lotes do usuario' })
  async listarLotes(
    @Request() req,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.lotesService.listarLotes(req.user.id, page, limit);
  }
}
