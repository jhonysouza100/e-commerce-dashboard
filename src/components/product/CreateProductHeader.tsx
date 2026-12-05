"use client";

import { RiArrowLeftLine, RiCheckLine, RiCloseLine } from "@remixicon/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useProductsContext } from "./context/useProductsContext";
import { CreateProductDto } from "./dtos/create-product.dto";
import { createProductRequest } from "./hooks/useProductsRequests";
import { EMPTY_INITIAL_PRODUCT } from "./interface/product.interface";
import Button from "../ui/Button";
import AlertDialog from "../ui/AlertDialog";
import { normalizeProductForm } from "./utils/normalizeProductForm";
import { useRouter } from "next/navigation";
import handleGoBackRoute from "@/utils/handleGoBaackRoute";
import { useCompaniesContext } from "../company/context/useCompaniesContext";

function CreateProductHeader() {
  const { product: data, setProduct, gallery, image, clearMedia } = useProductsContext();
  const { activeCompany } = useCompaniesContext();

  const router = useRouter();

  const queryClient = useQueryClient();

  const createProductMutation = useMutation({
    mutationFn: ({ product, gallery, image, companyId }: { product: CreateProductDto, gallery: { data: File, tempUrl: string }[], image?: { data: File, tempUrl: string }, companyId: number }) => {
      return createProductRequest(product, { gallery, image }, companyId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] }); // Invalidar la consulta de productos
      clearMedia();
      handleGoBackRoute(router);
    },
    onError: (error) => {
      console.log(error.message);
    },
  });

  // Comparamos si hay cambios en el producto (retorna true o false)
  const hasChanges = useMemo(() => {
    return JSON.stringify(data) !== JSON.stringify(EMPTY_INITIAL_PRODUCT);
  }, [data]);

  function saveProduct() {
    if (data && activeCompany) {
      createProductMutation.mutate({
        product: normalizeProductForm({
          ...data,
        }),
        gallery,
        image,
        companyId: activeCompany.id,
      });
    }
  }

  function cancelChanges() {
    setProduct(EMPTY_INITIAL_PRODUCT)
    clearMedia();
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
          title="Confirmar la creación del nuevo ítem?"
          message="El ítem se guardará con los datos ingresados."
          confirmButtonProps={{
            children: createProductMutation.isPending ? "Creando..." : "Crear",
            disabled: createProductMutation.isPending,
            variant: "primary"
          }}
          cancelButtonProps={{ children: "Volver" }}
        >
          <Button
            onClick={saveProduct}
            disabled={!hasChanges || !activeCompany || createProductMutation.isPending}
            icon={<RiCheckLine size={18} />}
            size="small"
            title="Guardar item"
          />
        </AlertDialog>
        <AlertDialog
          title="Descartar nuevo ítem?"
          message="Si descartas el ítem, perderás todos los datos ingresados."
          confirmButtonProps={{ children: "Descartar" }}
          cancelButtonProps={{ children: "Volver" }}
        >
          <Button
            onClick={cancelChanges}
            disabled={!hasChanges}
            icon={<RiCloseLine size={18} />}
            size="small"
            variant="danger"
            title="Descartar cambios"
          />
        </AlertDialog>
      </div>
    </div>
  );
}

export default CreateProductHeader;