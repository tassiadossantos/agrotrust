import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import {
  Plus,
  Sprout,
  Droplets,
  Wheat,
  Factory,
  Banknote,
  Ship,
  CheckCircle2,
  Package,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const statusConfig: Record<string, { label: string; class: string; Icon: any }> = {
  PLANTADO: { label: 'PLANTADO', class: 'badge-green', Icon: Sprout },
  INSUMO_REGISTRADO: { label: 'INSUMO', class: 'badge-purple', Icon: Droplets },
  COLHIDO: { label: 'COLHIDO', class: 'badge-gold', Icon: Wheat },
  ARMAZENADO: { label: 'ARMAZENADO', class: 'badge-orange', Icon: Factory },
  VENDIDO: { label: 'VENDIDO', class: 'badge-red', Icon: Banknote },
  EMBARCADO: { label: 'EMBARCADO', class: 'badge-indigo', Icon: Ship },
  ENTREGUE: { label: 'ENTREGUE', class: 'badge-green', Icon: CheckCircle2 },
};

export default function LotesPage() {
  const [lotes, setLotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadLotes();
  }, [page]);

  const loadLotes = async () => {
    try {
      const result = await api.listarLotes(page, 10);
      setLotes(result.lotes || []);
      setTotalPages(result.totalPages || 1);
    } catch (error) {
      console.error('Error loading lotes:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-2 border-crop-500 border-t-transparent rounded-full animate-spin" />
          <span className="font-mono text-xs text-crop-600 tracking-widest animate-pulse">
            CARREGANDO LOTES...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 bg-crop-500 rotate-45" />
            <span className="text-[14px] font-mono text-crop-600 tracking-[0.2em]">
              SISTEMA // GESTÃO
            </span>
          </div>
          <h1 className="font-stark text-3xl font-bold text-soil-100 tracking-wider">
            MEUS LOTES
          </h1>
        </div>
        <Link to="/lotes/novo" className="btn-stark-primary flex items-center gap-2">
          <Plus size={16} />
          NOVO LOTE
        </Link>
      </div>

      {lotes.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <Package size={48} className="mx-auto text-soil-700 mb-4" />
          <p className="text-soil-400 font-body mb-2 text-lg">Nenhum lote encontrado</p>
          <Link to="/lotes/novo" className="text-crop-500 hover:text-crop-400 text-sm font-semibold transition-colors">
            Criar primeiro lote
          </Link>
        </div>
      ) : (
        <>
          <div className="glass-panel overflow-hidden">
            <table className="table-stark">
              <thead>
                <tr>
                  <th>ID DO LOTE</th>
                  <th>CULTIVAR</th>
                  <th>STATUS</th>
                  <th>DATA PLANTIO</th>
                  <th>REGISTRADO</th>
                  <th className="text-right">AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {lotes.map((lote) => {
                  const config = statusConfig[lote.status] || { label: lote.status, class: 'badge-brown', Icon: Package };
                  return (
                    <tr key={lote.id} className="group">
                      <td>
                        <span className="font-mono text-xs text-soil-300 group-hover:text-crop-400 transition-colors">
                          {lote.blockchain_id?.slice(0, 14)}...
                        </span>
                      </td>
                      <td>
                        <span className="text-soil-200">{lote.cultivar || '-'}</span>
                      </td>
                      <td>
                        <span className={`badge-stark ${config.class} inline-flex items-center gap-1.5`}>
                          <config.Icon size={12} />
                          {config.label}
                        </span>
                      </td>
                      <td>
                        <span className="text-soil-400 text-xs font-mono">
                          {lote.data_plantio
                            ? new Date(lote.data_plantio).toLocaleDateString('pt-BR')
                            : '-'}
                        </span>
                      </td>
                      <td>
                        <span className="text-soil-500 text-xs font-mono">
                          {new Date(lote.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </td>
                      <td className="text-right">
                        <Link
                          to={`/lotes/${lote.id}`}
                          className="inline-flex items-center gap-1 text-xs font-mono text-crop-600 hover:text-crop-400 transition-colors"
                        >
                          DETALHES <ArrowRight size={12} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-stark text-[13px] px-4 py-2 disabled:opacity-30 flex items-center gap-1"
            >
              <ChevronLeft size={14} /> ANTERIOR
            </button>
            <div className="flex items-center gap-2 px-4 py-2 border border-soil-800/40">
              <span className="text-[12px] font-mono text-soil-500">PÁG</span>
              <span className="text-sm font-stark font-bold text-crop-400">{page}</span>
              <span className="text-[12px] font-mono text-soil-500">DE</span>
              <span className="text-sm font-stark font-bold text-soil-300">{totalPages}</span>
            </div>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="btn-stark text-[13px] px-4 py-2 disabled:opacity-30 flex items-center gap-1"
            >
              PRÓXIMA <ChevronRight size={14} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
