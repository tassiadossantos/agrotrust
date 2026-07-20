import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import {
  Sprout,
  Wheat,
  Calendar,
  MapPin,
  User,
  Hash,
  Layers,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

export default function CriarLotePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    cultivar: '',
    safra: '',
    area_hectares: '',
    data_plantio: '',
    data_colheita_prevista: '',
    produtor_nome: '',
    produtor_documento: '',
    produtor_propriedade: '',
    produtor_cidade: '',
    produtor_estado: '',
    latitude: '',
    longitude: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await api.criarLote({
        cultivar: form.cultivar,
        safra: form.safra,
        area_hectares: form.area_hectares ? parseFloat(form.area_hectares) : undefined,
        data_plantio: form.data_plantio || undefined,
        data_colheita_prevista: form.data_colheita_prevista || undefined,
        produtor: {
          nome: form.produtor_nome,
          documento: form.produtor_documento,
          propriedade: form.produtor_propriedade,
          cidade: form.produtor_cidade,
          estado: form.produtor_estado,
        },
        localizacao: {
          latitude: form.latitude ? parseFloat(form.latitude) : undefined,
          longitude: form.longitude ? parseFloat(form.longitude) : undefined,
        },
      });

      setSuccess(true);
      setTimeout(() => navigate(`/lotes/${result.id}`), 2000);
    } catch (err: any) {
      setError(err.message || 'Erro ao criar lote');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-20 h-20 border border-crop-500 bg-crop-950/30 flex items-center justify-center animate-pulse">
            <CheckCircle2 size={40} className="text-crop-400" />
          </div>
          <div>
            <h2 className="font-stark text-xl font-bold text-crop-400 tracking-wider">
              LOTE CRIADO COM SUCESSO
            </h2>
            <p className="text-sm text-soil-400 font-body mt-1">
              Redirecionando para detalhes do lote...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 text-[13px] font-mono text-soil-500 hover:text-crop-500 tracking-wider transition-colors mb-3"
        >
          <ArrowLeft size={12} /> VOLTAR
        </button>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 bg-crop-500 rotate-45" />
          <span className="text-[14px] font-mono text-crop-600 tracking-[0.2em]">
            SISTEMA // CADASTRO
          </span>
        </div>
        <h1 className="font-stark text-3xl font-bold text-soil-100 tracking-wider">
          NOVO LOTE
        </h1>
      </div>

      {error && (
        <div className="glass-panel border-terracotta-800/30 bg-terracotta-950/20 p-4 flex items-center gap-3">
          <AlertTriangle size={18} className="text-terracotta-500" />
          <span className="text-sm text-terracotta-400 font-body">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Dados do Lote */}
        <div className="glass-panel p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 bg-crop-500 rotate-45" />
            <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
              DADOS DO LOTE
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              icon={<Wheat size={16} className="text-soil-600" />}
              label="Cultivar"
              name="cultivar"
              value={form.cultivar}
              onChange={handleChange}
              placeholder="Ex: Soja, Milho, Algodão"
              required
            />
            <FormField
              icon={<Layers size={16} className="text-soil-600" />}
              label="Safra"
              name="safra"
              value={form.safra}
              onChange={handleChange}
              placeholder="Ex: 2024/2025"
            />
            <FormField
              icon={<Sprout size={16} className="text-soil-600" />}
              label="Área (hectares)"
              name="area_hectares"
              type="number"
              value={form.area_hectares}
              onChange={handleChange}
              placeholder="0.00"
            />
            <FormField
              icon={<Calendar size={16} className="text-soil-600" />}
              label="Data Plantio"
              name="data_plantio"
              type="date"
              value={form.data_plantio}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* Produtor */}
        <div className="glass-panel p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 bg-harvest-500 rotate-45" />
            <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
              PRODUTOR
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              icon={<User size={16} className="text-soil-600" />}
              label="Nome"
              name="produtor_nome"
              value={form.produtor_nome}
              onChange={handleChange}
              placeholder="Nome do produtor"
              required
            />
            <FormField
              icon={<Hash size={16} className="text-soil-600" />}
              label="CPF/CNPJ"
              name="produtor_documento"
              value={form.produtor_documento}
              onChange={handleChange}
              placeholder="000.000.000-00"
              required
            />
            <FormField
              icon={<MapPin size={16} className="text-soil-600" />}
              label="Propriedade"
              name="produtor_propriedade"
              value={form.produtor_propriedade}
              onChange={handleChange}
              placeholder="Nome da propriedade"
            />
            <FormField
              icon={<MapPin size={16} className="text-soil-600" />}
              label="Cidade"
              name="produtor_cidade"
              value={form.produtor_cidade}
              onChange={handleChange}
              placeholder="Cidade"
            />
            <FormField
              icon={<MapPin size={16} className="text-soil-600" />}
              label="Estado"
              name="produtor_estado"
              value={form.produtor_estado}
              onChange={handleChange}
              placeholder="UF"
              maxLength={2}
            />
          </div>
        </div>

        {/* Localização */}
        <div className="glass-panel p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-1.5 bg-terracotta-500 rotate-45" />
            <span className="font-stark text-sm font-semibold text-soil-200 tracking-wider">
              LOCALIZAÇÃO OPCIONAL
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              icon={<MapPin size={16} className="text-soil-600" />}
              label="Latitude"
              name="latitude"
              type="number"
              step="any"
              value={form.latitude}
              onChange={handleChange}
              placeholder="-15.7801"
            />
            <FormField
              icon={<MapPin size={16} className="text-soil-600" />}
              label="Longitude"
              name="longitude"
              type="number"
              step="any"
              value={form.longitude}
              onChange={handleChange}
              placeholder="-47.9292"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-between pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-stark text-[13px] px-6 py-3"
          >
            CANCELAR
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-stark-primary flex items-center gap-2 px-8 py-3 text-xs font-semibold disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-soil-900 border-t-transparent rounded-full animate-spin" />
                PROCESSANDO...
              </>
            ) : (
              <>
                REGISTRAR LOTE <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

function FormField({
  icon,
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  required,
  step,
  maxLength,
}: {
  icon: React.ReactNode;
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  step?: string;
  maxLength?: number;
}) {
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-[13px] font-mono text-soil-500 tracking-wider">
        {icon}
        {label.toUpperCase()}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        step={step}
        maxLength={maxLength}
        className="input-stark w-full"
      />
    </div>
  );
}
