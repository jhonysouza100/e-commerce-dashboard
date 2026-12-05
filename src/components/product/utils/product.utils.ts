import type { CreateProductDto, ProductColorInterface } from "../dtos/create-product.dto";
import type { UpdateProductDto } from "../dtos/update-product.dto";
import { ITEMS_PER_PAGE } from "@/const/constants";
import type { ListProductsQuery } from "../hooks/useProductsRequests";

export type ProductFormValues = CreateProductDto & {
  color?: ProductColorInterface;
};

const optionalNumber = (value: unknown): number | undefined => {
  if (value === "" || value === null || value === undefined) return undefined;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const cleanOptionalString = (value: unknown): string | undefined => {
  if (typeof value !== "string" || value.trim() === "") return undefined;
  return value.trim();
};

const getPositiveInteger = (value: string | null): number | undefined => {
  if (!value || !/^\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
};

const getNonNegativeNumber = (value: string | null): number | undefined => {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
};

const getBoolean = (value: string | null): boolean | undefined => {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

export type ProductFilters = Omit<ListProductsQuery, "tenant_id">;

/**
 * Extracts product filters from the given search parameters.
 * @param searchParams The URL search parameters to extract filters from.
 * @returns An object containing the extracted product filters.
 */
export function getProductsQuery(
  searchParams: Pick<URLSearchParams, "get">,
): ProductFilters {
  return {
    page: getPositiveInteger(searchParams.get("page")) ?? 1,
    limit: ITEMS_PER_PAGE,
    q: cleanOptionalString(searchParams.get("q")),
    id: getPositiveInteger(searchParams.get("id")),
    topic: cleanOptionalString(searchParams.get("topic")),
    minPrice: getNonNegativeNumber(searchParams.get("minPrice")),
    maxPrice: getNonNegativeNumber(searchParams.get("maxPrice")),
    isActive: getBoolean(searchParams.get("isActive")),
    stock: getBoolean(searchParams.get("stock")),
  };
}

/**
 * Normalizes the product form values into a CreateProductDto object.
 * @param form The product form values to normalize.
 * @returns A CreateProductDto object containing the normalized product data.
 */
export function normalizeProductForm(form: ProductFormValues): CreateProductDto {
  const specifications = form.specifications?.filter(
    (spec) => spec.label.trim() !== "" || spec.value.trim() !== "",
  );
  const color = form.color && (form.color.name.trim() || form.color.value.trim())
    ? { name: form.color.name.trim(), value: form.color.value.trim() }
    : undefined;
  const dimensions = form.dimensions
    ? {
        weight: optionalNumber(form.dimensions.weight),
        height: optionalNumber(form.dimensions.height),
        width: optionalNumber(form.dimensions.width),
        length: optionalNumber(form.dimensions.length),
      }
    : undefined;

  const payload: CreateProductDto = {
    name: form.name.trim(),
    topic: form.topic?.trim(),
    description: form.description.trim(),
    category: form.category,
    brand: form.brand.trim(),
    model: form.model.trim(),
    price: optionalNumber(form.price) ?? 0,
    isActive: Boolean(form.isActive),
  };

  const alias = cleanOptionalString(form.alias);
  const stock = optionalNumber(form.stock);
  const minCount = optionalNumber(form.minCount);
  const maxCount = optionalNumber(form.maxCount);
  const discount = optionalNumber(form.discount);

  if (alias !== undefined) payload.alias = alias;
  if (stock !== undefined) payload.stock = stock;
  if (minCount !== undefined) payload.minCount = minCount;
  if (maxCount !== undefined) payload.maxCount = maxCount;
  if (discount !== undefined) payload.discount = discount;
  if (specifications?.length) payload.specifications = specifications;
  if (dimensions && Object.values(dimensions).every((value) => value !== undefined)) {
    payload.dimensions = dimensions as NonNullable<CreateProductDto["dimensions"]>;
  }
  if (form.gallery?.length) {
    payload.gallery = form.gallery.map(({ public_id, secure_url }) => ({ public_id, secure_url }));
  }
  if (color) payload.color = color;

  return payload;
}

/**
 * Normalizes the product form values into an UpdateProductDto object.
 * @param form The product form values to normalize.
 * @returns An UpdateProductDto object containing the normalized product data.
 */
export function normalizeProductUpdate(form: ProductFormValues): UpdateProductDto {
  return normalizeProductForm(form);
}