"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useAuthContext } from "@/components/session/context/useAuthContext";
import { useCompaniesContext } from "@/components/company/context/useCompaniesContext";
import { listOrdersRequest } from "@/components/order/hooks/useOrdersRequests";
import { getOrdersQuery } from "@/components/order/utils/order.utils";
import type { PaginationInterface } from "@/components/ui/Pagination";

const EMPTY_COUNT: PaginationInterface = {
  page: 1,
  limit: 6,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

export function useOrdersListQuery() {
  const searchParams = useSearchParams();
  const { session } = useAuthContext();
  const { activeCompany, isLoading: isCompaniesLoading, errorMessage: companiesError } = useCompaniesContext();

  const query = activeCompany
    ? { ...getOrdersQuery(searchParams), tenant_id: activeCompany.id }
    : null;
    
  const listQuery = useQuery({
    queryKey: ["orders", query, activeCompany?.id],
    queryFn: () => {
      if (!query) throw new Error("Seleccioná una compañía para consultar las órdenes");
      return listOrdersRequest(query);
    },
    enabled: Boolean(session && activeCompany),
  });

  return {
    count: listQuery.data?.count ?? EMPTY_COUNT,
    listQuery,
    searchParams,
    activeCompany,
    isCompaniesLoading,
    companiesError,
  };
}
