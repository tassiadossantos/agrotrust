import { useAuthStore } from '../store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

interface ApiOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
}

class ApiClient {
  private getHeaders(): Record<string, string> {
    const token = useAuthStore.getState().token;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  async request<T = any>(endpoint: string, options: ApiOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {} } = options;

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: {
        ...this.getHeaders(),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erro desconhecido' }));
      throw new Error(error.message || `HTTP error ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async login(email: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  }

  async register(data: {
    email: string;
    password: string;
    name: string;
    role: string;
    walletAddress?: string;
    cpfCnpj?: string;
  }) {
    return this.request('/auth/register', {
      method: 'POST',
      body: data,
    });
  }

  async getProfile() {
    return this.request('/auth/profile');
  }

  // Lotes
  async criarLote(data: Record<string, any>) {
    return this.request('/lotes', {
      method: 'POST',
      body: data,
    });
  }

  async listarLotes(page = 1, limit = 20) {
    return this.request(`/lotes?page=${page}&limit=${limit}`);
  }

  async obterLote(id: string) {
    return this.request(`/lotes/${id}`);
  }

  async obterEventosLote(id: string) {
    return this.request(`/lotes/${id}/eventos`);
  }

  async obterCadeiaCustodia(id: string) {
    return this.request(`/lotes/${id}/cadeia-custodia`);
  }

  async registrarAplicacao(loteId: string, data: Record<string, any>) {
    return this.request(`/lotes/${loteId}/aplicacao`, {
      method: 'POST',
      body: data,
    });
  }

  async registrarColheita(loteId: string, data: Record<string, any>) {
    return this.request(`/lotes/${loteId}/colheita`, {
      method: 'POST',
      body: data,
    });
  }

  async registrarRecebimento(loteId: string, data: Record<string, any>) {
    return this.request(`/lotes/${loteId}/recebimento`, {
      method: 'POST',
      body: data,
    });
  }

  async registrarTransferencia(loteId: string, data: Record<string, any>) {
    return this.request(`/lotes/${loteId}/transferencia`, {
      method: 'POST',
      body: data,
    });
  }

  async verificarIntegridade(loteId: string, eventoIndex: number, hash: string) {
    return this.request(`/lotes/${loteId}/verificar?evento=${eventoIndex}&hash=${hash}`);
  }
}

export const api = new ApiClient();
