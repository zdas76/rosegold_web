import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
    Alert,
    Badge,
    Button,
    DatePicker,
    InputNumber,
    Select,
    Spin,
    Table,
    Tag,
    message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
    AppstoreOutlined,
    ArrowLeftOutlined,
    CalendarOutlined,
    CloseOutlined,
    DeleteOutlined,
    FileTextOutlined,
    PlusOutlined,
    SaveOutlined,
    UserOutlined,
} from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import {
    useGetSalesOrderByIdQuery,
    useUpdateSalesOrderMutation,
} from "../../../redux/features/journal/journal.api";
import { useGetPartiesQuery } from "../../../redux/features/auth/authApi";
import { useGetProductsQuery } from "../../../redux/features/product/product.api";
import type { TParty, TProduct } from "../../../types/types";

type TEditableOrderItem = {
    key: string;
    id?: number;
    productId: number | null;
    productName?: string;
    orderDate?: string;
    requestQty: number;
    unitPrice: number;
};

const getStatusColor = (status?: string) => {
    switch (status?.toUpperCase()) {
        case "CONFIRMED":
        case "APPROVED":
        case "ACTIVE":
            return "green";
        case "REJECTED":
        case "CANCELLED":
        case "CANCEL":
            return "red";
        default:
            return "orange";
    }
};

const getApiErrorMessage = (error: unknown) => {
    if (typeof error === "object" && error !== null && "data" in error) {
        const data = error.data;
        if (
            typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
        ) {
            return data.message;
        }
    }

    return "Failed to update sales order. Please try again.";
};

const SalesOrderEdit: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const { data, isLoading, isError } =
        useGetSalesOrderByIdQuery(id!, { skip: !id });
    const [updateSalesOrder, { isLoading: isUpdating }] =
        useUpdateSalesOrderMutation();
    const { data: partyResponse, isLoading: isPartiesLoading } =
        useGetPartiesQuery({ partyType: "DEALER" });
    const { data: productsResponse, isLoading: isProductsLoading } =
        useGetProductsQuery({});

    const [editPartyId, setEditPartyId] = useState<number | null>(null);
    const [editOrderDate, setEditOrderDate] = useState<Dayjs | null>(null);
    const [editItems, setEditItems] = useState<TEditableOrderItem[]>([]);

    const order = data?.data?.[0];
    const isPending = order?.status?.toUpperCase() === "PENDING";

    const dealers: TParty[] = partyResponse?.data ?? [];
    const products: TProduct[] = productsResponse?.data ?? [];

    useEffect(() => {
        if (!order) return;
        setEditPartyId(order.partyId ?? order.party?.id ?? null);
        setEditOrderDate(order.date ? dayjs(order.date) : dayjs());
        setEditItems(
            (order.salesOrders ?? []).map((item) => ({
                key: String(item.id),
                id: item.id,
                productId: item.productId,
                productName: item.product?.name,
                orderDate: item.orderDate,
                requestQty: Number(item.requestQty || 0),
                unitPrice: Number(item.unitPrice || 0),
            }))
        );
    }, [order]);

    const totalQty = useMemo(
        () => editItems.reduce((sum, item) => sum + Number(item.requestQty || 0), 0),
        [editItems]
    );

    const totalAmount = useMemo(
        () =>
            editItems.reduce(
                (sum, item) =>
                    sum + Number(item.requestQty || 0) * Number(item.unitPrice || 0),
                0
            ),
        [editItems]
    );

    const handleItemChange = <K extends keyof TEditableOrderItem>(
        key: string,
        field: K,
        value: TEditableOrderItem[K]
    ) => {
        setEditItems((prev) =>
            prev.map((item) => {
                if (item.key !== key) return item;
                if (field === "productId") {
                    const matched = products.find((p) => p.id === value);
                    return {
                        ...item,
                        productId: value as number | null,
                        productName: matched?.name,
                    };
                }
                return { ...item, [field]: value };
            })
        );
    };

    const handleAddItem = () => {
        setEditItems((prev) => [
            ...prev,
            {
                key: `new-${Date.now()}-${prev.length}`,
                productId: null,
                orderDate: editOrderDate?.toISOString() ?? order?.date,
                requestQty: 1,
                unitPrice: 0,
            },
        ]);
    };

    const handleRemoveItem = (key: string) => {
        setEditItems((prev) => prev.filter((item) => item.key !== key));
    };

    const handleSave = async () => {
        if (!order || !isPending) return;
        const transactionInfoId =
            order.id ?? order.salesOrders?.[0]?.transactionInfoId ?? id;

        if (!editPartyId) {
            message.error("Please select a party.");
            return;
        }
        if (!editOrderDate) {
            message.error("Please select an order date.");
            return;
        }
        if (editItems.length === 0) {
            message.error("Please keep at least one product item.");
            return;
        }
        const hasInvalidItem = editItems.some(
            (item) => !item.productId || Number(item.requestQty) <= 0
        );
        if (hasInvalidItem) {
            message.error("Please select a valid product and quantity greater than 0.");
            return;
        }

        try {
            const response = await updateSalesOrder({
                id: transactionInfoId,
                data: {
                    partyId: editPartyId,
                    orderDate: editOrderDate.format("YYYY-MM-DD"),
                    products: editItems.map((item) => ({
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
            navigate(`/dashboard/sales-order/${transactionInfoId}`);
        } catch (error: unknown) {
            message.error(getApiErrorMessage(error));
        }
    };

    const columns: ColumnsType<TEditableOrderItem> = [
        {
            title: "SI",
            key: "si",
            width: 55,
            align: "center",
            render: (_, __, index) => (
                <span className="font-mono text-slate-500 font-semibold text-xs">
                    {index + 1}
                </span>
            ),
        },
        {
            title: "Product Name",
            key: "productName",
            render: (_, item) => (
                <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Select product"
                    loading={isProductsLoading}
                    value={item.productId ?? undefined}
                    onChange={(val) =>
                        handleItemChange(item.key, "productId", val)
                    }
                    options={products.map((p) => ({
                        value: p.id,
                        label: p.name,
                    }))}
                    className="w-full min-w-[200px]"
                    size="small"
                />
            ),
        },
        {
            title: "Order Date",
            dataIndex: "orderDate",
            key: "orderDate",
            width: 130,
            render: (date?: string) => (
                <span className="text-slate-600 text-xs">
                    {date ? dayjs(date).format("DD-MMM-YYYY") : "—"}
                </span>
            ),
        },
        {
            title: "Request Qty",
            dataIndex: "requestQty",
            key: "requestQty",
            width: 130,
            align: "right",
            render: (_, item) => (
                <InputNumber
                    min={1}
                    value={item.requestQty}
                    onChange={(val) =>
                        handleItemChange(
                            item.key,
                            "requestQty",
                            Number(val) || 0
                        )
                    }
                    className="w-24 text-right font-mono"
                    size="small"
                />
            ),
        },
        {
            title: "Unit Price",
            dataIndex: "unitPrice",
            key: "unitPrice",
            width: 140,
            align: "right",
            render: (_, item) => (
                <InputNumber
                    min={0}
                    value={item.unitPrice}
                    onChange={(val) =>
                        handleItemChange(
                            item.key,
                            "unitPrice",
                            Number(val) || 0
                        )
                    }
                    className="w-28 text-right font-mono"
                    size="small"
                />
            ),
        },
        {
            title: "Amount",
            key: "amount",
            width: 140,
            align: "right",
            render: (_, item) => {
                const amount =
                    Number(item.requestQty || 0) * Number(item.unitPrice || 0);
                return (
                    <span className="font-mono font-bold text-[#C58D2F] text-xs">
                        ৳{" "}
                        {amount.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </span>
                );
            },
        },
        {
            title: "Action",
            key: "action",
            width: 70,
            align: "center",
            render: (_, item) => (
                <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => handleRemoveItem(item.key)}
                    disabled={editItems.length <= 1}
                />
            ),
        },
    ];

    if (isLoading && !order) {
        return (
            <div className="p-6 max-w-[1400px] mx-auto min-h-[400px] flex flex-col items-center justify-center gap-3">
                <Spin size="large" />
                <span className="text-xs text-slate-500 font-medium">
                    Loading sales order...
                </span>
            </div>
        );
    }

    if (isError || !order) {
        return (
            <div className="p-6 max-w-[1400px] mx-auto space-y-4 text-xs">
                <Button
                    icon={<ArrowLeftOutlined />}
                    onClick={() => navigate(-1)}
                    className="rounded-lg text-xs"
                >
                    Back
                </Button>
                <Alert
                    type={isError ? "error" : "warning"}
                    showIcon
                    message={
                        isError
                            ? "Could not load sales order."
                            : `No sales order found for ID #${id}.`
                    }
                />
            </div>
        );
    }

    if (!isPending) {
        return (
            <div className="p-6 max-w-[1400px] mx-auto space-y-4 text-xs">
                <Button
                    icon={<ArrowLeftOutlined />}
                    onClick={() => navigate(`/dashboard/sales-order/${id}`)}
                    className="rounded-lg text-xs"
                >
                    Back to Details
                </Button>
                <Alert
                    type="warning"
                    showIcon
                    message="Only pending sales orders can be edited."
                    description={`This order is currently ${order.status}.`}
                />
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 space-y-4 max-w-[1400px] mx-auto text-xs">
            {/* Top Header */}
            <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <Button
                        icon={<ArrowLeftOutlined />}
                        onClick={() => navigate(`/dashboard/sales-order/${id}`)}
                        className="rounded-lg h-9 text-xs font-semibold text-slate-600 hover:text-slate-800"
                    >
                        Back
                    </Button>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-lg md:text-xl font-bold text-slate-800 m-0 tracking-tight">
                                Edit Sales Order: {order.voucherNo || `#${order.id}`}
                            </h2>
                            <Tag
                                color={getStatusColor(order.status)}
                                className="text-[11px] uppercase m-0 font-semibold px-2 py-0.5 rounded-full"
                            >
                                {order.status}
                            </Tag>
                        </div>
                        <p className="text-xs text-slate-400 m-0 mt-0.5">
                            Order ID: #{order.id}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        icon={<CloseOutlined />}
                        onClick={() => navigate(`/dashboard/sales-order/${id}`)}
                        disabled={isUpdating}
                        className="rounded-lg h-9 text-xs font-medium"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="primary"
                        icon={<SaveOutlined />}
                        loading={isUpdating}
                        onClick={handleSave}
                        className="rounded-lg h-9 text-xs font-semibold"
                    >
                        Save Changes
                    </Button>
                </div>
            </div>

            {/* Meta Fields */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    <span className="text-slate-400 font-semibold text-[11px] mb-1 flex items-center gap-1">
                        <FileTextOutlined /> Voucher No
                    </span>
                    <span className="font-mono font-bold text-slate-800 text-xs block truncate">
                        {order.voucherNo || "—"}
                    </span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    <span className="text-slate-400 font-semibold text-[11px] mb-1 flex items-center gap-1">
                        <CalendarOutlined /> Order Date
                    </span>
                    <DatePicker
                        value={editOrderDate}
                        onChange={(date) => setEditOrderDate(date)}
                        className="w-full"
                        size="small"
                    />
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    <span className="text-slate-400 font-semibold text-[11px] mb-1 flex items-center gap-1">
                        <UserOutlined /> Party
                    </span>
                    <Select
                        showSearch
                        optionFilterProp="label"
                        placeholder="Select party"
                        loading={isPartiesLoading}
                        value={editPartyId ?? undefined}
                        onChange={(val) => setEditPartyId(val)}
                        options={dealers.map((dealer) => ({
                            value: dealer.id,
                            label: dealer.name,
                        }))}
                        className="w-full"
                        size="small"
                    />
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    <span className="text-slate-400 font-semibold text-[11px] mb-1 flex items-center gap-1">
                        <AppstoreOutlined /> Total Products
                    </span>
                    <span className="font-mono font-bold text-slate-800 text-xs block">
                        {editItems.length} item(s)
                    </span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    <span className="text-slate-400 font-semibold text-[11px] mb-1 block">
                        Total Amount
                    </span>
                    <span className="font-mono font-bold text-[#C58D2F] text-xs block">
                        ৳{" "}
                        {totalAmount.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </span>
                </div>
            </div>

            {/* Editable Products Table */}
            <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.04)] space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                        <h3 className="text-xs font-bold text-slate-800 m-0 uppercase tracking-wider">
                            Order Products
                        </h3>
                        <Badge
                            count={`${editItems.length} item(s)`}
                            className="font-semibold text-[11px]"
                            style={{
                                backgroundColor: "#F3F4F6",
                                color: "#4B5563",
                                border: "1px solid #E5E7EB",
                            }}
                        />
                    </div>
                    <Button
                        size="small"
                        type="dashed"
                        icon={<PlusOutlined />}
                        onClick={handleAddItem}
                        className="rounded-lg text-xs font-semibold"
                    >
                        Add Product
                    </Button>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-200/80">
                    <Table<TEditableOrderItem>
                        dataSource={editItems}
                        columns={columns}
                        rowKey="key"
                        pagination={false}
                        size="small"
                        scroll={{ x: 700 }}
                        summary={() => (
                            <Table.Summary fixed>
                                <Table.Summary.Row className="bg-slate-50/80 font-bold text-xs">
                                    <Table.Summary.Cell index={0} colSpan={3} className="text-slate-700">
                                        Total
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={1} className="text-right font-mono text-slate-800">
                                        {totalQty.toLocaleString()}
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={2} className="text-right text-slate-500">
                                        —
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={3} className="text-right font-mono text-[#C58D2F]">
                                        ৳{" "}
                                        {totalAmount.toLocaleString("en-US", {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        })}
                                    </Table.Summary.Cell>
                                    <Table.Summary.Cell index={4} className="text-center">
                                        —
                                    </Table.Summary.Cell>
                                </Table.Summary.Row>
                            </Table.Summary>
                        )}
                    />
                </div>
            </div>
        </div>
    );
};

export default SalesOrderEdit;
