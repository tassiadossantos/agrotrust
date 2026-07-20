import { useState } from 'react';
import {
  Search,
  Hash,
  Shield,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Sprout,
  Wheat,
  Factory,
  Banknote,
  Ship,
  Droplets,
  Package,
} from 'lucide-react';

const statusConfig: Record<string, { label: string; class: string; Icon: any }> = {
  PLANTADO: { label: 'PLANTADO', class: 'badge-green', Icon: Sprout },
  INSUMO_REGISTRADO: { label: 'INSUMO APLICADO', class: 'badge-purple', Icon: Droplets },
  COLHIDO: { label: 'COLHIDO', class: 'badge-gold', Icon: Wheat },
  ARMAZENADO: { label: 'ARMAZENADO', class: 'badge-orange', Icon: Factory },
  VENDIDO: { label: 'VENDIDO', class: 'badge-red', Icon: Banknote },
  EMBARCADO: { label: 'EMBARCADO', class: 'badge-indigo', Icon: Ship },
  ENTREGUE: { label: 'ENTREGUE', class: 'badge-green', Icon: CheckCircle2 },
};

export default function VerificarPage() {
  const [blockchainId, setBlockchainId] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [resultado, setResultado] = useState<any>(null);
  const [erro, setErro] = useState('');

  const handleVerificar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockchainId.trim()) return;

    setVerificando(true);
    setErro('');
    setResultado(null);

    try {
      const response = await fetch(`http://localhost:3001/api/lotes/verificar/${blockchainId.trim()}`);
      if (!response.ok) throw new Error('Lote não encontrado');

      const data = await response.json();
      setResultado(data);
    } catch (err: any) {
      setErro(err.message || 'Erro ao verificar lote');
    } finally {
      setVerificando(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-2 h-2 bg-crop-500 rotate-45" />
          <span className="text-[14px] font-mono text-crop-600 tracking-[0.2em]">
            SISTEMA // VERIFICAÇÃO
          </span>
          <div className="w-2 h-2 bg-crop-500 rotate-45" />
        </div>
        <h1 className="font-stark text-3xl font-bold text-soil-100 tracking-wider mb-2">
          VERIFICAR INTEGRIDADE
        </h1>
        <p className="text-soil-400 font-body max-w-md mx-auto">
          Valide a autenticidade e rastreabilidade de qualquer lote na blockchain
        </p>
      </div>

      {/* Search Form */}
      <div className="glass-panel p-8">
        <form onSubmit={handleVerificar} className="space-y-4">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
              <Hash size={14} />
              BLOCKCHAIN ID DO LOTE
            </label>
            <div className="relative">
              <input
                type="text"
                value={blockchainId}
                onChange={(e) => setBlockchainId(e.target.value)}
                placeholder="Insira o ID completo ou parcial do lote"
                className="input-stark w-full pr-12"
              />
              <button
                type="submit"
                disabled={verificando || !blockchainId.trim()}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-soil-500 hover:text-crop-400 disabled:opacity-30 transition-colors"
              >
                {verificando ? (
                  <div className="w-5 h-5 border-2 border-crop-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Search size={20} />
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Error */}
      {erro && (
        <div className="glass-panel border-terracotta-800/30 bg-terracotta-950/20 p-6 flex items-center gap-4">
          <div className="w-12 h-12 border border-terracotta-800/30 flex items-center justify-center">
            <AlertTriangle size={24} className="text-terracotta-500" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-terracotta-400 font-stark tracking-wider">
              ERRO NA VERIFICAÇÃO
            </h3>
            <p className="text-xs text-terracotta-500/80 font-body mt-1">{erro}</p>
          </div>
        </div>
      )}

      {/* Result */}
      {resultado && (
        <div className="space-y-6 animate-in fade-in duration-500">
          {/* Status Banner */}
          <div className="glass-panel border-crop-800/30 bg-crop-950/20 p-6 flex items-center gap-4">
            <div className="w-12 h-12 border border-crop-800/30 flex items-center justify-center">
              <Shield size={24} className="text-crop-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-crop-400 font-stark tracking-wider">
                LOTE VERIFICADO COM SUCESSO
              </h3>
              <p className="text-xs text-crop-500/80 font-body mt-1">
                Dados confirmados na blockchain Polygon
              </p>
            </div>
          </div>

          {/* Lote Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-panel p-6 space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
                <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                  IDENTIFICAÇÃO
                </span>
              </div>

              <InfoItem label="ID" value={resultado.blockchain_id || resultado.id} mono />
              <InfoItem label="Status" value={
                <span className={`badge-stark ${(statusConfig[resultado.status]?.class || 'badge-brown')} inline-flex items-center gap-1.5`}>
                  {(() => {
                    const Icon = statusConfig[resultado.status]?.Icon || Package;
                    return <Icon size={12} />;
                  })()}
                  {statusConfig[resultado.status]?.label || resultado.status}
                </span>
              } />
              <InfoItem label="Cultivar" value={resultado.cultivar || '-'} />
              <InfoItem label="Safra" value={resultado.safra || '-'} />
            </div>

            <div className="glass-panel p-6 space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1.5 h-1.5 bg-harvest-500 rotate-45" />
                <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                  DADOS DE RASTREABILIDADE
                </span>
              </div>

              <InfoItem label="Produtor" value={resultado.produtor?.nome || '-'} />
              <InfoItem label="Propriedade" value={resultado.produtor?.propriedade || '-'} />
              <InfoItem label="Data Plantio" value={resultado.data_plantio ? new Date(resultado.data_plantio).toLocaleDateString('pt-BR') : '-'} />
              <InfoItem label="Data Colheita" value={resultado.data_colheita ? new Date(resultado.data_colheita).toLocaleDateString('pt-BR') : '-'} />
            </div>
          </div>

          {/* Eventos */}
          {resultado.eventos && resultado.eventos.length > 0 && (
            <div className="glass-panel p-6">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
                <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                  HISTÓRICO VERIFICADO ({resultado.eventos.length} EVENTOS)
                </span>
              </div>

              <div className="space-y-3">
                {resultado.eventos.map((evento: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center gap-4 p-3 border border-soil-800/30 bg-soil-900/30"
                  >
                    <div className="w-8 h-8 flex items-center justify-center border border-crop-800/20">
                      <CheckCircle2 size={14} className="text-crop-500" />
                    </div>
                    <div className="flex-1">
                      <span className="text-xs font-semibold text-soil-300 uppercase">
                        {evento.tipo}
                      </span>
                      {evento.descricao && (
                        <p className="text-[12px] text-soil-500 font-body mt-0.5">{evento.descricao}</p>
                      )}
                    </div>
                    <span className="text-[12px] font-mono text-soil-600">
                      {new Date(evento.data_evento || evento.created_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Link */}
          <div className="text-center">
            <a
              href={`/lotes/${resultado.id}`}
              className="inline-flex items-center gap-2 text-xs font-mono text-crop-500 hover:text-crop-400 tracking-wider transition-colors"
            >
              VER DETALHES COMPLETOS <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!resultado && !erro && !verificando && (
        <div className="text-center py-12">
          <div className="w-20 h-20 border border-soil-800/30 mx-auto flex items-center justify-center mb-4">
            <Search size={32} className="text-soil-700" />
          </div>
          <p className="text-soil-500 font-body text-sm">
            Insira um blockchain ID para iniciar a verificação
          </p>
        </div>
      )}
    </div>
  );
}

function InfoItem({ label, value, mono }: { label: string; value: any; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-soil-800/20 last:border-0">
      <span className="text-[13px] font-mono text-soil-500 tracking-wider">{label}</span>
      <span className={`text-sm text-soil-200 font-body ${mono ? 'font-mono text-xs' : ''}`}>
        {value}
      </span>
    </div>
  );
}
