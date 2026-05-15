import { create } from 'zustand';
import { User } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  setUser: (user) => set({ user, isAuthenticated: true, isLoading: false }),
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('aiclex_token');
    }
    set({ user: null, isAuthenticated: false, isLoading: false });
  },
  setLoading: (loading) => set({ isLoading: loading }),
}));

interface SidebarState {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  isOpen: true,
  toggle: () => set((s) => ({ isOpen: !s.isOpen })),
  close: () => set({ isOpen: false }),
}));

interface LeadStoreState {
  selectedLeadId: string | null;
  setSelectedLead: (id: string | null) => void;
  viewMode: 'kanban' | 'table';
  setViewMode: (mode: 'kanban' | 'table') => void;
}

export const useLeadStore = create<LeadStoreState>((set) => ({
  selectedLeadId: null,
  setSelectedLead: (id) => set({ selectedLeadId: id }),
  viewMode: 'kanban',
  setViewMode: (mode) => set({ viewMode: mode }),
}));

interface CallStoreState {
  activeCallId: string | null;
  setActiveCall: (id: string | null) => void;
  isCallModalOpen: boolean;
  setCallModalOpen: (open: boolean) => void;
}

export const useCallStore = create<CallStoreState>((set) => ({
  activeCallId: null,
  setActiveCall: (id) => set({ activeCallId: id }),
  isCallModalOpen: false,
  setCallModalOpen: (open) => set({ isCallModalOpen: open }),
}));
