"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Loading from "@/ui/Loading";
import Message from "@/ui/Message";
import Avatar from "@/ui/Avatar";
import AvatarGroupCount from "@/ui/AvatarGroupCount";
import { formatCurrency, formatDate, formatWeight } from "@/utils/handleFormatValues";
import type { Order } from "./interface/order.interface";
import {
  getOrderFinancials,
  getOrderPaymentStatus,
  getOrderShipmentStatus,
  getOrderUnits,
  paymentStatusLabels,
  shipmentStatusLabels,
  statusClass,
} from "./utils/order.utils";
import { useOrdersListQuery } from "./hooks/useOrdersListQuery";

function getCustomerName(order: Order) {
  return (
    order.customer?.name ||
    (order.shipment?.fullName ? order.shipment.fullName : order.customer_id
        ? `Cliente #${order.customer_id}`
        : "Sin datos del cliente")
  );
}

function getPaymentStatusLabel(order: Order): string {
  const status = getOrderPaymentStatus(order);
  return status ? paymentStatusLabels[status] : "Sin estado de pago";
}

function getShipmentStatusLabel(order: Order): string {
  const status = getOrderShipmentStatus(order);
  return status
    ? shipmentStatusLabels[status]
    : order.shipment
      ? "Pendiente"
      : "Sin envío";
}

function getShipmentWeight(order: Order): string {
  const weight = order.shipment?.dimensions?.weight;
  return weight === undefined ? "—" : formatWeight(weight);
}

function getDiscount(discount: number) {
  if (discount <= 0) return null;

  return (
    <span className="font-medium text-success-foreground">
      OFF {formatCurrency(discount)}
    </span>
  );
}

export default function ListOrdersTable() {
  const router = useRouter();
  const {
    listQuery,
    searchParams,
    activeCompany,
    isCompaniesLoading,
  } = useOrdersListQuery();

  const orders = listQuery.data?.data ?? [];
  const returnTo = `/orders?${searchParams.toString()}`;
  const detailHref = (id: number) =>
    `/orders/${id}?${new URLSearchParams({ returnTo }).toString()}`;

  if (listQuery.isLoading || (!activeCompany && isCompaniesLoading)) {
    return <Loading message="órdenes..." />;
  }

  if (!activeCompany) {
    return <Loading message="empresa..." />;
  }

  if (listQuery.isError) {
    return (
      <Message
        message={listQuery.error.message || "No se pudieron obtener las órdenes"}
        variant="danger"
      />
    );
  }

  if (orders.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-border bg-background px-5 py-12 text-center">
        <h3 className="font-semibold text-foreground">
          No hay órdenes para mostrar
        </h3>
        <p className="max-w-md text-sm text-foreground-muted">
          Probá cambiar los filtros o limpiar la búsqueda para volver a ver todas las órdenes.
        </p>
      </div>
    );
  }

  return (
    <table className="my_table w-full min-w-[1300px] h-0 border-collapse text-left">
      <thead className="table_head bg-background">
        <tr className="table_row sticky top-0 left-0 z-10 bg-background">
          <th scope="col" className="head_rows border-collapse px-2 py-3 text-start">
            Orden
          </th>
          <th scope="col" className="head_rows border-collapse px-2 py-3 text-start">
            Cliente
          </th>
          <th scope="col" className="head_rows border-collapse px-2 py-3 text-right">
            Items
          </th>
          <th scope="col" className="head_rows border-collapse px-2 py-3 text-right">
            Subtotal
          </th>
          <th scope="col" className="head_rows border-collapse px-2 py-3 text-right">
            Envío
          </th>
          <th scope="col" className="head_rows border-collapse px-2 py-3 text-right">
            Total
          </th>
        </tr>
      </thead>
      <tbody className="table_body">
        {orders.map((order, index) => {
          const paymentStatus = getOrderPaymentStatus(order);
          const shipmentStatus = getOrderShipmentStatus(order);
          const totals = getOrderFinancials(order);

          return (
            <tr
              key={order.id}
              title={`Ver detalles de la orden ${order.id}`}
              tabIndex={index}
              onClick={(event) => {
                if (
                  event.target instanceof Element &&
                  event.target.closest("a, button")
                ) {
                  return;
                }
                router.push(detailHref(order.id));
              }}
              onKeyDown={(event) => {
                if (event.target === event.currentTarget && event.key === "Enter") {
                  router.push(detailHref(order.id));
                }
              }}
              className="cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
              <td className="table_row border-collapse p-2 md:p-3">
                <Link
                  href={detailHref(order.id)}
                  className="font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:underline"
                >
                  # {order.id}
                </Link>
              </td>
              <td className="table_row border-collapse p-2 md:p-3 text-left text-sm text-foreground">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    src={order.customer?.picture}
                    alt={getCustomerName(order)}
                    size="medium"
                    className="shrink-0 bg-surface-secondary text-foreground"
                  />
                  <div className="min-w-0">
                    <p className="mt-1 max-w-48 truncate text-sm text-foreground">
                      {getCustomerName(order)}
                    </p>
                    <span className="mt-1 max-w-48 truncate text-xs text-foreground-muted">
                      {formatDate(order.createdAt)}
                    </span>
                  </div>
                </div>
              </td>
              <td className="table_row border-collapse p-2 md:p-3 text-right text-sm text-foreground">
                <AvatarGroupCount
                  items={(order.items ?? []).map((item) => ({
                    src: item.image_url,
                    alt: item.name,
                  }))}
                />
                <span className="text-xs text-foreground-muted">
                  {getOrderUnits(order)} unidades
                </span>
              </td>
              <td className="table_row border-collapse p-2 md:p-3 text-right text-sm text-foreground">
                <div className="flex flex-col items-end gap-1">
                  <span>{formatCurrency(totals.itemsGross)}</span>
                  {getDiscount(totals.totalDiscount)}
                </div>
              </td>
              <td className="table_row border-collapse p-2 md:p-3 text-right text-sm text-foreground">
                <div className="flex flex-col items-end gap-1">
                  <span>{formatCurrency(totals.shipmentCost)}</span>
                  <span className="text-xs text-foreground-muted">
                    Peso: {getShipmentWeight(order)}
                  </span>
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(shipmentStatus)}`}
                  >
                    {getShipmentStatusLabel(order)}
                  </span>
                </div>
              </td>
              <td className="table_row border-collapse p-2 md:p-3 text-right font-semibold text-foreground">
                {formatCurrency(totals.grandTotal)}
                <span
                  className={`mt-1 max-w-max rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(paymentStatus)}`}
                >
                  {getPaymentStatusLabel(order)}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
