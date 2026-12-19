/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo } from "react";
import { Form, Button, Select, Divider } from "antd";
import { useUpdateProductionIngredientMutation } from "../../../redux/features/productionIngredient/productionIngredient.api";
import { useGetProductionExpItemsQuery } from "../../../redux/features/productionExpItem/productionExpItem.api";
import { getResponse } from "../../../utils/getResponse";
import { useGetInventoryItem } from "../../../hook/useGetInventoryItem";

const EditProductionIngredientForm = ({
    item,
    setIsModalOpen,
}: {
    item: any;
    setIsModalOpen: (open: boolean) => void;
}) => {
    const [form] = Form.useForm();
    const [updateIngredient, { isLoading }] = useUpdateProductionIngredientMutation();
    const {
        rawMaterialOptions: rawMaterialItems,
        packingMaterialOptions: packingMaterialItems,
        productOptions,
        isRawMaterialsLoading: isRawLoading,
        isPackingMaterialsLoading: isPackingLoading,
        isProductsLoading,
    } = useGetInventoryItem();
    const { data: expItemsData, isLoading: isExpLoading } = useGetProductionExpItemsQuery({});

    const rawMaterialOptions = rawMaterialItems.map((item) => ({
        ...item,
        label: `${item.label} (${item.unitName || "Unit"})`,
    }));

    const packingMaterialOptions = packingMaterialItems.map((item) => ({
        ...item,
        label: `${item.label} (${item.unitName || "Unit"})`,
    }));

    const expItemOptions = useMemo(() => {
        return (expItemsData?.data || []).map((exp: any) => ({
            label: `${exp.expItemName}${exp.unitRate ? ` (Rate: ${exp.unitRate} ৳)` : ""}`,
            value: exp.id,
        }));
    }, [expItemsData]);

    useEffect(() => {
        if (item) {
            const rawList = item.ingredientRawMaterials || item.rawMaterials || [];
            const rawMaterials = rawList
                .map((rm: any) => rm.rawId ?? rm.rawMaterials?.id ?? rm.id)
                .filter(Boolean);

            const packList = item.ingredientPackingMaterial || item.packingMaterials || item.ingredientPackingMaterials || [];
            const packingMaterials = packList
                .map((pm: any) => pm.packingMaterialId ?? pm.packingMaterial?.id ?? pm.id)
                .filter(Boolean);

            const expList = item.ingredientExpneseItems || item.expenseItems || [];
            const ingredientExpneseItems = expList
                .map((exp: any) => exp.productionExpenssItemId ?? exp.productionExpenseItem?.id ?? exp.id)
                .filter(Boolean);

            form.setFieldsValue({
                productId: item.productId || item.product?.id,
                rawMaterials,
                packingMaterials,
                ingredientExpneseItems,
            });
        }
    }, [item, form]);

    const onFinish = async (values: any) => {
        const payload = {
            id: item.id,
            productId: Number(values.productId),
            rawMaterials: (values.rawMaterials || []).map(Number),
            packingMaterials: (values.packingMaterials || []).map(Number),
            ingredientExpneseItems: (values.ingredientExpneseItems || []).map(Number),
        };

        const res = await updateIngredient(payload);
        const response = getResponse(res);
        if (response?.success) {
            setIsModalOpen(false);
            form.resetFields();
        }
    };

    return (
        <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            className="p-1 max-h-[80vh] overflow-y-auto"
        >
            <Form.Item
                label="Select Product"
                name="productId"
                rules={[{ required: true, message: "Please select a product" }]}
            >
                <Select
                    showSearch
                    placeholder="Choose product"
                    options={productOptions}
                    loading={isProductsLoading}
                    filterOption={(input, option) =>
                        String(option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                    }
                />
            </Form.Item>

            <Divider className="my-3 font-semibold text-sm">Raw Materials</Divider>

            <Form.Item
                label="Select Raw Materials (Multi-Select)"
                name="rawMaterials"
                rules={[{ required: true, message: "Please select at least one raw material" }]}
            >
                <Select
                    mode="multiple"
                    allowClear
                    placeholder="Search & choose raw materials..."
                    options={rawMaterialOptions}
                    loading={isRawLoading}
                    filterOption={(input, option) =>
                        String(option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                    }
                    style={{ width: "100%" }}
                />
            </Form.Item>

            <Divider className="my-3 font-semibold text-sm">Packing Materials (Optional)</Divider>

            <Form.Item
                label="Select Packing Materials (Multi-Select)"
                name="packingMaterials"
            >
                <Select
                    mode="multiple"
                    allowClear
                    placeholder="Search & choose packing materials..."
                    options={packingMaterialOptions}
                    loading={isPackingLoading}
                    filterOption={(input, option) =>
                        String(option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                    }
                    style={{ width: "100%" }}
                />
            </Form.Item>

            <Divider className="my-3 font-semibold text-sm">Production Expense Items (Optional)</Divider>

            <Form.Item
                label="Select Production Expense Items (Multi-Select)"
                name="ingredientExpneseItems"
            >
                <Select
                    mode="multiple"
                    allowClear
                    placeholder="Search & choose production expense items..."
                    options={expItemOptions}
                    loading={isExpLoading}
                    filterOption={(input, option) =>
                        String(option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                    }
                    style={{ width: "100%" }}
                />
            </Form.Item>

            <div className="flex justify-end gap-2 mt-6">
                <Button onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button
                    type="primary"
                    htmlType="submit"
                    loading={isLoading}
                >
                    Update Product Ingredient
                </Button>
            </div>
        </Form>
    );
};

export default EditProductionIngredientForm;
