import { useMemo } from "react";
import { useGetPackingMaterialsQuery } from "../redux/features/packingMaterials/packingMaterials.api";
import { useGetProductsQuery } from "../redux/features/product/product.api";
import { useGetRowMaterialsQuery } from "../redux/features/rowMaterials/rowMaterials.api";

type TItemSource = {
    id: number;
    name?: string;
    packingMaterialName?: string;
    unit?: { name?: string };
};
type TRawMaterialOption = {
    key: number;
    label: string;
    value: number;
    unitName: string;
}[];
type TPackingMateriral = {
    key: number;
    label: string;
    value: number;
    unitName: string;
}[];
type TProduct = {
    key: number;
    label: string;
    value: number;
    unitName: string;
}[];
export const useGetInventoryItem = () => {
    const { data: rawMaterialsData, isLoading: isRawMaterialsLoading } = useGetRowMaterialsQuery({});
    const { data: packingMaterialsData, isLoading: isPackingMaterialsLoading } = useGetPackingMaterialsQuery({});
    const { data: productsData, isLoading: isProductsLoading } = useGetProductsQuery({});

    const rawMaterialOptions = useMemo<TRawMaterialOption>(() => (
        rawMaterialsData?.data?.map((item: TItemSource) => ({
            key: item.id,
            label: item.name || "",
            value: item.id,
            unitName: item.unit?.name || "",
        })) || []
    ), [rawMaterialsData]);

    const packingMaterialOptions = useMemo<TPackingMateriral>(() => (
        packingMaterialsData?.data?.map((item: TItemSource) => ({
            key: item.id,
            label: item.name || item.packingMaterialName || "",
            value: item.id,
            unitName: item.unit?.name || "",
        })) || []
    ), [packingMaterialsData]);

    const productOptions = useMemo<TProduct>(() => (
        productsData?.data?.map((item: TItemSource) => ({
            key: item.id,
            label: item.name || "",
            value: item.id,
            unitName: item.unit?.name || "",
        })) || []
    ), [productsData]);

    return {
        rawMaterialOptions,
        packingMaterialOptions,
        productOptions,
        isRawMaterialsLoading,
        isPackingMaterialsLoading,
        isProductsLoading,
        isLoading: isRawMaterialsLoading || isPackingMaterialsLoading || isProductsLoading,
    };
};
