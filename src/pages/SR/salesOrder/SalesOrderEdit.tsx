import React, { useEffect, useMemo, useState } from "react";
import { Button, DatePicker, InputNumber, Modal, Select, Table, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { useUpdateSalesOrderMutation } from "../../../redux/features/journal/journal.api";
import { useGetPartiesQuery } from "../../../redux/features/auth/authApi";
import { useGetProductsQuery } from "../../../redux/features/product/product.api";
import type { TParty, TProduct } from "../../../types/types";
import type { TSalesOrderRecord } from "./salesOrder.type";

type TEditableOrderItem = {
    key: string;
    productId: number | null;
    requestQty: number;
    unitPrice: number;
};

type SalesOrderEditProps = {
    open: boolean;
    order: TSalesOrderRecord;
    onClose: () => void;
    onSuccess?: () => void;
};

const getApiErrorMessage = (error: unknown) => {
    if (typeof error === "object" && error !== null && "data" in error) {
        const data = error.data;
        if (typeof data === "object" && data !== null && "message" in data && typeof data.message === "string") {
            return data.message;
        }
    }
    return "Failed to update sales order. Please try again.";
};

const SalesOrderEdit: React.FC<SalesOrderEditProps> = ({ open, order, onClose, onSuccess }) => {
    const [updateSalesOrder, { isLoading: isUpdating }] = useUpdateSalesOrderMutation();
    const { data: partyResponse, isLoading: isPartiesLoading } = useGetPartiesQuery(
        { partyType: "DEALER" },
        { skip: !open }
    );
    const { data: productsResponse, isLoading: isProductsLoading } = useGetProductsQuery(
        {},
        { skip: !open }
    );

    const [partyId, setPartyId] = useState<number | null>(null);
    const [orderDate, setOrderDate] = useState<Dayjs | null>(null);
    const [items, setItems] = useState<TEditableOrderItem[]>([]);

    const dealers: TParty[] = partyResponse?.data ?? [];
    const products: TProduct[] = productsResponse?.data ?? [];

    useEffect(() => {
        if (!open || !order) return;
        setPartyId(order.partyId ?? order.party?.id ?? null);
        setOrderDate(order.date ? dayjs(order.date) : dayjs());
        setItems(
            (order.salesOrders ?? []).map((item) => ({
                key: String(item.id),
                productId: item.productId,
                requestQty: Number(item.requestQty || 0),
                unitPrice: Number(item.unitPrice || 0),
            }))
        );
    }, [open, order]);

    const totalQty = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.requestQty || 0), 0),
        [items]
    );

    const totalAmount = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.requestQty || 0) * Number(item.unitPrice || 0), 0),
        [items]
    );

    const handleItemChange = <K extends keyof TEditableOrderItem>(
        key: string,
        field: K,
        value: TEditableOrderItem[K]
    ) => {
        setItems((prev) => prev.map((item) => (item.key === key ? { ...item, [field]: value } : item)));
    };

    const handleAddItem = () => {
        setItems((prev) => [
            ...prev,
            { key: `new-${Date.now()}-${prev.length}`, productId: null, requestQty: 1, unitPrice: 0 },
        ]);
    };

    const handleRemoveItem = (key: string) => {
        setItems((prev) => prev.filter((item) => item.key !== key));
    };

    const handleSave = async () => {
        if (!partyId) return message.error("Please select a party.");
        if (!orderDate) return message.error("Please select an order date.");
        if (items.length === 0) return message.error("Please keep at least one product item.");
        if (items.some((item) => !item.productId || Number(item.requestQty) <= 0)) {
            return message.error("Please select a valid product and quantity greater than 0.");
        }

        const transactionInfoId = order.id ?? order.salesOrders?.[0]?.transactionInfoId;

        try {
            const response = await updateSalesOrder({
                id: transactionInfoId,
                data: {
                    partyId,
                    orderDate: orderDate.format("YYYY-MM-DD"),
                    products: items.map((item) => ({
                        productId: item.productId as number,
                        requestQty: Number(item.requestQty),
                        unitPrice: Number(item.unitPrice),
                    })),
                },
            }).unwrap();

            if (response.success === false) {
                message.error(response.message || "Could not update sales order.");
                return;
            }

            message.success(response.message || "Sales order updated successfully.");
            onSuccess?.();
            onClose();
        } catch (error: unknown) {
            message.error(getApiErrorMessage(error));
        }
    };

    const columns: ColumnsType<TEditableOrderItem> = [
        {
            title: "SI",
            key: "si",
            width: 50,
            align: "center",
            render: (_, __, index) => index + 1,
        },
        {
            title: "Product",
            key: "productId",
            render: (_, item) => (
                <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Select product"
                    loading={isProductsLoading}
                    value={item.productId ?? undefined}
                    onChange={(val) => handleItemChange(item.key, "productId", val)}
                    options={products.map((p) => ({ value: p.id, label: p.name }))}
                    className="w-full min-w-[180px]"
                    size="small"
                />
            ),
        },
        {
            title: "Qty",
            key: "requestQty",
            width: 110,
            align: "right",
            render: (_, item) => (
                <InputNumber
                    min={1}
                    value={item.requestQty}
                    onChange={(val) => handleItemChange(item.key, "requestQty", Number(val) || 0)}
                    className="w-full font-mono"
                    size="small"
                />
            ),
        },
        {
            title: "Unit Price",
            key: "unitPrice",
            width: 120,
            align: "right",
            render: (_, item) => (
                <InputNumber
                    min={0}
                    value={item.unitPrice}
                    onChange={(val) => handleItemChange(item.key, "unitPrice", Number(val) || 0)}
                    className="w-full font-mono"
                    size="small"
                />
            ),
        },
        {
            title: "Amount",
            key: "amount",
            width: 120,
            align: "right",
            render: (_, item) => (
                <span className="font-mono font-semibold text-[#C58D2F]">
                    ৳ {(Number(item.requestQty || 0) * Number(item.unitPrice || 0)).toFixed(2)}
                </span>
            ),
        },
        {
            title: "",
            key: "action",
            width: 45,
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
    ];

    return (
        <Modal
            title={`Edit Sales Order: ${order.voucherNo || `#${order.id}`}`}
            open={open}
            onCancel={onClose}
            onOk={handleSave}
            okText="Save Changes"
            confirmLoading={isUpdating}
            width={780}
            destroyOnClose
        >
            <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">Party</label>
                        <Select
                            showSearch
                            optionFilterProp="label"
                            placeholder="Select party"
                            loading={isPartiesLoading}
                            value={partyId ?? undefined}
                            onChange={(val) => setPartyId(val)}
                            options={dealers.map((d) => ({ value: d.id, label: d.name }))}
                            className="w-full"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">Order Date</label>
                        <DatePicker
                            value={orderDate}
                            onChange={(date) => setOrderDate(date)}
                            className="w-full"
                        />
                    </div>
                </div>

                <div>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-700">Order Products</span>
                        <Button size="small" type="dashed" icon={<PlusOutlined />} onClick={handleAddItem}>
                            Add Product
                        </Button>
                    </div>
                    <Table<TEditableOrderItem>
                        dataSource={items}
                        columns={columns}
                        rowKey="key"
                        pagination={false}
                        size="small"
                        scroll={{ x: 600 }}
                        summary={() => (
                            <Table.Summary.Row className="bg-slate-50 font-semibold text-xs">
                                <Table.Summary.Cell index={0} colSpan={2}>Total</Table.Summary.Cell>
                                <Table.Summary.Cell index={1} className="text-right font-mono">
                                    {totalQty.toLocaleString()}
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={2} className="text-right">—</Table.Summary.Cell>
                                <Table.Summary.Cell index={3} className="text-right font-mono text-[#C58D2F]">
                                    ৳ {totalAmount.toFixed(2)}
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={4} />
                            </Table.Summary.Row>
                        )}
                    />
                </div>
            </div>
        </Modal>
    );
};

export default SalesOrderEdit;
