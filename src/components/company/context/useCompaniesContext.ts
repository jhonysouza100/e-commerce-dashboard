"use client";

import { create } from "zustand";
import type { Company } from "../interface/company.interface";
import { listAdminCompaniesRequest } from "../hooks/useCompaniesRequests";

interface CompaniesContextState {
  companies: Company[];
  activeCompany: Company | undefined;
  isLoading: boolean;
  setIsLoading: (isLoading: boolean) => void;
  errorMessage: string | null;
  getCompanies: () => void;
  setActiveCompany: (company: Company) => void;
  clearCompanies: () => void;
}

export const useCompaniesContext = create<CompaniesContextState>((set) => ({
  companies: [],
  activeCompany: undefined,
  isLoading: false,
  errorMessage: null,

  getCompanies: async (): Promise<void> => {
    try {
      set((state) => ({ ...state, isLoading: true, errorMessage: null }));
      const companies = await listAdminCompaniesRequest();
      if(!companies) return;

      const selectedCompanyId = localStorage.getItem("activeCompanyId");
      const selectedCompany = companies.find(
        (company) => company.id === Number(selectedCompanyId),
      );
      set((state) => ({
        ...state,
        companies,
        activeCompany: selectedCompany ?? companies[0],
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
    errorMessage: null,
  }),
}));
