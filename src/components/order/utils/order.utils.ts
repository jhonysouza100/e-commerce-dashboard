import { ITEMS_PER_PAGE } from "@/const/constants";
import { PAYMENT_STATUSES } from "@/components/order/interface/order.interface";
import type {
  Order,
  OrderShipmentStatus,
  PaymentStatus,
  ShipmentStatus,
} from "@/components/order/interface/order.interface";
import { ListOrdersQuery } from "@/components/order/hooks/useOrdersRequests";

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  APROBADO: "Aprobado",
  PENDIENTE: "Pendiente",
  ACREDITADO: "Acreditado",
  COMPLETADO: "Completado",
  CANCELADO: "Cancelado",
};

export const shipmentStatusLabels: Record<ShipmentStatus, string> = {
  pending: "Pendiente",
  preparing: "En preparación",
  ready_pickup: "Listo para despacho",
  shipped: "Despachado",
  in_transit: "En tránsito",
  out_delivery: "En reparto",
  delivered: "Entregado",
  failed_attempt: "Visita fallida",
  returned: "Devuelto",
  cancelled: "Cancelado",
};

export function amount(value: number | string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getOrderUnits(order: Order): number {
  return order.items?.reduce((total, item) => total + item.quantity, 0) ?? 0;
}

export function getOrderPaymentStatus(order: Order): PaymentStatus | undefined {
  return order.payment?.order_status;
}

export function getOrderShipmentHistory(order: Order): OrderShipmentStatus[] {
  return [...(order.shipment?.deliveryStatus ?? [])].sort(
    (first, second) => Date.parse(first.date) - Date.parse(second.date),
  );
}

export function getOrderShipmentStatus(order: Order): ShipmentStatus | undefined {
  return getOrderShipmentHistory(order).at(-1)?.status;
}

export function getOrderFinancials(order: Order) {
  const itemsGross = order.items?.reduce(
    (total, item) => total + amount(item.price) * item.quantity,
    0,
  ) ?? 0;
  const itemsSubtotal = order.items?.reduce(
    (total, item) => total + amount(item.subtotal) * item.quantity,
    0,
  ) ?? 0;
  const subtotal = amount(order.subtotal);
  const orderTotal = amount(order.total);
  const shipmentCost = amount(order.shipment?.shipment_cost);
  const productDiscount = Math.max(0, itemsGross - itemsSubtotal);
  const additionalDiscount = Math.max(0, subtotal - orderTotal);

  return {
    itemsGross,
    productDiscount,
    additionalDiscount,
    totalDiscount: productDiscount + additionalDiscount,
    subtotal,
    orderTotal,
    shipmentCost,
    grandTotal: orderTotal + shipmentCost,
  };
}

export function statusClass(status?: string): string {
  if (["APROBADO", "ACREDITADO", "COMPLETADO", "delivered"].includes(status ?? "")) {
    return "bg-success text-success-foreground";
  }
  if (["CANCELADO", "cancelled", "failed_attempt", "returned"].includes(status ?? "")) {
    return "bg-danger text-danger-foreground";
  }
  if (status === "PENDIENTE" || status === "pending") {
    return "bg-warning text-warning-foreground";
  }
  return "bg-neutral text-neutral-foreground";
}

export type OrderFilters = Omit<ListOrdersQuery, "tenant_id">;

export function getOrdersQuery(searchParams: Pick<URLSearchParams, "get">): OrderFilters {
  const requestedPage = Number(searchParams.get("page"));
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const orderIdValue = Number(searchParams.get("order_id"));
  const order_id =
    Number.isSafeInteger(orderIdValue) && orderIdValue > 0
      ? orderIdValue
      : undefined;
  const minPriceValue = searchParams.get("min_price");
  const maxPriceValue = searchParams.get("max_price");
  const minPrice = minPriceValue ? Number(minPriceValue) : undefined;
  const maxPrice = maxPriceValue ? Number(maxPriceValue) : undefined;
  const status = PAYMENT_STATUSES.find(
    (value) => value === searchParams.get("status"),
  );

  return {
    page,
    limit: ITEMS_PER_PAGE,
    order_id,
    status,
    min_price:
      minPrice !== undefined && Number.isFinite(minPrice) && minPrice >= 0
        ? minPrice
        : undefined,
    max_price:
      maxPrice !== undefined && Number.isFinite(maxPrice) && maxPrice >= 0
        ? maxPrice
        : undefined,
    from: searchParams.get("from") || undefined,
    to: searchParams.get("to") || undefined,
  };
}
