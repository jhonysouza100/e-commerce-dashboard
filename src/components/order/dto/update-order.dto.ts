export interface UpdateShipmentDto {
  deliveredType?: string;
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
}

export interface UpdatePaymentDto {
  method?: string;
}