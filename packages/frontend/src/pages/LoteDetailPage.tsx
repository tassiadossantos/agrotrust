import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import {
  ArrowLeft,
  Copy,
  CheckCircle2,
  Sprout,
  Droplets,
  Wheat,
  Factory,
  Banknote,
  Ship,
  Package,
  Shield,
  Activity,
  Calendar,
  Hash,
  Layers,
  User,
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

const eventIcons: Record<string, any> = {
  plantio: Sprout,
  insumo: Droplets,
  colheita: Wheat,
  armazenamento: Factory,
  venda: Banknote,
  embarque: Ship,
  entrega: CheckCircle2,
};

export default function LoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [lote, setLote] = useState<any>(null);
  const [eventos, setEventos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'eventos' | 'cadeia'>('info');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (id) loadLote();
  }, [id]);

  const loadLote = async () => {
    try {
      const loteData = await api.obterLote(id!);
      setLote(loteData);

      if (loteData.eventos) {
        setEventos(loteData.eventos);
      }
    } catch (error) {
      console.error('Error loading lote:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyId = () => {
    if (lote?.blockchain_id) {
      navigator.clipboard.writeText(lote.blockchain_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-crop-500 border-t-transparent rounded-full animate-spin" />
          <span className="font-mono text-xs text-crop-600 tracking-widest animate-pulse">
            DECODIFICANDO LOTE...
          </span>
        </div>
      </div>
    );
  }

  if (!lote) {
    return (
      <div className="glass-panel p-16 text-center">
        <Package size={48} className="mx-auto text-soil-700 mb-4" />
        <p className="text-soil-400 font-body mb-4">Lote não encontrado</p>
        <Link to="/lotes" className="text-crop-500 hover:text-crop-400 text-sm font-semibold">
          ← Voltar para lotes
        </Link>
      </div>
    );
  }

  const statusCfg = statusConfig[lote.status] || { label: lote.status, class: 'badge-brown', Icon: Package };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link
            to="/lotes"
            className="inline-flex items-center gap-1 text-[13px] font-mono text-soil-500 hover:text-crop-500 tracking-wider transition-colors mb-3"
          >
            <ArrowLeft size={12} /> VOLTAR
          </Link>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="font-stark text-2xl font-bold text-soil-100 tracking-wider">
              DETALHES DO LOTE
            </h1>
            <span className={`badge-stark ${statusCfg.class} inline-flex items-center gap-1.5`}>
              <statusCfg.Icon size={12} />
              {statusCfg.label}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Hash size={12} className="text-soil-600" />
            <span className="font-mono text-xs text-soil-400">{lote.blockchain_id}</span>
            <button onClick={copyId} className="text-soil-600 hover:text-crop-500 transition-colors ml-1">
              {copied ? <CheckCircle2 size={12} className="text-crop-500" /> : <Copy size={12} />}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-soil-800/30">
        {[
          { key: 'info', label: 'INFORMAÇÕES', Icon: Layers },
          { key: 'eventos', label: `EVENTOS (${eventos.length})`, Icon: Activity },
          { key: 'cadeia', label: 'CADEIA DE CUSTÓDIA', Icon: Shield },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex items-center gap-2 px-5 py-3 text-xs font-mono tracking-wider transition-all duration-200 border-b-2 ${
              activeTab === tab.key
                ? 'text-crop-400 border-crop-500 bg-crop-950/20'
                : 'text-soil-500 border-transparent hover:text-soil-300 hover:border-soil-700'
            }`}
          >
            <tab.Icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel p-6 space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
              <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                DADOS PRINCIPAIS
              </span>
            </div>

            <InfoRow Icon={Sprout} label="Cultivar" value={lote.cultivar || '-'} />
            <InfoRow Icon={Layers} label="Safra" value={lote.safra || '-'} />
            <InfoRow Icon={Calendar} label="Data Plantio" value={lote.data_plantio ? new Date(lote.data_plantio).toLocaleDateString('pt-BR') : '-'} />
            <InfoRow Icon={Calendar} label="Data Colheita" value={lote.data_colheita ? new Date(lote.data_colheita).toLocaleDateString('pt-BR') : '-'} />
          </div>

          <div className="glass-panel p-6 space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-1.5 bg-harvest-500 rotate-45" />
              <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                PRODUTOR
              </span>
            </div>

            <InfoRow Icon={User} label="Nome" value={lote.produtor?.nome || '-'} />
            <InfoRow Icon={Hash} label="CPF/CNPJ" value={lote.produtor?.documento || '-'} />
            <InfoRow Icon={Activity} label="Propriedade" value={lote.produtor?.propriedade || '-'} />
          </div>

          {lote.qr_code && (
            <div className="glass-panel p-6 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1.5 h-1.5 bg-terracotta-500 rotate-45" />
                <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                  QR CODE DE VERIFICAÇÃO
                </span>
              </div>
              <div className="flex items-center justify-center p-8 border border-soil-800/30 bg-white">
                <img src={lote.qr_code} alt="QR Code" className="w-48 h-48" />
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'eventos' && (
        <div className="glass-panel p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
            <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
              HISTÓRICO DE EVENTOS
            </span>
          </div>

          {eventos.length === 0 ? (
            <div className="text-center py-12">
              <Activity size={32} className="mx-auto text-soil-700 mb-3" />
              <p className="text-soil-500 font-body">Nenhum evento registrado</p>
            </div>
          ) : (
            <div className="space-y-4">
              {eventos.map((evento, idx) => {
                const IconComp = eventIcons[evento.tipo] || Activity;
                return (
                  <div
                    key={evento.id || idx}
                    className="flex gap-4 p-4 border border-soil-800/30 bg-soil-900/30 hover:bg-soil-900/50 transition-all"
                  >
                    <div className="w-10 h-10 flex-shrink-0 border border-crop-800/30 flex items-center justify-center">
                      <IconComp size={18} className="text-crop-500" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-soil-200 uppercase">
                          {evento.tipo}
                        </span>
                        <span className="text-[12px] font-mono text-soil-500">
                          {new Date(evento.data_evento || evento.created_at).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      {evento.descricao && (
                        <p className="text-xs text-soil-400 font-body">{evento.descricao}</p>
                      )}
                      {evento.localizacao && (
                        <p className="text-[12px] font-mono text-soil-600 mt-1">
                          📍 {evento.localizacao}
                        </p>
                      )}
                      {evento.responsavel && (
                        <p className="text-[12px] font-mono text-soil-600 mt-0.5">
                          👤 {evento.responsavel}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'cadeia' && (
        <div className="glass-panel p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
            <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
              CADEIA DE CUSTÓDIA
            </span>
          </div>

          <div className="space-y-0">
            {(lote.cadeia_custodia || eventos).map((item: any, idx: number, arr: any[]) => {
              const IconComp = eventIcons[item.tipo] || Activity;
              const isFirst = idx === 0;
              const isLast = idx === arr.length - 1;
              return (
                <div key={item.id || idx} className="relative flex gap-4">
                  {/* Timeline line */}
                  <div className="flex flex-col items-center w-10">
                    <div className={`w-10 h-10 flex items-center justify-center border ${
                      isFirst ? 'border-crop-500 bg-crop-950/30' : 'border-soil-700 bg-soil-900/50'
                    }`}>
                      <IconComp size={18} className={isFirst ? 'text-crop-400' : 'text-soil-500'} />
                    </div>
                    {!isLast && <div className="w-px h-8 bg-soil-800/50" />}
                  </div>
                  {/* Content */}
                  <div className={`flex-1 pb-6 ${isLast ? 'pb-0' : ''}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm font-semibold uppercase ${isFirst ? 'text-crop-400' : 'text-soil-300'}`}>
                        {item.tipo}
                      </span>
                      <span className="text-[12px] font-mono text-soil-500">
                        {new Date(item.data_evento || item.created_at).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    {item.descricao && (
                      <p className="text-xs text-soil-400 font-body">{item.descricao}</p>
                    )}
                    {item.responsavel && (
                      <p className="text-[12px] font-mono text-soil-600 mt-1">
                        Responsável: {item.responsavel}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ Icon, label, value }: { Icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-soil-800/20 last:border-0">
      <div className="flex items-center gap-2">
        <Icon size={14} className="text-soil-600" />
        <span className="text-xs text-soil-500 font-mono tracking-wider">{label}</span>
      </div>
      <span className="text-sm text-soil-200 font-body">{value}</span>
    </div>
  );
}
