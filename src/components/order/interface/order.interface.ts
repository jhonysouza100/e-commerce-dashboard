export const PAYMENT_STATUSES = [
  "APROBADO",
  "PENDIENTE",
  "ACREDITADO",
  "COMPLETADO",
  "CANCELADO",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SHIPMENT_STATUSES = [
  "pending",
  "preparing",
  "ready_pickup",
  "shipped",
  "in_transit",
  "out_delivery",
  "delivered",
  "failed_attempt",
  "returned",
  "cancelled",
] as const;

export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export interface OrderItem {
  item_id: number;
  name: string;
  quantity: number;
  price: number | string;
  discount?: number | string;
  subtotal: number | string;
  image_url?: string;
}

export interface OrderCustomer {
  id: number;
  name: string;
  email?: string | null;
  picture?: string;
  identity?: string | null;
  age?: number | null;
  nationality?: string | null;
  phone?: string | null;
  address?: {
    streetNumber?: string;
    streetName?: string;
    neighborhood?: string;
    city?: string;
    province?: string;
    country?: string;
    postalCode?: number;
  } | null;
}

export interface OrderShipmentStatus {
  status: ShipmentStatus;
  date: string;
}

export interface OrderPayment {
  method?: string;
  preference_id?: string;
  payment_url?: string;
  payment_id?: string;
  order_status?: PaymentStatus;
  status?: string;
  status_detail?: string;
}

export interface OrderShipment {
  deliveryStatus?: OrderShipmentStatus[];
  deliveredType?: "D" | "S" | string;
  pickupLocation?: string;
  fullName?: string;
  dni?: string;
  phone?: string;
  email?: string;
  streetName?: string;
  streetNumber?: string;
  city?: string;
  provinceName?: string;
  provinceCode?: string;
  postalCodeDestination?: string;
  postalCodeOrigin?: string;
  shipment_url?: string;
  shipment_cost?: number | string;
  dimensions?: {
    declaredValue?: number;
    weight?: number;
    height?: number;
    width?: number;
    length?: number;
  };
}

export interface Order {
  id: number;
  customer_id?: number | null;
  tenant_id: number;
  customer?: OrderCustomer | null;
  subtotal: number | string;
  total: number | string;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
  payment?: OrderPayment;
  shipment?: OrderShipment;
}