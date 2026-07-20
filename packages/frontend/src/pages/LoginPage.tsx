import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  Lock,
  User,
  ArrowRight,
  AlertTriangle,
  Tractor,
} from 'lucide-react';

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Credenciais inválidas');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Logo Section */}
        <div className="flex flex-col items-center gap-3">
          <Tractor size={56} className="text-crop-400" strokeWidth={1.8} />
          <div className="text-center">
            <h1 className="font-stark text-3xl font-bold text-soil-100 tracking-[0.2em]">
              AGROTRUST
            </h1>
            <p className="text-[12px] font-mono text-soil-400 tracking-[0.15em] mt-1">
              SISTEMA DE RASTREABILIDADE
            </p>
          </div>
        </div>

        {/* Login Form */}
        <div className="glass-panel p-8">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
            <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
              AUTENTICAÇÃO
            </span>
          </div>

          {error && (
            <div className="mb-6 p-3 border border-terracotta-800/30 bg-terracotta-950/20 flex items-center gap-2">
              <AlertTriangle size={16} className="text-terracotta-500" />
              <span className="text-xs text-terracotta-400 font-body">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <User size={14} />
                EMAIL
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="input-stark w-full"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <Lock size={14} />
                SENHA
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-stark w-full"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-stark-primary w-full py-3 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-soil-900 border-t-transparent rounded-full animate-spin" />
                  AUTENTICANDO...
                </>
              ) : (
                <>
                  ENTRAR NO SISTEMA <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Register Link */}
        <div className="text-center">
          <p className="text-xs text-soil-600 font-body">
            Não tem uma conta?{' '}
            <Link to="/register" className="text-crop-500 hover:text-crop-400 font-semibold transition-colors">
              Registrar acesso
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
