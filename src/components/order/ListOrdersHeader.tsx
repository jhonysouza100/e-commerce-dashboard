"use client";

import { Pagination } from "@/components/ui/Pagination";
import { useOrdersListQuery } from "./hooks/useOrdersListQuery";

export default function ListOrdersHeader() {
  const { count } = useOrdersListQuery();

  return (
    <div className="flex w-full items-center justify-between gap-3">
      <Pagination count={count} />
    </div>
  );
}
