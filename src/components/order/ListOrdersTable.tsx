"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { RiBox3Line } from "@remixicon/react";
import Loading from "@/ui/Loading";
import Message from "@/ui/Message";
import { formatCurrency, formatDate } from "@/utils/handleFormatPrice";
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
    order.shipment?.fullName ||
    (order.customer?.id
      ? `Cliente #${order.customer.id}`
      : order.customer_id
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

export default function ListOrdersTable() {
  const router = useRouter();
  const {
    listQuery,
    searchParams,
    activeCompany,
    isCompaniesLoading,
    companiesError,
  } = useOrdersListQuery();

  const orders = listQuery.data?.data ?? [];
  const returnTo = `/orders?${searchParams.toString()}`;
  const detailHref = (id: number) =>
    `/orders/${id}?${new URLSearchParams({ returnTo }).toString()}`;

  return (
    <section className="grid gap-4">
      {(listQuery.isLoading || (!activeCompany && isCompaniesLoading)) && (
        <div className="rounded-2xl border border-border bg-background p-6">
          <Loading message="órdenes..." />
        </div>
      )}

      {activeCompany && listQuery.isError && (
        <div className="rounded-2xl border border-danger-border bg-background p-4">
          <Message
            message={listQuery.error.message || "No se pudieron obtener las órdenes"}
            variant="danger"
          />
        </div>
      )}

      {!activeCompany && !isCompaniesLoading && (
        <div className="rounded-2xl border border-border bg-background p-4">
          <Message
            message={companiesError || "No hay compañías disponibles para consultar órdenes."}
            variant="neutral"
          />
        </div>
      )}

      {activeCompany && !listQuery.isLoading && !listQuery.isError && orders.length === 0 && (
        <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-border bg-background px-5 py-12 text-center">
          <RiBox3Line size={28} className="text-foreground-muted" aria-hidden="true" />
          <h3 className="font-semibold text-foreground">
            No hay órdenes para mostrar
          </h3>
          <p className="max-w-md text-sm text-foreground-muted">
            Probá cambiar los filtros o limpiar la búsqueda para volver a ver todas las órdenes.
          </p>
        </div>
      )}

      {activeCompany && !listQuery.isLoading && !listQuery.isError && orders.length > 0 && (
        <>
          <div className="grid gap-3 md:hidden">
            {orders.map((order) => {
              const paymentStatus = getOrderPaymentStatus(order);
              const shipmentStatus = getOrderShipmentStatus(order);
              const totals = getOrderFinancials(order);
              const itemCount = order.items?.length ?? 0;
              return (
                <Link
                  key={order.id}
                  href={detailHref(order.id)}
                  aria-label={`Ver orden ${order.id}, ${getPaymentStatusLabel(order)}`}
                  className="grid gap-4 rounded-2xl border border-border bg-background p-4 shadow-sm transition hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-foreground">Orden #{order.id}</p>
                      <p className="mt-1 truncate text-sm text-foreground-muted">
                        {getCustomerName(order)}
                      </p>
                    </div>
                    <div className="grid shrink-0 justify-items-end gap-1">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(paymentStatus)}`}>
                        Pago: {getPaymentStatusLabel(order)}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(shipmentStatus)}`}>
                        Envío: {getShipmentStatusLabel(order)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 border-y border-border py-3 text-sm">
                    <div>
                      <p className="text-xs text-foreground-muted">Productos</p>
                      <p className="mt-1 font-medium text-foreground">{itemCount}</p>
                    </div>
                    <div>
                      <p className="text-xs text-foreground-muted">Unidades</p>
                      <p className="mt-1 font-medium text-foreground">{getOrderUnits(order)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-foreground-muted">Fecha</p>
                      <p className="mt-1 font-medium text-foreground">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                  </div>

                  <dl className="grid gap-1.5 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-foreground-muted">Bruto de productos</dt>
                      <dd className="text-foreground">{formatCurrency(totals.itemsGross)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-foreground-muted">Descuentos</dt>
                      <dd className="font-medium text-success">−{formatCurrency(totals.totalDiscount)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-foreground-muted">Subtotal</dt>
                      <dd className="text-foreground">{formatCurrency(totals.subtotal)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-foreground-muted">Envío</dt>
                      <dd className="text-foreground">{formatCurrency(totals.shipmentCost)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 border-t border-border pt-2">
                      <dt className="font-semibold text-foreground">Total de la orden</dt>
                      <dd className="font-bold text-foreground">{formatCurrency(totals.grandTotal)}</dd>
                    </div>
                  </dl>
                </Link>
              );
            })}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-border bg-background shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1300px] border-collapse text-left">
                <thead className="bg-surface-secondary text-xs uppercase tracking-wide text-foreground-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Orden / cliente</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Estado pago</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Estado envío</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Productos / unidades</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Bruto productos</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Descuentos</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Subtotal</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Total orden</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((order) => {
                    const paymentStatus = getOrderPaymentStatus(order);
                    const shipmentStatus = getOrderShipmentStatus(order);
                    const totals = getOrderFinancials(order);
                    const itemCount = order.items?.length ?? 0;
                    return (
                      <tr
                        key={order.id}
                        onClick={(event) => {
                          if (
                            event.target instanceof Element &&
                            event.target.closest("a, button")
                          ) {
                            return;
                          }
                          router.push(detailHref(order.id));
                        }}
                        className="cursor-pointer transition-colors hover:bg-surface-hover focus-within:bg-surface-hover"
                      >
                        <td className="px-4 py-4">
                          <Link
                            href={detailHref(order.id)}
                            className="font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:underline"
                          >
                            #{order.id}
                          </Link>
                          <p className="mt-1 max-w-48 truncate text-xs text-foreground-muted">
                            {getCustomerName(order)}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(paymentStatus)}`}
                          >
                            {getPaymentStatusLabel(order)}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(shipmentStatus)}`}>
                            {getShipmentStatusLabel(order)}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right text-sm text-foreground">
                          <span className="block">{itemCount} productos</span>
                          <span className="text-xs text-foreground-muted">{getOrderUnits(order)} unidades</span>
                        </td>
                        <td className="px-4 py-4 text-right text-sm text-foreground">
                          {formatCurrency(totals.itemsGross)}
                        </td>
                        <td className="px-4 py-4 text-right text-sm font-medium text-success">
                          −{formatCurrency(totals.totalDiscount)}
                        </td>
                        <td className="px-4 py-4 text-right text-sm text-foreground">
                          {formatCurrency(totals.subtotal)}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold text-foreground">
                          {formatCurrency(totals.grandTotal)}
                          <p className="mt-1 text-xs font-normal text-foreground-muted">
                            incluye envío
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm text-foreground-muted">
                          {formatDate(order.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </>
      )}
    </section>
  );
}
