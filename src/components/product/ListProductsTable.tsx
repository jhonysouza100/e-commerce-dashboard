"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  RiProhibited2Line,
  RiStarFill,
  RiBox3Line,
  RiLineChartLine,
  RiShoppingBag4Line,
} from "@remixicon/react";
import { useAuthContext } from "../session/context/useAuthContext";
import { useProductsContext } from "./context/useProductsContext";
import { Product } from "./interface/product.interface";
import DeleteProductButton from "./DeleteProductButton";
import {
  ListProductsQuery,
  ListProductsResponse,
  listProductsRequest,
} from "./hooks/useProductsRequests";
import Loading from "@/ui/Loading";
import Message from "@/ui/Message";
import { useRouter } from "next/navigation";
import { formatCompactNumber, formatCurrency } from "@/utils/handleFormatPrice";
import DesactiveProductsButton from "./DesactiveProductsButton";
import { useCompaniesContext } from "@/components/company/context/useCompaniesContext";
import { ITEMS_PER_PAGE } from "@/const/constants";

const getPositiveInteger = (value: string | null) => {
  if (!value || !/^\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
};

const getNonNegativeNumber = (value: string | null) => {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
};

const getBoolean = (value: string | null) => {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

function ListProductsTable() {
  const { session } = useAuthContext();
  const {
    activeCompany,
    isLoading: isCompaniesLoading,
    errorMessage: companiesError,
  } = useCompaniesContext();
  const searchParams = useSearchParams(); // pasar estos parámetros a useQuery de manera reactiva.
  const router = useRouter();

  const page = parseInt(searchParams.get("page") || "1", 10); // Parámetro 'page' es para la paginación
  const query: ListProductsQuery = {
    page,
    limit: ITEMS_PER_PAGE,
    q: searchParams.get("q") || undefined,
    id: getPositiveInteger(searchParams.get("id")),
    topic: searchParams.get("topic") || undefined,
    minPrice: getNonNegativeNumber(searchParams.get("minPrice")),
    maxPrice: getNonNegativeNumber(searchParams.get("maxPrice")),
    isActive: getBoolean(searchParams.get("isActive")),
    stock: getBoolean(searchParams.get("stock")),
    tenant_id: activeCompany?.id ?? 0,
  };

  const { setCount, setSelectedRows, selectedRows } = useProductsContext();
  const { data, isLoading, isError, error } = useQuery<ListProductsResponse>({
    queryKey: ["products", query, activeCompany?.id], // useQuery depende de los parámetros de búsqueda y paginación
    queryFn: () => listProductsRequest(query),
    enabled: Boolean(session && activeCompany),
    select: ({ count, data: products }) => ({
      count,
      data: products
        ? products.sort((a: Product, b: Product) =>
            a.name.localeCompare(b.name),
          )
        : [],
    }),
  });

  const visibleProductIds = data?.data.map((product) => product.id) ?? [];
  const returnTo = `/products?${searchParams.toString()}`;
  const allVisibleSelected =
    visibleProductIds.length > 0 &&
    visibleProductIds.every((id) => selectedRows.includes(id));
  const toggleAllVisible = () => {
    const idsToToggle = visibleProductIds.filter(
      (id) => allVisibleSelected === selectedRows.includes(id),
    );
    setSelectedRows(idsToToggle);
  };

  useEffect(() => {
    if (data) {
      setCount(data.count); // Actualizamos la metadata de paginación en Zustand
    }
  }, [data, setCount]); // Este useEffect se ejecuta cuando `data` cambia

  if (isLoading || (session && !activeCompany && isCompaniesLoading)) {
    return <Loading message="items..." />;
  }
  if (session && !activeCompany) {
    return (
      <Message
        message={companiesError || "No hay compañías disponibles para mostrar productos."}
        variant="neutral"
      />
    );
  }
  if (isError) return <Message message={error.message} variant="danger" />;
  if (data?.count.total === 0) return <Message message="No se encontraron items." variant="neutral" />;

  return (
    <table className="my_table w-full h-0 border-collapse text-left">
      <thead className="table_head bg-background">
        <tr className="table_row sticky top-0 left-0 z-10 bg-background">
          <th className="head_rows border-collapse text-center px-2 py-3">
            <input
              aria-label="Seleccionar todos los items visibles"
              title="Seleccionar todos los items visibles"
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleAllVisible}
            />
          </th>
          <th className="head_rows border-collapse px-2 py-3 text-start !min-w-4">
            Producto
          </th>
          <td className="head_rows border-collapse px-2 py-3 text-start !min-w-4">
            Estadísticas
          </td>
          <td className="head_rows border-collapse px-2 py-3 text-start !min-w-4">
            Precio
          </td>
          <td className="head_rows border-collapse px-2 py-3 text-start !min-w-4">
            Stock
          </td>
          <td className="head_rows border-collapse px-2 py-3 text-start !min-w-4">
            Acciones
          </td>
        </tr>
      </thead>
      <tbody className="table_body">
        {(!session || !data?.data.length || data.count.total === 0) && (
          <tr>
            <td
              colSpan={6}
              className="p-8 text-center text-foreground-muted"
            >
              No se encontraron items.
            </td>
          </tr>
        )}
        {session &&
          data?.count.total !== 0 &&
          data?.data.map((product: Product, index: number) => (
            // Si la fila está seleccionada, se le aplica un fondo de color claro
            <tr title={`Ver detalles de ${product.name}`}
              key={product.id}
              tabIndex={index}
              onClick={() =>
                router.push(
                  `/products/${product.id}?${new URLSearchParams({ returnTo }).toString()}`,
                )
              }
              onKeyDown={(event) => {
                if (event.key === "Enter")
                  router.push(
                    `/products/${product.id}?${new URLSearchParams({ returnTo }).toString()}`,
                  );
              }}
              className={`cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-secondary ${selectedRows.includes(product.id) ? "!bg-surface-hover" : ""}`}
            >
              {/* CHECKBOX */}
              <td className="table_row border-collapse p-2 md:p-3 text-center z-0">
                <input
                  aria-label={`Seleccionar ${product.name}`}
                  type="checkbox"
                  checked={selectedRows.includes(product.id)}
                  onChange={() => setSelectedRows([product.id])}
                  onClick={(e) => e.stopPropagation()}
                />
              </td>
              <td className="table_row border-collapse p-2 gap-2 md:p-3 text-center lg:text-left !min-w-4 z-0 !min-w-max flex items-center">
                {/* IMAGEN DEL ITEM */}
                <div className="relative">
                  <Image
                    className={`table_img w-12 h-12 mr-2 text-xs rounded-md align-middle object-cover aspect-square ${
                      !product.isActive ? "grayscale" : ""
                    }`}
                    src={
                      product?.image?.secure_url ||
                      "https://agrimart.in/uploads/vendor_banner_image/default.jpg"
                    }
                    alt="product image"
                    width={50}
                    height={50}
                  />
                  {!product.isActive && (
                    <RiProhibited2Line className="text-red-500 w-4 h-4 absolute top-0 right-0" />
                  )}
                </div>
                {/* NOMBRE DEL ITEM */}
                <div className="min-w-0 max-w-40 overflow-hidden text-ellipsis whitespace-nowrap">
                  <p className="truncate text-sm font-medium text-foreground">
                    {product.name}
                  </p>
                  <div className="text-xs text-start space-x-1">
                    <span>Reseñas:</span>
                    <span className="inline-flex items-center gap-0.25 text-foreground">
                      <span className="font-semibold">
                        {product.performance?.rating || 5.0}
                      </span>
                      <RiStarFill size={12} />
                    </span>
                  </div>
                </div>
              </td>
              <td className="table_row border-collapse p-2 md:p-3 text-center lg:text-left !min-w-4 !min-w-4">
                <div className="text-xs space-y-1">
                  <div className="text-start space-x-1">
                    <span>Ventas: </span>
                    <span className="text-foreground font-medium">Good</span>
                  </div>
                  <div className="text-start space-x-4">
                    <div className="inline-flex items-center gap-0.25">
                      <span>
                        <RiLineChartLine size={12} />
                      </span>
                      <span className="text-foreground">
                        {formatCompactNumber(product.performance?.sales || 0)}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-0.25">
                      <span>
                        <RiShoppingBag4Line size={12} />
                      </span>
                      <span className="text-foreground">
                        {formatCompactNumber(product.performance?.sales || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              </td>
              {/* PRECIOS DEL ITEM */}
              <td className="table_row border-collapse p-2 md:p-3 text-center lg:text-left !min-w-4 !min-w-4">
                <div className="min-w-0 max-w-20 md:max-w-40 overflow-hidden text-ellipsis whitespace-nowrap">
                  <p className="truncate text-start text-sm font-medium text-foreground">
                    {formatCurrency(product.price)}
                  </p>
                  <div className="text-xs text-start space-x-1">
                    <span
                      className={`${
                        product.discount > 0
                          ? "text-green-500 font-semibold "
                          : ""
                      }`}
                    >
                      {product.discount}%
                    </span>
                    <span className="text-foreground-muted">OFF</span>
                  </div>
                </div>
              </td>
              {/* STOCK DEL ITEM */}
              <td className="table_row border-collapse p-2 md:p-3 text-center lg:text-left !min-w-4 !min-w-4">
                <span className="inline-flex items-center gap-2 text-xs">
                  <RiBox3Line size={16} />
                  <span
                    className={`text-sm ${
                      product.stock <= 1
                        ? "text-red-500 font-medium"
                        : product.stock <= 5
                          ? "text-yellow-500 font-medium"
                          : "text-foreground font-medium"
                    }`}
                  >
                    {product.stock}
                  </span>
                </span>
              </td>
              {/* ACCIONES PARA EL ITEM */}
              <td
                className="table_row border-collapse p-2 md:p-3 text-center lg:text-left !min-w-4 z-0 !min-w-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex gap-4 items-center justify-start">
                  <DesactiveProductsButton
                    id={product.id}
                    status={product.isActive}
                  />
                  <DeleteProductButton id={product.id} />
                </div>
              </td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}

export default ListProductsTable;
