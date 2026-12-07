
/**
 * Formats a price with an optional discount
 * @param price - The original price
 * @param discount - The discount percentage (optional)
 * @returns - An object containing the final and original prices
 */
export const handleFormatPrice = (price: number, discount?: number) => {
  const finalPriceWithDiscount = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  })
    .format((price || 0) * (1 - (discount || 0) / 100))
    .replace(/,\d+$/, "");

  const originalPrice =
    new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 2,
    })
      .format(price || 0)
      .replace(/,\d+$/, "")

  return {
    finalPrice: finalPriceWithDiscount,
    originalPrice: originalPrice,
  };
};

/**
 * Formats a number into a currency string in Argentine Pesos (ARS)
 * @param amount - The number to be formatted
 * @returns - A string representing the formatted currency
 */
export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  }).format(amount).replace(/,\d+$/, "")
}

/**
 * Formats a number into a compact string representation (e.g., 1.2K, 3.4M, 5.6B)
 * @param value - The number to be formatted
 * @returns - A string representing the compact number format
 */
export const formatCompactNumber = (value: number) => {
  const absoluteValue = Math.abs(value);
  const units = [
    { value: 1_000_000_000, suffix: "B" },
    { value: 1_000_000, suffix: "M" },
    { value: 1_000, suffix: "K" },
  ];
  const unit = units.find(({ value: unitValue }) => absoluteValue >= unitValue);

  if (!unit) return value.toString();

  const compactValue = value / unit.value;
  const formattedValue = compactValue.toFixed(1).replace(/\.0$/, "");

  return `${compactValue === 1 ? compactValue.toFixed(1) : formattedValue}${unit.suffix}`;
}

/**
 * Formats a date string or Date object into a human-readable format in Spanish (Argentina)
 * @param dateString - The date string or Date object to be formatted
 * @returns - A string representing the formatted date and time
 */
export const formatDate = (dateString: string | Date) => {
  const date = new Date(dateString);
  const formattedDate = date.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
  });
  const formattedTime = date.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  return `${formattedDate} · ${formattedTime}`;
}

/**
 * Formats weight in grams to a human-readable string in kilograms
 * @param weightInGrams - The weight in grams to be formatted
 * @returns - A string representing the weight in kilograms with up to 3 decimal places
 */
export const formatWeight = (weightInGrams: number): string => {
  const weightInKilograms = weightInGrams / 1000;

  return `${new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 3,
  }).format(weightInKilograms)} kg`;
}