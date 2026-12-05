"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RiArrowLeftLine, RiCheckLine, RiCloseLine } from "@remixicon/react";
import { useEffect, useMemo } from "react";
import Button from "@/ui/Button";
import { useProductsContext } from "./context/useProductsContext";
import { Product } from "./interface/product.interface";
import { getProductRequest, updateProductRequest } from "./hooks/useProductsRequests";
import { UpdateProductDto } from "./dtos/update-product.dto";
import AlertDialog from "../ui/AlertDialog";
import { normalizeProductUpdate } from "./utils/normalizeProductForm";
import { useRouter } from "next/navigation";
import handleGoBackRoute from "@/utils/handleGoBaackRoute";
import { useCompaniesContext } from "../company/context/useCompaniesContext";

function SaveProductButton({ id }: { id: number }) {
  const { product, setProduct, gallery, image, clearMedia } = useProductsContext();
  const { activeCompany } = useCompaniesContext();

  const router = useRouter();

  const queryClient = useQueryClient();

  // Consulta de producto via useQuery, para ternerlo memorizado en un estado inicial
  const { data, isLoading } = useQuery<Product>({
    queryKey: ['product', id, activeCompany?.id],
    queryFn: () => getProductRequest(id, activeCompany!.id),
    enabled: Boolean(activeCompany),
  });

  // Calculamos el producto inicial (sin campos que no se actualicen)
  const initialProduct = useMemo(() => {
    if (data) {
      // Excluir campos de solo lectura devueltos por la API.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id, createdAt, updatedAt, ...filteredData } = data;
      return filteredData;
    }
    return null;
  }, [data]);

  // Si tenemos un estado inicial y NO hay un producto definido, inicializamos el store
  useEffect(() => {
    if (initialProduct && !product) {
      setProduct(initialProduct);
    }
  }, [initialProduct, product, setProduct]);

  // Comparamos si hay cambios en el producto (retorna true o false)
  const hasChanges = useMemo(() => {
    if (product && initialProduct) {
      return JSON.stringify(product) !== JSON.stringify(initialProduct);
    }
    return false;
  }, [product, initialProduct]);

  const updateProductMutation = useMutation({
    mutationFn: ({ id, product, gallery, image, companyId }: { id: number; product: UpdateProductDto, gallery: { data: File, tempUrl: string }[], image?: { data: File, tempUrl: string }, companyId: number }) =>
      updateProductRequest(id, product, { gallery, image }, companyId),
    onMutate: (data) => {
      console.log("UPDATE_PRODUCT-MUTATION:", data?.product.topic)
      // Se ejecuta inmediatamente antes de que comience la mutación, es decir, antes de llamar a la API.
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] }); // Invalidar la consulta de productos
      queryClient.invalidateQueries({ queryKey: ["products", id] }); // Invalidar la consulta del producto específico
      clearMedia();
      handleGoBackRoute(router);
    },
    onError: (error) => {
      console.log(error.message);
    },
    onSettled: () => {
      // Siempre al finalizar la mutación, tanto si termina correctamente como si falla.
      return;
    }
  });

  function saveProduct() {
    if (product && hasChanges && activeCompany) {
      updateProductMutation.mutate({
        id,
        product: normalizeProductUpdate(product),
        gallery,
        image,
        companyId: activeCompany.id,
      });
    }
  }

  function cancelChanges() {
    if (initialProduct) {
      setProduct(initialProduct);
      clearMedia();
    }
  }

  return (
    <div className="w-full flex justify-between gap-4">
      <Button
        onClick={() => {
          clearMedia();
          handleGoBackRoute(router);
        }}
        icon={<RiArrowLeftLine size={18} />}
        size="small"
        variant="transparent"
      />
      <div className="flex gap-3">
        <AlertDialog isAwait={true}
          title="Estás seguro de guardar los cambios?"
          message="Esta acción es permanente y no se podrá deshacer."
          confirmButtonProps={{
            children: updateProductMutation.isPending ? "Guardando..." : "Guardar",
            disabled: updateProductMutation.isPending,
            variant: "primary"
          }}
          cancelButtonProps={{ children: "Volver" }}
        >
          <Button
            onClick={saveProduct}
            disabled={!product || !hasChanges || isLoading || !activeCompany || updateProductMutation.isPending}
            icon={<RiCheckLine size={18} />}
            size="small"
            title="Guardar cambios"
          />
        </AlertDialog>
        <AlertDialog
          title="Descartar cambios sin guardar?"
          message="Si descartas los cambios, perderás todas las modificaciones realizadas."
          confirmButtonProps={{ children: "Descartar" }}
          cancelButtonProps={{ children: "Volver" }}
        >
          <Button
            onClick={cancelChanges}
            disabled={isLoading || !hasChanges}
            icon={<RiCloseLine size={18} />}
            size="small"
            title="Descartar cambios"
            variant="danger"
          />
        </AlertDialog>
      </div>
    </div>
  );
}

export default SaveProductButton;