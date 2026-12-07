"use client";

import { useState, type ChangeEvent, type FormEvent, type HTMLInputTypeAttribute } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import {
  RiExternalLinkLine,
  RiMailLine,
  RiMapPin2Line,
  RiPhoneLine,
  RiUser3Line,
} from "@remixicon/react";
import Button from "@/ui/Button";
import { formatCurrency, formatDate } from "@/utils/handleFormatValues";
import {
  type Order,
  type OrderShipmentStatus,
} from "@/components/order/interface/order.interface";
import {
  updateOrderPaymentRequest,
  updateOrderShipmentRequest,
} from "@/components/order/hooks/useOrdersRequests";
import {
  amount,
  getOrderFinancials,
  getOrderPaymentStatus,
  getOrderShipmentHistory,
  getOrderShipmentStatus,
  getOrderUnits,
  paymentStatusLabels,
  shipmentStatusLabels,
  statusClass,
} from "./utils/order.utils";
import { type UpdateShipmentDto } from "@/components/order/dto/update-order.dto";

type OrderDetailProps = {
  order: Order;
  canEdit: boolean;
};

type ShipmentFieldName = keyof UpdateShipmentDto;

type ShipmentFieldProps = {
  label: string;
  name: ShipmentFieldName;
  value?: string;
  type?: HTMLInputTypeAttribute;
  disabled: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

const cardClassName =
  "rounded-2xl border border-border bg-background p-4 shadow-sm sm:p-5";
const fieldClassName =
  "min-w-0 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

const SHIPMENT_FIELDS: Array<{
  label: string;
  name: ShipmentFieldName;
  type?: HTMLInputTypeAttribute;
}> = [
  { label: "Nombre completo", name: "fullName" },
  { label: "DNI", name: "dni" },
  { label: "Teléfono", name: "phone", type: "tel" },
  { label: "Correo electrónico", name: "email", type: "email" },
  { label: "Calle", name: "streetName" },
  { label: "Número", name: "streetNumber" },
  { label: "Ciudad", name: "city" },
  { label: "Provincia", name: "provinceName" },
  { label: "Código de provincia", name: "provinceCode" },
  { label: "Código postal", name: "postalCodeDestination" },
  { label: "Código postal de origen", name: "postalCodeOrigin" },
  { label: "Sucursal", name: "pickupLocation" },
];
const REQUIRED_SHIPMENT_FIELDS: ShipmentFieldName[] = [
  "fullName",
  "dni",
  "phone",
  "postalCodeDestination",
];
const EDITABLE_SHIPMENT_FIELDS: ShipmentFieldName[] = [
  "deliveredType",
  ...SHIPMENT_FIELDS.map(({ name }) => name),
];
function getCustomerName(order: Order): string {
  return (
    order.customer?.name ||
    order.shipment?.fullName ||
    (order.customer?.id
      ? `Cliente #${order.customer.id}`
      : order.customer_id
        ? `Cliente #${order.customer_id}`
        : "Cliente sin datos")
  );
}

function getCustomerInitials(name: string): string {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]);
  return initials.join("").toLocaleUpperCase() || "CL";
}

function getShippingAddress(order: Order): string {
  const shipment = order.shipment;
  const address = order.customer?.address;
  const street = [
    shipment?.streetName ?? address?.streetName,
    shipment?.streetNumber ?? address?.streetNumber,
  ]
    .filter(Boolean)
    .join(" ");
  return [
    street,
    address?.neighborhood,
    shipment?.city ?? address?.city,
    shipment?.provinceName ?? address?.province,
    shipment?.postalCodeDestination ?? address?.postalCode,
    address?.country,
  ]
    .filter(Boolean)
    .join(", ") || "Sin datos de dirección";
}

function ShipmentTimeline({
  deliveryStatus,
  trackingUrl,
  orderCreatedAt,
  orderUpdatedAt,
}: {
  deliveryStatus?: OrderShipmentStatus[];
  trackingUrl?: string;
  orderCreatedAt: string;
  orderUpdatedAt: string;
}) {
  const history = deliveryStatus ?? [];
  const currentStatus = history.at(-1);

  return (
    <section className={`${cardClassName} grid gap-4`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Seguimiento del envío</h2>
          <p className="mt-1 text-sm text-foreground-muted">
            Estado actual e historial de cambios reportados por el transporte.
          </p>
        </div>
        {trackingUrl && (
          <a
            href={trackingUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Abrir seguimiento
            <RiExternalLinkLine size={15} aria-hidden="true" />
          </a>
        )}
      </div>

      {currentStatus && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-secondary p-3">
          <span className="text-sm font-medium text-foreground">Estado actual</span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(currentStatus.status)}`}
          >
            {shipmentStatusLabels[currentStatus.status] ?? currentStatus.status}
          </span>
        </div>
      )}

      {history.length ? (
        <ol aria-label="Historial de seguimiento del envío" className="grid gap-0">
          {history.map((entry, index) => (
            <li
              key={`${entry.date}-${entry.status}-${index}`}
              className="flex gap-3"
            >
              <span className="relative flex w-4 shrink-0 justify-center">
                <span
                  className={`z-10 mt-1.5 h-3 w-3 rounded-full ${
                    index === history.length - 1 ? "bg-primary" : "bg-foreground-muted/50"
                  }`}
                />
                {index < history.length - 1 && (
                  <span className="absolute top-4 bottom-0 w-px bg-border" />
                )}
              </span>
              <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pb-4">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {shipmentStatusLabels[entry.status] ?? entry.status}
                  </p>
                  <p className="text-xs text-foreground-muted">
                    {index === history.length - 1 ? "Último cambio" : "Cambio registrado"}
                  </p>
                </div>
                <time
                  dateTime={entry.date}
                  className="shrink-0 text-xs text-foreground-muted"
                >
                  {formatDate(entry.date)}
                </time>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-xl bg-surface-secondary p-3 text-sm text-foreground-muted">
          Todavía no hay cambios de estado registrados para este envío.
        </p>
      )}

      <div className="grid gap-2 border-t border-border pt-3 text-xs text-foreground-muted sm:grid-cols-2">
        <p>Orden creada: {formatDate(orderCreatedAt)}</p>
        <p>Última actualización de la orden: {formatDate(orderUpdatedAt)}</p>
      </div>
    </section>
  );
}

function ShipmentField({
  label,
  name,
  value,
  type = "text",
  disabled,
  onChange,
}: ShipmentFieldProps) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <input
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        disabled={disabled}
        className={fieldClassName}
      />
    </label>
  );
}

function SummaryItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-surface-secondary p-3">
      <dt className="text-xs text-foreground-muted">{label}</dt>
      <dd className="mt-1 truncate text-sm font-semibold text-foreground">
        {value}
      </dd>
    </div>
  );
}

export default function OrderDetail({ order, canEdit }: OrderDetailProps) {
  const queryClient = useQueryClient();
  const [paymentMethod, setPaymentMethod] = useState(order.payment?.method || "");
  const [shipment, setShipment] = useState<UpdateShipmentDto>({
    deliveredType: order.shipment?.deliveredType ?? "D",
    ...order.shipment,
  });
  const [shipmentError, setShipmentError] = useState("");

  const invalidate = async (updatedOrder: Order) => {
    queryClient.setQueryData(["order", order.id, order.tenant_id], updatedOrder);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["orders"] }),
      queryClient.invalidateQueries({ queryKey: ["order", order.id] }),
    ]);
  };

  const shipmentMutation = useMutation({
    mutationFn: (payload: UpdateShipmentDto) =>
      updateOrderShipmentRequest(order.id, payload),
    onSuccess: (updatedOrder) => {
      setShipment({ ...updatedOrder.shipment });
      return invalidate(updatedOrder);
    },
  });
  const paymentMutation = useMutation({
    mutationFn: (method: string) =>
      updateOrderPaymentRequest(order.id, { method }),
    onSuccess: (updatedOrder) => {
      setPaymentMethod(updatedOrder.payment?.method || "");
      return invalidate(updatedOrder);
    },
  });

  const updateShipmentField = (
    field: ShipmentFieldName,
    value: string,
  ) => {
    setShipment((current) => ({ ...current, [field]: value }));
    setShipmentError("");
  };

  const submitShipment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit) return;

    if (
      !order.shipment &&
      REQUIRED_SHIPMENT_FIELDS.some((field) => !shipment[field]?.trim())
    ) {
      setShipmentError(
        "Completá nombre, DNI, teléfono y código postal para agregar el envío.",
      );
      return;
    }

    const payload: UpdateShipmentDto = {};
    for (const field of EDITABLE_SHIPMENT_FIELDS) {
      const value = shipment[field];
      if (value === undefined || value === order.shipment?.[field]) continue;
      if (value === "" && REQUIRED_SHIPMENT_FIELDS.includes(field)) {
        setShipmentError(
          "Nombre, DNI, teléfono y código postal no pueden quedar vacíos.",
        );
        return;
      }
      payload[field] = value;
    }

    if (Object.keys(payload).length > 0) shipmentMutation.mutate(payload);
  };

  const totalUnits = getOrderUnits(order);
  const itemCount = order.items?.length ?? 0;
  const totals = getOrderFinancials(order);
  const shipmentCost = totals.shipmentCost;
  const customerName = getCustomerName(order);
  const customerEmail = order.customer?.email || order.shipment?.email;
  const customerPhone = order.customer?.phone || order.shipment?.phone;
  const customerIdentity = order.customer?.identity || order.shipment?.dni;
  const currentPaymentStatus = getOrderPaymentStatus(order);
  const currentShipmentStatus = getOrderShipmentStatus(order);

  return (
    <div className="grid gap-5">
      <section className={cardClassName}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-foreground-muted">Detalle de orden</p>
            <h1 className="mt-1 text-2xl font-bold text-foreground">
              Orden #{order.id}
            </h1>
            <p className="mt-1 text-sm text-foreground-muted">
              Creada el {formatDate(order.createdAt)}
            </p>
          </div>
          <div className="grid justify-items-end gap-1">
            <span
              className={`inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${statusClass(currentPaymentStatus)}`}
            >
              Pago: {currentPaymentStatus
                ? paymentStatusLabels[currentPaymentStatus]
                : "Sin estado"}
            </span>
            <span
              className={`inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${statusClass(currentShipmentStatus)}`}
            >
              Envío: {currentShipmentStatus
                ? shipmentStatusLabels[currentShipmentStatus]
                : order.shipment
                  ? "Pendiente"
                  : "Sin envío"}
            </span>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryItem
            label="Productos distintos"
            value={String(itemCount)}
          />
          <SummaryItem
            label="Unidades"
            value={`${totalUnits} ${totalUnits === 1 ? "unidad" : "unidades"}`}
          />
          <SummaryItem
            label="Descuentos"
            value={`−${formatCurrency(totals.totalDiscount)}`}
          />
          <SummaryItem
            label="Total final con envío"
            value={formatCurrency(totals.grandTotal)}
          />
        </dl>
      </section>

      <section className={`${cardClassName} grid gap-4`}>
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-surface-secondary text-lg font-bold text-foreground"
          >
            {order.customer?.picture ? (
              <Image
                src={order.customer.picture}
                alt={`Foto de ${customerName}`}
                width={56}
                height={56}
                className="h-full w-full object-cover"
              />
            ) : (
              <span aria-hidden="true">{getCustomerInitials(customerName)}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-foreground">Datos del cliente</h2>
            <p className="truncate text-sm text-foreground-muted">{customerName}</p>
          </div>
          <div className="text-sm text-foreground-muted">
            ID de cliente: #{order.customer?.id ?? order.customer_id ?? "—"}
          </div>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className="min-w-0 rounded-xl bg-surface-secondary p-3">
            <dt className="flex items-center gap-1.5 text-xs text-foreground-muted">
              <RiMailLine size={14} aria-hidden="true" /> Correo electrónico
            </dt>
            <dd className="mt-1 truncate text-sm font-semibold text-foreground">
              {customerEmail ? (
                <a className="hover:underline" href={`mailto:${customerEmail}`}>
                  {customerEmail}
                </a>
              ) : "Sin informar"}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl bg-surface-secondary p-3">
            <dt className="flex items-center gap-1.5 text-xs text-foreground-muted">
              <RiPhoneLine size={14} aria-hidden="true" /> Teléfono
            </dt>
            <dd className="mt-1 truncate text-sm font-semibold text-foreground">
              {customerPhone ? (
                <a className="hover:underline" href={`tel:${customerPhone}`}>
                  {customerPhone}
                </a>
              ) : "Sin informar"}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl bg-surface-secondary p-3">
            <dt className="flex items-center gap-1.5 text-xs text-foreground-muted">
              <RiUser3Line size={14} aria-hidden="true" /> DNI
            </dt>
            <dd className="mt-1 truncate text-sm font-semibold text-foreground">
              {customerIdentity || "Sin informar"}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl bg-surface-secondary p-3 sm:col-span-2 xl:col-span-1">
            <dt className="flex items-center gap-1.5 text-xs text-foreground-muted">
              <RiMapPin2Line size={14} aria-hidden="true" /> Dirección de entrega
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {getShippingAddress(order)}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl bg-surface-secondary p-3">
            <dt className="text-xs text-foreground-muted">Tipo de entrega</dt>
            <dd className="mt-1 truncate text-sm font-semibold text-foreground">
              {order.shipment?.deliveredType === "S" ? "Retiro en sucursal" : order.shipment ? "A domicilio" : "Sin envío"}
            </dd>
          </div>
          {order.customer?.age != null && (
            <div className="min-w-0 rounded-xl bg-surface-secondary p-3">
              <dt className="text-xs text-foreground-muted">Edad</dt>
              <dd className="mt-1 truncate text-sm font-semibold text-foreground">
                {order.customer.age}
              </dd>
            </div>
          )}
          {order.customer?.nationality && (
            <div className="min-w-0 rounded-xl bg-surface-secondary p-3">
              <dt className="text-xs text-foreground-muted">Nacionalidad</dt>
              <dd className="mt-1 truncate text-sm font-semibold text-foreground">
                {order.customer.nationality}
              </dd>
            </div>
          )}
          {order.shipment?.pickupLocation && (
            <div className="min-w-0 rounded-xl bg-surface-secondary p-3">
              <dt className="text-xs text-foreground-muted">Sucursal</dt>
              <dd className="mt-1 truncate text-sm font-semibold text-foreground">
                {order.shipment.pickupLocation}
              </dd>
            </div>
          )}
        </dl>
      </section>

      {order.shipment ? (
        <ShipmentTimeline
          deliveryStatus={getOrderShipmentHistory(order)}
          trackingUrl={order.shipment.shipment_url}
          orderCreatedAt={order.createdAt}
          orderUpdatedAt={order.updatedAt}
        />
      ) : (
        <section className={`${cardClassName} grid gap-2`}>
          <h2 className="font-semibold text-foreground">Seguimiento del envío</h2>
          <p className="text-sm text-foreground-muted">
            Esta orden no tiene datos de envío ni etapas de seguimiento.
          </p>
        </section>
      )}

      <section className={cardClassName}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Productos</h2>
            <p className="mt-1 text-sm text-foreground-muted">
              {order.items?.length ?? 0}{" "}
              {(order.items?.length ?? 0) === 1 ? "producto" : "productos"} ·{" "}
              {totalUnits} {totalUnits === 1 ? "unidad" : "unidades"}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-155 border-collapse text-left text-sm">
            <thead className="bg-surface-secondary text-xs uppercase tracking-wide text-foreground-muted">
              <tr>
                <th scope="col" className="px-3 py-3 font-semibold sm:px-4">Producto</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold sm:px-4">Cantidad</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold sm:px-4">Precio unitario</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold sm:px-4">Descuento total</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold sm:px-4">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {order.items?.map((item) => {
                const lineGross = amount(item.price) * item.quantity;
                const lineSubtotal = amount(item.subtotal) * item.quantity;
                const lineDiscount = Math.max(0, lineGross - lineSubtotal);

                return (
                  <tr key={`${item.item_id}-${item.name}`}>
                    <td className="px-3 py-3 font-medium text-foreground sm:px-4">
                      <span className="block max-w-56 truncate">{item.name}</span>
                      <span className="mt-1 block text-xs text-foreground-muted">
                        ID {item.item_id}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right text-foreground sm:px-4">
                      {item.quantity}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-foreground sm:px-4">
                      {formatCurrency(amount(item.price))}
                    </td>
                    <td className="px-3 py-3 text-right text-foreground-muted sm:px-4">
                      <span className="block">
                        {amount(item.discount) > 0
                          ? `${amount(item.discount)}%`
                          : "Sin descuento"}
                      </span>
                      <span className="text-xs">−{formatCurrency(lineDiscount)}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-foreground sm:px-4">
                      {formatCurrency(lineSubtotal)}
                    </td>
                  </tr>
                );
              })}
              {!order.items?.length && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-foreground-muted"
                  >
                    Esta orden no tiene productos registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <dl className="ml-auto mt-4 grid w-full max-w-md gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Bruto de productos</dt>
            <dd className="font-medium text-foreground">
              {formatCurrency(totals.itemsGross)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Descuentos de productos</dt>
            <dd className="font-medium text-success">
              −{formatCurrency(totals.productDiscount)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Subtotal después de descuentos</dt>
            <dd className="font-medium text-foreground">
              {formatCurrency(totals.subtotal)}
            </dd>
          </div>
          {totals.additionalDiscount > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">Otros descuentos aplicados</dt>
              <dd className="font-medium text-success">
                −{formatCurrency(totals.additionalDiscount)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4 border-t border-border pt-2 text-base">
            <dt className="font-semibold text-foreground">Total de productos</dt>
            <dd className="font-semibold text-foreground">
              {formatCurrency(totals.orderTotal)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Costo de envío</dt>
            <dd className="font-medium text-foreground">
              {formatCurrency(totals.shipmentCost)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-2 text-base">
            <dt className="font-bold text-foreground">Total final de la orden</dt>
            <dd className="font-bold text-foreground">
              {formatCurrency(totals.grandTotal)}
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className={`${cardClassName} grid content-start gap-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Pago</h2>
              <p className="mt-1 text-sm text-foreground-muted">
                Datos sincronizados con Mercado Pago.
              </p>
            </div>
            {order.payment?.payment_url && (
              <a
                href={order.payment.payment_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Ver pago
                <RiExternalLinkLine size={15} aria-hidden="true" />
              </a>
            )}
          </div>

          <dl className="grid gap-3 sm:grid-cols-2">
            <SummaryItem
              label="Método"
              value={order.payment?.method || "Sin informar"}
            />
            <SummaryItem
              label="Estado"
              value={
                order.payment?.status_detail ||
                order.payment?.status ||
                currentPaymentStatus ||
                "Sin información"
              }
            />
            <SummaryItem
              label="ID de pago"
              value={order.payment?.payment_id || "Sin informar"}
            />
            <SummaryItem
              label="Preferencia"
              value={order.payment?.preference_id || "Sin informar"}
            />
          </dl>

          {canEdit && (
            <form
              className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  paymentMethod &&
                  paymentMethod !== order.payment?.method
                ) {
                  paymentMutation.mutate(paymentMethod);
                }
              }}
            >
              <label className="grid min-w-0 flex-1 gap-1.5 text-sm">
                <span className="font-medium text-foreground">Método de pago</span>
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className={fieldClassName}
                >
                  <option value="">Seleccionar método</option>
                  <option value="Mercadopago">Mercadopago</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Acordar el método de pago">
                    Acordar el método de pago
                  </option>
                </select>
              </label>
              <Button
                type="submit"
                size="small"
                disabled={
                  paymentMutation.isPending ||
                  !paymentMethod ||
                  paymentMethod === order.payment?.method
                }
                className="self-end"
              >
                {paymentMutation.isPending ? "Guardando..." : "Guardar"}
              </Button>
            </form>
          )}
          {paymentMutation.isError && (
            <p role="alert" className="text-sm text-danger">
              {paymentMutation.error.message}
            </p>
          )}
        </section>

        <section className={`${cardClassName} grid content-start gap-4`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Envío</h2>
              <p className="mt-1 text-sm text-foreground-muted">
                Los cambios se guardan en la orden y pueden notificar al cliente.
              </p>
            </div>
            <span className="rounded-full bg-surface-secondary px-3 py-1 text-xs font-medium text-foreground-muted">
              {currentShipmentStatus
                ? shipmentStatusLabels[currentShipmentStatus]
                : order.shipment
                  ? "Pendiente"
                  : "Sin envío"}
            </span>
          </div>

          {order.shipment || canEdit ? (
            <form onSubmit={submitShipment} className="grid gap-4">
              {!order.shipment && (
                <p className="text-sm text-foreground-muted">
                  Esta orden no tiene envío. Completá los datos para agregarlo.
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  <span className="font-medium text-foreground">Tipo de entrega</span>
                  <select
                    value={shipment.deliveredType || "D"}
                    onChange={(event) =>
                      updateShipmentField("deliveredType", event.target.value)
                    }
                    disabled={!canEdit}
                    className={fieldClassName}
                  >
                    <option value="D">Domicilio</option>
                    <option value="S">Sucursal</option>
                  </select>
                </label>
                {SHIPMENT_FIELDS.map((field) => (
                  <ShipmentField
                    key={field.name}
                    {...field}
                    value={shipment[field.name]}
                    disabled={!canEdit}
                    onChange={(event) =>
                      updateShipmentField(field.name, event.target.value)
                    }
                  />
                ))}
              </div>

              {order.shipment && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                  <div className="text-sm">
                    <span className="text-foreground-muted">Costo registrado: </span>
                    <strong className="text-foreground">
                      {formatCurrency(shipmentCost)}
                    </strong>
                  </div>
                </div>
              )}
              {shipmentError && (
                <p role="alert" className="text-sm text-danger">
                  {shipmentError}
                </p>
              )}
              {shipmentMutation.isError && (
                <p role="alert" className="text-sm text-danger">
                  {shipmentMutation.error.message}
                </p>
              )}
              {canEdit && (
                <div className="flex justify-end border-t border-border pt-3">
                  <Button
                    type="submit"
                    size="small"
                    disabled={
                      shipmentMutation.isPending ||
                      !EDITABLE_SHIPMENT_FIELDS.some(
                        (field) =>
                          shipment[field] !== order.shipment?.[field],
                      )
                    }
                  >
                    {shipmentMutation.isPending ? "Guardando..." : "Guardar envío"}
                  </Button>
                </div>
              )}
            </form>
          ) : (
            <p className="rounded-xl bg-surface-secondary p-4 text-sm text-foreground-muted">
              Esta orden no tiene datos de envío.
            </p>
          )}
        </section>
      </div>

      <p className="text-right text-xs text-foreground-muted">
        Última actualización: {formatDate(order.updatedAt)}
      </p>
    </div>
  );
}
