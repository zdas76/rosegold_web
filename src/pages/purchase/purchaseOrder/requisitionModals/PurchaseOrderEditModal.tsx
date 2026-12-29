/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useState } from "react";
import { Button, DatePicker, Input, InputNumber, Modal, Select, Spin, Table, Tag, message } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import {
    useGetPurchaseOrderByIdQuery,
    useUpdatePurchaseOrderMutation,
} from "../../../../redux/features/journal/journal.api";
import { useGetPartiesQuery } from "../../../../redux/features/auth/authApi";
import { useGetInventoryItem } from "../../../../hook/useGetInventoryItem";
import useLocalUser from "../../../../hook/useLocalUser";
import { getResponse } from "../../../../utils/getResponse";
import type { TParty } from "../../../../types/types";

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
    const {
        data: orderRes,
        isLoading: isOrderLoading,
        isFetching: isOrderFetching,
    } = useGetPurchaseOrderByIdQuery(orderId!, {
        skip: !open || !orderId,
        refetchOnMountOrArgChange: true,
    });
    const [updatePurchaseOrder, { isLoading: isUpdating }] = useUpdatePurchaseOrderMutation();
    const { data: partyRes, isLoading: isPartiesLoading } = useGetPartiesQuery({}, { skip: !open });
    const {
        rawMaterialOptions,
        packingMaterialOptions,
        productOptions,
        isLoading: isItemsLoading,
    } = useGetInventoryItem();

    const { user, userId } = useLocalUser();
    const [partyId, setPartyId] = useState<number | null>(null);
    const [date, setDate] = useState<Dayjs | null>(null);
    const [note, setNote] = useState<string>("");
    const [noteId, setNoteId] = useState<number | null>(null);
    const [items, setItems] = useState<TEditablePOItem[]>([]);

    const order = orderRes?.data && Number(orderRes.data.id) === Number(orderId)
        ? orderRes.data
        : undefined;
    const requisitionType: string = (order?.requisitionType || "RAW").toUpperCase();
    const existingNotes: any[] = useMemo(
        () => (Array.isArray(order?.notes) ? order.notes : []),
        [order?.notes]
    );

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
        if (!open) {
            setPartyId(null);
            setDate(null);
            setNote("");
            setNoteId(null);
            setItems([]);
            return;
        }
        if (!order) return;
        setPartyId(order.partyId ?? order.party?.id ?? null);
        setDate(order.date ? dayjs(order.date) : dayjs());
        const defaultNoteObj =
            existingNotes.find((n: any) => n?.userId === (userId || user?.id) && n?.note) ??
            existingNotes.find((n: any) => n?.note) ??
            existingNotes.find((n: any) => n?.userId === (userId || user?.id)) ??
            existingNotes[0];
        setNote(defaultNoteObj?.note ?? "");
        setNoteId(defaultNoteObj?.id != null ? Number(defaultNoteObj.id) : null);

        const existingItems = Array.isArray(order.purchaseOrder) ? [...order.purchaseOrder].reverse() : [];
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
    }, [open, order, existingNotes, userId, user?.id]);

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
            { key: `new-${Date.now()}-${prev.length}`, itemId: null, quantity: 1 },
            ...prev,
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

        const resolvedUserId = userId || user?.id;
        if (!resolvedUserId) {
            message.error("Could not identify the signed-in user.");
            return;
        }

        const trimmedNote = note.trim();
        const payload = {
            ...(trimmedNote
                ? {
                    note: {
                        note: trimmedNote,
                        ...(noteId != null ? { noteId } : {}),
                    },
                }
                : {}),
            partyId,
            userId: resolvedUserId,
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

    const isLoading = isOrderLoading || isOrderFetching || isPartiesLoading || isItemsLoading;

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
            centered
            styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
            destroyOnClose>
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

                    <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                            Note
                        </label>
                        <Input.TextArea
                            rows={2}
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Write Comment..."
                        />
                        {existingNotes.length > 0 && (
                            <div className="mt-2 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 block">
                                    Existing Notes ({existingNotes.length})
                                </span>
                                {existingNotes.map((n: any, idx: number) => (
                                    <div
                                        key={n?.id ?? idx}
                                        className="rounded-md bg-white border border-slate-200/80 px-2.5 py-1.5 text-xs"
                                    >
                                        <div className="flex items-center justify-between gap-2 mb-0.5">
                                            <div className="flex items-center gap-1.5">
                                                <span className="font-semibold text-slate-700">
                                                    {n?.user?.name || "Unknown"}
                                                </span>
                                                {(n?.user?.designation?.name || n?.user?.role) && (
                                                    <Tag color="green" className="m-0 text-[10px] leading-tight px-1.5">
                                                        {n?.user?.designation?.name || n?.user?.role}
                                                    </Tag>
                                                )}
                                            </div>
                                            {n?.status && (
                                                <Tag
                                                    color={
                                                        n.status === "APPROVED"
                                                            ? "green"
                                                            : n.status === "REJECTED"
                                                                ? "red"
                                                                : "orange"
                                                    }
                                                    className="m-0 text-[10px] leading-tight px-1.5"
                                                >
                                                    {n.status}
                                                </Tag>
                                            )}
                                        </div>
                                        <p className="m-0 text-slate-600 whitespace-pre-wrap break-words">
                                            {n?.note || "—"}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Modal>
    );
};

export default PurchaseOrderEditModal;
