/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useState } from "react";
import { Button, DatePicker, InputNumber, Modal, Select, Spin, Table, message } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import {
    useGetPurchaseOrderByIdQuery,
    useUpdatePurchaseOrderMutation,
} from "../../../redux/features/journal/journal.api";
import { useGetPartiesQuery } from "../../../redux/features/auth/authApi";
import { useGetInventoryItem } from "../../../hook/useGetInventoryItem";
import { getResponse } from "../../../utils/getResponse";
import type { TParty } from "../../../types/types";

type TEditablePOItem = {
    key: string;
    itemId: number | null;
    quantity: number;
};

interface Props {
    open: boolean;
    orderId: number | null;
    onClose: () => void;
    onSuccess?: () => void;
}

const PurchaseOrderEditModal: React.FC<Props> = ({ open, orderId, onClose, onSuccess }) => {
    const { data: orderRes, isLoading: isOrderLoading } = useGetPurchaseOrderByIdQuery(
        orderId!,
        { skip: !open || !orderId }
    );
    const [updatePurchaseOrder, { isLoading: isUpdating }] = useUpdatePurchaseOrderMutation();
    const { data: partyRes, isLoading: isPartiesLoading } = useGetPartiesQuery({}, { skip: !open });
    const {
        rawMaterialOptions,
        packingMaterialOptions,
        productOptions,
        isLoading: isItemsLoading,
    } = useGetInventoryItem();

    const [partyId, setPartyId] = useState<number | null>(null);
    const [date, setDate] = useState<Dayjs | null>(null);
    const [items, setItems] = useState<TEditablePOItem[]>([]);

    const order = orderRes?.data;
    const requisitionType: string = (order?.requisitionType || "RAW").toUpperCase();

    const supplierOptions = useMemo(() => {
        return (partyRes?.data || [])
            .filter((item: TParty) => item?.partyType === "SUPPLIER")
            .map((item: TParty) => ({
                key: item.id,
                label: item.name,
                value: item.id,
            }));
    }, [partyRes]);

    const itemOptions = useMemo(() => {
        if (requisitionType === "PACKING") return packingMaterialOptions;
        if (requisitionType === "PRODUCT") return productOptions;
        return rawMaterialOptions;
    }, [requisitionType, rawMaterialOptions, packingMaterialOptions, productOptions]);

    useEffect(() => {
        if (!open || !order) return;
        setPartyId(order.partyId ?? order.party?.id ?? null);
        setDate(order.date ? dayjs(order.date) : dayjs());

        const existingItems = Array.isArray(order.purchaseOrder) ? order.purchaseOrder : [];
        setItems(
            existingItems.map((it: any, idx: number) => {
                const itemId =
                    it?.rawId ??
                    it?.raWMaterial?.id ??
                    it?.packingMaterialId ??
                    it?.packingMaterial?.id ??
                    it?.productId ??
                    it?.product?.id ??
                    null;
                return {
                    key: String(it?.id ?? `existing-${idx}`),
                    itemId: itemId != null ? Number(itemId) : null,
                    quantity: Number(it?.quantity || 0),
                };
            })
        );
    }, [open, order]);

    const handleItemChange = <K extends keyof TEditablePOItem>(
        key: string,
        field: K,
        value: TEditablePOItem[K]
    ) => {
        setItems((prev) =>
            prev.map((item) => (item.key === key ? { ...item, [field]: value } : item))
        );
    };

    const handleAddItem = () => {
        setItems((prev) => [
            ...prev,
            { key: `new-${Date.now()}-${prev.length}`, itemId: null, quantity: 1 },
        ]);
    };

    const handleRemoveItem = (key: string) => {
        setItems((prev) => prev.filter((item) => item.key !== key));
    };

    const handleSave = async () => {
        if (!orderId) return;
        if (!partyId) {
            message.error("Please select a supplier.");
            return;
        }
        if (!date) {
            message.error("Please select a date.");
            return;
        }
        if (items.length === 0) {
            message.error("Please keep at least one item.");
            return;
        }
        if (items.some((item) => !item.itemId || Number(item.quantity) <= 0)) {
            message.error("Please select a valid item and quantity greater than 0.");
            return;
        }

        const requisitionInventoryItems = items.map((item) => ({
            quantity: Number(item.quantity),
            ...(requisitionType === "PACKING"
                ? { packingMaterialId: item.itemId }
                : requisitionType === "PRODUCT"
                    ? { productId: item.itemId }
                    : { rawId: item.itemId }),
        }));

        const payload = {
            partyId,
            date: date.format("YYYY-MM-DD"),
            requisitionType,
            requisitionInventoryItems,
        };

        const res = await updatePurchaseOrder({ id: orderId, data: payload });
        const result = getResponse(res);
        if (result?.success) {
            onSuccess?.();
            onClose();
        }
    };

    const isLoading = isOrderLoading || isPartiesLoading || isItemsLoading;

    return (
        <Modal
            title={`Edit Purchase Requisition${order?.orderNo ? `: ${order.orderNo}` : ""}`}
            open={open}
            onCancel={onClose}
            onOk={handleSave}
            okText="Save Changes"
            confirmLoading={isUpdating}
            okButtonProps={{ disabled: isLoading || !order }}
            width={760}
            destroyOnClose
        >
            {isLoading && !order ? (
                <div className="py-12 flex justify-center">
                    <Spin size="large" />
                </div>
            ) : (
                <div className="space-y-4 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs font-semibold text-slate-600 block mb-1">
                                Supplier
                            </label>
                            <Select
                                showSearch
                                optionFilterProp="label"
                                placeholder="Select Supplier"
                                loading={isPartiesLoading}
                                value={partyId ?? undefined}
                                onChange={(val) => setPartyId(val)}
                                options={supplierOptions}
                                className="w-full"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-600 block mb-1">
                                Date
                            </label>
                            <DatePicker
                                value={date}
                                onChange={(val) => setDate(val)}
                                className="w-full"
                            />
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-700">
                                Order Items ({requisitionType})
                            </span>
                            <Button
                                size="small"
                                type="dashed"
                                icon={<PlusOutlined />}
                                onClick={handleAddItem}
                            >
                                Add Item
                            </Button>
                        </div>

                        <Table<TEditablePOItem>
                            dataSource={items}
                            rowKey="key"
                            pagination={false}
                            size="small"
                            columns={[
                                {
                                    title: "SI",
                                    key: "si",
                                    width: 50,
                                    align: "center",
                                    render: (_, __, index) => index + 1,
                                },
                                {
                                    title: "Item Name",
                                    key: "itemId",
                                    render: (_, item) => (
                                        <Select
                                            showSearch
                                            optionFilterProp="label"
                                            placeholder="Select item"
                                            loading={isItemsLoading}
                                            value={item.itemId ?? undefined}
                                            onChange={(val) =>
                                                handleItemChange(item.key, "itemId", val)
                                            }
                                            options={itemOptions}
                                            className="w-full min-w-[200px]"
                                            size="small"
                                        />
                                    ),
                                },
                                {
                                    title: "Quantity",
                                    key: "quantity",
                                    width: 140,
                                    align: "right",
                                    render: (_, item) => (
                                        <InputNumber
                                            min={1}
                                            value={item.quantity}
                                            onChange={(val) =>
                                                handleItemChange(
                                                    item.key,
                                                    "quantity",
                                                    Number(val) || 0
                                                )
                                            }
                                            className="w-full font-mono"
                                            size="small"
                                        />
                                    ),
                                },
                                {
                                    title: "",
                                    key: "action",
                                    width: 50,
                                    align: "center",
                                    render: (_, item) => (
                                        <Button
                                            type="text"
                                            danger
                                            size="small"
                                            icon={<DeleteOutlined />}
                                            onClick={() => handleRemoveItem(item.key)}
                                            disabled={items.length <= 1}
                                        />
                                    ),
                                },
                            ]}
                        />
                    </div>
                </div>
            )}
        </Modal>
    );
};

export default PurchaseOrderEditModal;
