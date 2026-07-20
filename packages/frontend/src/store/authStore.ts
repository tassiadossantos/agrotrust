import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  walletAddress?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (emailOrUser: string | User, token?: string) => void;
  register: (data: { name: string; email: string; password: string; role: string; empresa?: string; documento?: string }) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: {
        id: 'dev-user-001',
        email: 'dev@agrotrust.com',
        name: 'Produtor Demo',
        role: 'PRODUTOR',
        walletAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18',
      },
      token: 'dev-token-mock',
      isAuthenticated: true,
      login: (emailOrUser, token) => {
        if (typeof emailOrUser === 'string') {
          set({
            user: {
              id: 'dev-user-001',
              email: emailOrUser,
              name: emailOrUser.split('@')[0],
              role: 'PRODUTOR',
            },
            token: token || 'dev-token-mock',
            isAuthenticated: true,
          });
        } else {
          set({
            user: emailOrUser,
            token: token || 'dev-token-mock',
            isAuthenticated: true,
          });
        }
      },
      register: (data) =>
        set({
          user: {
            id: 'dev-user-001',
            email: data.email,
            name: data.name,
            role: data.role,
          },
          token: 'dev-token-mock',
          isAuthenticated: true,
        }),
      logout: () =>
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        }),
      updateUser: (userData) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...userData } : null,
        })),
    }),
    {
      name: 'agrotrust-auth',
    },
  ),
);
