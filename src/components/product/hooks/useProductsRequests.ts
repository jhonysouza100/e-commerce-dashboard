import axios from "axios";
import { getSessionCookie } from "@/utils/handleCookies";
import { BACKEND_URL, SESSION_COOKIE} from "@/const/constants";
import { Product } from "../interface/product.interface";
import { ErrorResponse, handleAxiosErrorResponse, handleAxiosSuccessResponse, OkResponse } from "@/utils/handleAxiosResponses";
import { CreateProductDto } from "../dtos/create-product.dto";
import { UpdateProductDto } from "../dtos/update-product.dto";
import { ProductMediaFile } from "../interface/product.interface";
import { PaginationInterface } from "@/components/ui/Pagination";

const productRequest = axios.create({
  baseURL: `${BACKEND_URL}/products`,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Interceptor para agregar el token de autorización
productRequest.interceptors.request.use(async config => {
  const token = await getSessionCookie(SESSION_COOKIE);
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
}, error => {
  return Promise.reject(error);
});

export interface ListProductsQuery {
  id?: number;
  q?: string;
  name?: string;
  topic?: string;
  page?: number;
  limit?: number;
  minPrice?: number;
  maxPrice?: number;
  isActive?: boolean;
  stock?: boolean;
  tenant_id: number;
}

export interface ListProductsResponse {
  data: Product[];
  count: PaginationInterface;
}

/**
 * Retrieves products matching the supplied filters and pagination settings.
 *
 * @param query Filters and pagination options for the product list.
 * @returns The products and pagination metadata returned by the API.
 * @throws An error when the request fails.
 */
export async function listProductsRequest(query: ListProductsQuery): Promise<ListProductsResponse> {
  try {
    const response = await productRequest.get<ListProductsResponse>('', {
      params: query,
    });
    return response.data;
  } catch (error) {
    throw new Error((error as ErrorResponse).response?.data.message || (error as ErrorResponse).message);
  }
}

/**
 * Retrieves a product by its identifier.
 *
 * @param id Identifier of the product to retrieve.
 * @returns The requested product.
 * @throws An error when the request fails or the product is not found.
 */
export async function getProductRequest(id: number, companyId: number): Promise<Product> {
  try {
    const response = await productRequest.get<ListProductsResponse>("", {
      params: { id, tenant_id: companyId, page: 1, limit: 1 },
    });
    const product = response.data.data.at(0);
    if (!product) throw new Error("No se encontró el producto solicitado");
    return product;
  } catch (error) {
    handleAxiosErrorResponse(error as ErrorResponse);
    throw new Error("No se pudo obtener el producto");
  }
}

/**
 * Retrieves a product by its slug.
 *
 * @param slug Slug of the product to retrieve.
 * @returns The requested product.
 * @throws An error when the request fails.
 */
export async function getProductBySlugRequest(slug: string): Promise<Product> {
  try {
    const response = await productRequest.get<Product>(encodeURIComponent(slug));
    return response.data;
  } catch (error) {
    throw new Error((error as ErrorResponse).response?.data.message || (error as ErrorResponse).message);
  }
}

/**
 * Retrieves product slugs and image metadata required to generate the sitemap.
 *
 * @returns Product slugs, image metadata, and update timestamps.
 */
export async function getProductsSitemapBySlugRequest(): Promise<{
  slug: string;
  image: { public_id: string; secure_url: string } | null;
  updatedAt: string;
}[]> {
  try {
    const response = await productRequest.get<{
      slug: string;
      image: { public_id: string; secure_url: string } | null;
      updatedAt: string;
    }[]>("/slug/sitemap");
    return response.data;
  } catch (error) {
    throw new Error((error as ErrorResponse).response?.data.message || (error as ErrorResponse).message);
  }
}

/**
 * Retrieves products related to a category.
 *
 * @param category Category used to find related products.
 * @returns The related products.
 * @throws An error when the request fails.
 */
export async function getRelatedProductsRequest(category: string): Promise<Product[]> {
  try {
    const response = await productRequest.get<ListProductsResponse>("", {
      params: { isActive: true, page: 1, limit: 100 },
    });
    return response.data.data.filter((product) => product.category === category);
  } catch (error) {
    handleAxiosErrorResponse(error as ErrorResponse);
    throw new Error("No se pudieron obtener los productos relacionados");
  }
}

interface ProductMedia {
  image?: ProductMediaFile;
  gallery: ProductMediaFile[];
}

/**
 * Creates a product and uploads its associated media.
 *
 * @param product Product data to persist.
 * @param media Main image and gallery files associated with the product.
 * @returns The API response confirming the product creation.
 * @throws An error when the request fails.
 */
function getSuccessMessage(data: OkResponse | string): string {
  return typeof data === "string" ? data : data.message;
}

export async function createProductRequest(
  product: CreateProductDto,
  media: ProductMedia,
  companyId: number,
): Promise<OkResponse> {
  try {
    const formData = new FormData();
    media.gallery
      .filter((el) => el.tempUrl !== media.image?.tempUrl)
      .forEach((el) => formData.append("gallery", el.data));
    if (media.image) formData.append("image", media.image.data);
    // Agrega los datos del producto como una cadena JSON
    formData.append("product", JSON.stringify(product));
    
    const response = await productRequest.post<OkResponse | string>("", formData, {
      params: { tenant_id: companyId },
    });

    handleAxiosSuccessResponse(getSuccessMessage(response.data));
    return typeof response.data === "string" ? { message: response.data } : response.data;
  } catch (error) {
    handleAxiosErrorResponse(error as ErrorResponse);
    throw new Error("No se pudo crear el producto");
  }
}

/**
 * Removes the products identified by the supplied identifiers.
 *
 * @param ids Identifiers of the products to remove.
 * @returns The API response confirming the removal.
 * @throws An error when the request fails.
 */
export async function removeProductRequest(ids: number[], companyId: number): Promise<OkResponse> {
  try {
    const response = await productRequest.delete<OkResponse | string>(
      `/${encodeURIComponent(`[${ids.join(",")}]`)}`,
      { params: { tenant_id: companyId } },
    );
    handleAxiosSuccessResponse(getSuccessMessage(response.data));
    return typeof response.data === "string" ? { message: response.data } : response.data;
  } catch (error) {
    handleAxiosErrorResponse(error as ErrorResponse);
    throw new Error("No se pudo eliminar el item");
  }
}

/**
 * Creates duplicates of the products identified by the supplied identifiers.
 *
 * @param ids Identifiers of the products to duplicate.
 * @returns The API response confirming the duplication.
 * @throws An error when the request fails.
 */
export async function duplicateProductsRequest(ids: number[]): Promise<OkResponse> {
  try {
    const response = await productRequest.post<OkResponse | string>("/duplicate", { ids });
    handleAxiosSuccessResponse(getSuccessMessage(response.data));
    return typeof response.data === "string" ? { message: response.data } : response.data;
  } catch (error) {
    handleAxiosErrorResponse(error as ErrorResponse);
    throw new Error("No se pudo duplicar el item");
  }
}

/**
 * Deactivates the products identified by the supplied identifiers.
 *
 * @param ids Identifiers of the products to deactivate.
 * @returns The API response confirming the status update.
 * @throws An error when the request fails.
 */
export async function desactiveProductRequest(ids: number[]): Promise<OkResponse> {
  try {
    const response = await productRequest.patch<OkResponse | string>("/desactive", { ids });
    handleAxiosSuccessResponse(getSuccessMessage(response.data));
    return typeof response.data === "string" ? { message: response.data } : response.data;
  } catch (error) {
    handleAxiosErrorResponse(error as ErrorResponse);
    throw new Error("No se pudo actualizar el estado del item");
  }
}

/**
 * Updates a product and uploads its associated media.
 *
 * @param id Identifier of the product to update.
 * @param product Updated product data.
 * @param media Main image and gallery files associated with the product.
 * @returns The API response confirming the product update.
 * @throws An error when the request fails.
 */
export async function updateProductRequest(
  id: number,
  product: UpdateProductDto,
  media: ProductMedia,
  companyId: number,
): Promise<OkResponse> {
  try {
    const formData = new FormData();
    media.gallery
      .filter((file) => file.tempUrl !== media.image?.tempUrl)
      .forEach((file) => formData.append("gallery", file.data));
    if (media.image) formData.append("image", media.image.data);
    // Agrega los datos del producto como una cadena JSON
    formData.append("product", JSON.stringify(product));

    const response = await productRequest.patch<OkResponse | string>(`/${id}`, formData, {
      params: { tenant_id: companyId },
    });

    handleAxiosSuccessResponse(getSuccessMessage(response.data));
    return typeof response.data === "string" ? { message: response.data } : response.data;
  } catch (error) {
    handleAxiosErrorResponse(error as ErrorResponse);
    throw new Error("No se pudo actualizar el item");
  }
}