"use client";

import { create } from "zustand";
import type { Company } from "../interface/company.interface";
import { listAdminCompaniesRequest } from "../hooks/useCompaniesRequests";

interface CompaniesContextState {
  companies: Company[];
  activeCompany: Company | undefined;
  isLoading: boolean;
  hasLoaded: boolean;
  setIsLoading: (isLoading: boolean) => void;
  errorMessage: string | null;
  getCompanies: () => void;
  setActiveCompany: (company: Company) => void;
  clearCompanies: () => void;
}

export const useCompaniesContext = create<CompaniesContextState>((set, get) => ({
  companies: [],
  activeCompany: undefined,
  isLoading: false,
  hasLoaded: false,
  errorMessage: null,

  getCompanies: async (): Promise<void> => {
    // Se evita repetir la petición si ya está en curso; al cerrar sesión se invalida la caché
    const state = get();
    if (state.isLoading || state.hasLoaded) return;

    try {
      set((state) => ({ ...state, isLoading: true, errorMessage: null }));
      const companies = await listAdminCompaniesRequest();
      const selectedCompanyId = localStorage.getItem("activeCompanyId");
      const selectedCompany = companies.find(
        (company) => company.id === Number(selectedCompanyId),
      );
      set((state) => ({
        ...state,
        companies,
        activeCompany: selectedCompany ?? companies[0],
        hasLoaded: true,
      }));
    } catch (error) {
      set((state) => ({
        ...state,
        errorMessage:
          error instanceof Error ? error.message : "Error al obtener compañías",
      }));
    } finally {
      set((state) => ({ ...state, isLoading: false }));
    }
  },

  setIsLoading: (isLoading: boolean) => {
    set(() => ({ isLoading: isLoading }));
  },

  setActiveCompany: (activeCompany) => {
    // Store the selected company ID in localStorage
    if (activeCompany) {
      localStorage.setItem("activeCompanyId", activeCompany.id.toString());
    }
    set({ activeCompany })
  },
  
  clearCompanies: () => set({
    companies: [],
    activeCompany: undefined,
    hasLoaded: false,
    errorMessage: null,
  }),
}));
