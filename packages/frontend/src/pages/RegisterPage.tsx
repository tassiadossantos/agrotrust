import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  Lock,
  User,
  Mail,
  ArrowRight,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Hash,
  Tractor,
} from 'lucide-react';

const roles = [
  { value: 'PRODUTOR', label: 'PRODUTOR', desc: 'Produtor rural' },
  { value: 'COOPERATIVA', label: 'COOPERATIVA', desc: 'Cooperativa agrícola' },
  { value: 'TRADER', label: 'TRADER', desc: 'Comerciante' },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const register = useAuthStore((state) => state.register);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'PRODUTOR',
    empresa: '',
    documento: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('As senhas não coincidem');
      setLoading(false);
      return;
    }

    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role as any,
        empresa: form.empresa,
        documento: form.documento,
      });
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Erro ao registrar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* Logo Section */}
        <div className="flex flex-col items-center gap-3">
          <Tractor size={56} className="text-crop-400" strokeWidth={1.8} />
          <div className="text-center">
            <h1 className="font-stark text-2xl font-bold text-soil-100 tracking-[0.2em]">
              NOVO ACESSO
            </h1>
            <p className="text-[12px] font-mono text-soil-400 tracking-[0.15em] mt-1">
              REGISTRE SUA CONTA NO SISTEMA
            </p>
          </div>
        </div>

        {/* Register Form */}
        <div className="glass-panel p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
            <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
              DADOS DE ACESSO
            </span>
          </div>

          {error && (
            <div className="mb-5 p-3 border border-terracotta-800/30 bg-terracotta-950/20 flex items-center gap-2">
              <AlertTriangle size={16} className="text-terracotta-500" />
              <span className="text-xs text-terracotta-400 font-body">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role Selection */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <Building2 size={14} />
                TIPO DE USUÁRIO
              </label>
              <div className="grid grid-cols-3 gap-2">
                {roles.map((role) => (
                  <button
                    key={role.value}
                    type="button"
                    onClick={() => setForm({ ...form, role: role.value })}
                    className={`p-3 border text-center transition-all duration-200 ${
                      form.role === role.value
                        ? 'border-crop-800/50 bg-crop-950/30 text-crop-400'
                        : 'border-soil-800/30 bg-soil-900/30 text-soil-500 hover:border-soil-700'
                    }`}
                  >
                    <span className="text-[13px] font-mono tracking-wider block">{role.label}</span>
                    <span className="text-[8px] text-soil-600 block mt-1">{role.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <User size={14} />
                NOME COMPLETO
              </label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Seu nome"
                className="input-stark w-full"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <Mail size={14} />
                EMAIL
              </label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="seu@email.com"
                className="input-stark w-full"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <Building2 size={14} />
                EMPRESA / PROPRIEDADE
              </label>
              <input
                type="text"
                name="empresa"
                value={form.empresa}
                onChange={handleChange}
                placeholder="Nome da empresa ou propriedade"
                className="input-stark w-full"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <Hash size={14} />
                CPF / CNPJ
              </label>
              <input
                type="text"
                name="documento"
                value={form.documento}
                onChange={handleChange}
                placeholder="000.000.000-00"
                className="input-stark w-full"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <Lock size={14} />
                SENHA
              </label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Mínimo 8 caracteres"
                className="input-stark w-full"
                required
                minLength={8}
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
                <CheckCircle2 size={14} />
                CONFIRMAR SENHA
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Repita a senha"
                className="input-stark w-full"
                required
                minLength={8}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-stark-primary w-full py-3 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50 mt-6"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-soil-900 border-t-transparent rounded-full animate-spin" />
                  PROCESSANDO...
                </>
              ) : (
                <>
                  CRIAR CONTA <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Login Link */}
        <div className="text-center">
          <p className="text-xs text-soil-600 font-body">
            Já tem uma conta?{' '}
            <Link to="/login" className="text-crop-500 hover:text-crop-400 font-semibold transition-colors">
              Fazer login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
