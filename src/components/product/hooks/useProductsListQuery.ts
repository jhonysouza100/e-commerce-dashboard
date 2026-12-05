"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useAuthContext } from "@/components/session/context/useAuthContext";
import { useCompaniesContext } from "@/components/company/context/useCompaniesContext";
import { ITEMS_PER_PAGE } from "@/const/constants";
import type { PaginationInterface } from "@/components/ui/Pagination";
import { getProductsQuery } from "../utils/product.utils";
import {
  listProductsRequest,
  type ListProductsResponse,
} from "./useProductsRequests";

const EMPTY_COUNT: PaginationInterface = {
  page: 1,
  limit: ITEMS_PER_PAGE,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

function sortProductsResponse({
  count,
  data,
}: ListProductsResponse): ListProductsResponse {
  return {
    count,
    data: [...data].sort((first, second) =>
      first.name.localeCompare(second.name),
    ),
  };
}

export function useProductsListQuery() {
  const searchParams = useSearchParams();
  const { session } = useAuthContext();
  const {
    activeCompany,
    isLoading: isCompaniesLoading,
    errorMessage: companiesError,
  } = useCompaniesContext();

  const query = activeCompany
    ? { ...getProductsQuery(searchParams), tenant_id: activeCompany.id }
    : null;

  // La tabla y el encabezado comparten la queryKey; React Query reutiliza la caché y deduplica la petición.
  const listQuery = useQuery({
    queryKey: ["products", query, activeCompany?.id],
    queryFn: () => {
      if (!query) throw new Error("Seleccioná una compañía para consultar productos");
      return listProductsRequest(query);
    },
    enabled: Boolean(session && activeCompany),
    select: sortProductsResponse,
  });

  return {
    count: listQuery.data?.count ?? EMPTY_COUNT,
    listQuery,
    activeCompany,
    isAuthenticated: Boolean(session),
    isCompaniesLoading,
    companiesError,
  };
}
