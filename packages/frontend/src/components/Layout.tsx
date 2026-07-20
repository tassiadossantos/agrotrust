import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  LayoutDashboard,
  Package,
  Plus,
  Search,
  LogOut,
  Cpu,
  User,
  Tractor,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'DASHBOARD', Icon: LayoutDashboard },
  { to: '/lotes', label: 'LOTES', Icon: Package },
  { to: '/lotes/novo', label: 'NOVO LOTE', Icon: Plus },
  { to: '/verificar', label: 'VERIFICAR', Icon: Search },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation Bar */}
      <nav className="h-16 border-b border-soil-800/50 bg-soil-950/95 backdrop-blur-xl sticky top-0 z-50">
        <div className="h-full max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <Tractor size={32} className="text-crop-400 group-hover:text-crop-300 transition-colors" strokeWidth={1.8} />
            <div className="flex flex-col">
              <span className="font-stark text-xl font-bold text-soil-100 tracking-[0.2em] leading-tight group-hover:text-crop-400 transition-colors">
                AGROTRUST
              </span>
              <span className="text-[10px] font-mono text-soil-400 tracking-[0.1em]">
                Rastreabilidade grain-to-gate
              </span>
            </div>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.to ||
                (item.to === '/lotes' && location.pathname.startsWith('/lotes') && location.pathname !== '/lotes/novo');
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 px-4 py-2 text-[13px] font-mono tracking-[0.15em] transition-all duration-200 border border-transparent ${
                    isActive
                      ? 'text-crop-400 border-crop-800/30 bg-crop-950/30'
                      : 'text-soil-500 hover:text-soil-200 hover:border-soil-800/30'
                  }`}
                >
                  <item.Icon size={14} />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* User Area */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-[12px] font-mono text-soil-400 tracking-wider">
                {user?.name}
              </span>
              <span className="text-[12px] font-mono text-soil-600">
                {user?.role === 'PRODUTOR' ? 'PRODUTOR' : user?.role}
              </span>
            </div>
            <div className="w-8 h-8 border border-soil-700 flex items-center justify-center bg-soil-900/50">
              <User size={14} className="text-soil-500" />
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-soil-600 hover:text-terracotta-500 transition-colors border border-transparent hover:border-terracotta-800/30"
              title="Sair do sistema"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-soil-800/50 bg-soil-950/95 backdrop-blur-xl z-50">
          <div className="flex items-center justify-around px-4 py-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex flex-col items-center gap-1 px-3 py-2 ${
                    isActive ? 'text-crop-400' : 'text-soil-600'
                  }`}
                >
                  <item.Icon size={18} />
                  <span className="text-[12px] font-mono tracking-wider">{item.label.split(' ')[0]}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 pb-24 md:pb-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-soil-800/30 py-4 hidden md:block">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu size={12} className="text-soil-700" />
            <span className="text-[12px] font-mono text-soil-700 tracking-wider">
              AGROTRUST v1.0 // SISTEMA DE RASTREABILIDADE
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-crop-500 rounded-full animate-pulse" />
            <span className="text-[12px] font-mono text-soil-600 tracking-wider">
              POLYGON NETWORK
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
