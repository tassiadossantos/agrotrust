import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuthStore } from '../store/authStore';
import {
  Plus,
  Search,
  Package,
  Sprout,
  Wheat,
  Factory,
  Banknote,
  Ship,
  CheckCircle2,
  Droplets,
  TrendingUp,
  Activity,
  Shield,
  Database,
  Wifi,
  ArrowRight,
} from 'lucide-react';

interface Stats {
  totalLotes: number;
  lotesAtivos: number;
  lotesEntregues: number;
  totalEventos: number;
}

const statusConfig: Record<string, { label: string; class: string; Icon: any }> = {
  PLANTADO: { label: 'PLANTADO', class: 'badge-green', Icon: Sprout },
  INSUMO_REGISTRADO: { label: 'INSUMO', class: 'badge-purple', Icon: Droplets },
  COLHIDO: { label: 'COLHIDO', class: 'badge-gold', Icon: Wheat },
  ARMAZENADO: { label: 'ARMAZENADO', class: 'badge-orange', Icon: Factory },
  VENDIDO: { label: 'VENDIDO', class: 'badge-red', Icon: Banknote },
  EMBARCADO: { label: 'EMBARCADO', class: 'badge-indigo', Icon: Ship },
  ENTREGUE: { label: 'ENTREGUE', class: 'badge-green', Icon: CheckCircle2 },
};

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalLotes: 0,
    lotesAtivos: 0,
    lotesEntregues: 0,
    totalEventos: 0,
  });
  const [recentLotes, setRecentLotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const result = await api.listarLotes(1, 5);
      setRecentLotes(result.lotes || []);
      setStats({
        totalLotes: result.total || 0,
        lotesAtivos: result.lotes?.filter((l: any) => l.status !== 'ENTREGUE').length || 0,
        lotesEntregues: result.lotes?.filter((l: any) => l.status === 'ENTREGUE').length || 0,
        totalEventos: result.lotes?.reduce((acc: number, l: any) => acc + (l.totalEventos || 0), 0) || 0,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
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
            CARREGANDO SISTEMAS...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 bg-crop-500 rotate-45" />
            <span className="text-[14px] font-mono text-crop-600 tracking-[0.2em]">
              SISTEMA // DASHBOARD
            </span>
          </div>
          <h1 className="font-stark text-3xl font-bold text-soil-100 tracking-wider">
            PAINEL DE CONTROLE
          </h1>
          <p className="text-soil-400 font-body mt-1">
            Bem-vindo de volta, <span className="text-crop-400 font-semibold">{user?.name}</span>
          </p>
        </div>
        <Link to="/lotes/novo" className="btn-stark-primary flex items-center gap-2">
          <Plus size={16} />
          NOVO LOTE
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'TOTAL LOTES', value: stats.totalLotes, color: 'crop', Icon: Package },
          { label: 'ATIVOS', value: stats.lotesAtivos, color: 'harvest', Icon: Activity },
          { label: 'ENTREGUES', value: stats.lotesEntregues, color: 'crop', Icon: CheckCircle2 },
          { label: 'EVENTOS', value: stats.totalEventos, color: 'terracotta', Icon: TrendingUp },
        ].map((stat) => (
          <div
            key={stat.label}
            className="glass-panel p-5 group hover:border-crop-500/20 transition-all duration-500"
          >
            <div className="flex items-start justify-between mb-4">
              <span className="text-[13px] font-mono text-soil-500 tracking-[0.15em]">
                {stat.label}
              </span>
              <stat.Icon
                size={16}
                className={
                  stat.color === 'crop' ? 'text-crop-600' :
                  stat.color === 'harvest' ? 'text-harvest-600' :
                  'text-terracotta-600'
                }
              />
            </div>
            <div className="flex items-end gap-2">
              <span className={`font-stark text-4xl font-bold ${
                stat.color === 'crop' ? 'text-crop-400' :
                stat.color === 'harvest' ? 'text-harvest-400' :
                'text-terracotta-400'
              }`}>
                {stat.value}
              </span>
            </div>
            <div className="mt-3 progress-stark">
              <div
                className="progress-stark-bar"
                style={{ width: `${Math.min(100, (stat.value / Math.max(stats.totalLotes, 1)) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Lotes */}
        <div className="lg:col-span-2 glass-panel p-0">
          <div className="flex items-center justify-between px-6 py-4 border-b border-crop-900/30">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
              <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                LOTES RECENTES
              </span>
            </div>
            <Link
              to="/lotes"
              className="text-[13px] font-mono text-crop-600 hover:text-crop-400 tracking-wider transition-colors flex items-center gap-1"
            >
              VER TODOS <ArrowRight size={10} />
            </Link>
          </div>

          {recentLotes.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Package size={40} className="mx-auto text-soil-700 mb-4" />
              <p className="text-soil-500 font-body mb-2">Nenhum lote registrado</p>
              <Link to="/lotes/novo" className="text-crop-500 hover:text-crop-400 text-sm font-semibold transition-colors">
                Criar primeiro lote
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-soil-800/30">
              {recentLotes.map((lote) => {
                const config = statusConfig[lote.status] || { label: lote.status, class: 'badge-brown', Icon: Package };
                return (
                  <Link
                    key={lote.id}
                    to={`/lotes/${lote.id}`}
                    className="flex items-center justify-between px-6 py-4 hover:bg-crop-900/5 transition-all duration-200 group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 border border-crop-800/30 bg-soil-900/50 flex items-center justify-center">
                        <config.Icon size={18} className="text-crop-500" />
                      </div>
                      <div>
                        <p className="font-mono text-xs text-soil-300 group-hover:text-crop-400 transition-colors">
                          {lote.blockchain_id?.slice(0, 16)}...
                        </p>
                        <p className="text-xs text-soil-500 mt-0.5">
                          {lote.cultivar || 'Sem cultivar'} •{' '}
                          {new Date(lote.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`badge-stark ${config.class}`}>
                        {config.label}
                      </span>
                      <ArrowRight size={14} className="text-soil-600 group-hover:text-crop-500 transition-colors" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Actions Panel */}
        <div className="space-y-4">
          <div className="glass-panel-gold p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-1.5 bg-harvest-500 rotate-45" />
              <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                AÇÕES RÁPIDAS
              </span>
            </div>

            <div className="space-y-3">
              {[
                {
                  to: '/lotes/novo',
                  Icon: Sprout,
                  title: 'Registrar Lote',
                  desc: 'Novo lote de plantio',
                  color: 'crop',
                },
                {
                  to: '/verificar',
                  Icon: Search,
                  title: 'Verificar Integridade',
                  desc: 'Autenticar dados',
                  color: 'harvest',
                },
                {
                  to: '/lotes',
                  Icon: Package,
                  title: 'Gerenciar Lotes',
                  desc: 'Visualizar todos',
                  color: 'terracotta',
                },
              ].map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="flex items-center gap-3 p-3 border border-soil-800/40 hover:border-crop-800/30 bg-soil-900/30 hover:bg-soil-900/50 transition-all duration-300 group"
                >
                  <div className={`w-10 h-10 flex items-center justify-center border ${
                    action.color === 'crop' ? 'border-crop-800/30' :
                    action.color === 'harvest' ? 'border-harvest-800/30' :
                    'border-terracotta-800/30'
                  }`}>
                    <action.Icon size={18} className={
                      action.color === 'crop' ? 'text-crop-500' :
                      action.color === 'harvest' ? 'text-harvest-500' :
                      'text-terracotta-500'
                    } />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-soil-200 group-hover:text-crop-400 transition-colors">
                      {action.title}
                    </p>
                    <p className="text-[12px] text-soil-500">{action.desc}</p>
                  </div>
                  <ArrowRight size={14} className="text-soil-600 group-hover:text-crop-500 transition-colors" />
                </Link>
              ))}
            </div>
          </div>

          {/* System Status */}
          <div className="glass-panel p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
              <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
                STATUS DO SISTEMA
              </span>
            </div>

            <div className="space-y-3">
              {[
                { label: 'Blockchain', Icon: Shield, ok: true },
                { label: 'IPFS Storage', Icon: Database, ok: true },
                { label: 'API Gateway', Icon: Wifi, ok: true },
                { label: 'Indexador', Icon: Activity, ok: true },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <item.Icon size={14} className="text-soil-500" />
                    <span className="text-xs text-soil-400">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${item.ok ? 'bg-crop-500' : 'bg-terracotta-500'}`} />
                    <span className={`text-[12px] font-mono ${item.ok ? 'text-crop-600' : 'text-terracotta-600'}`}>
                      ONLINE
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
