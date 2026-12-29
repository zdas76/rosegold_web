import React, { useMemo } from "react";
import { useNavigate, useParams } from "react-router";
import { Alert, Badge, Button, Spin, Table, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
    AppstoreOutlined,
    ArrowLeftOutlined,
    CalendarOutlined,
    CheckCircleOutlined,
    FileTextOutlined,
    ReloadOutlined,
    UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useGetSalesOrderByIdQuery } from "../../../redux/features/journal/journal.api";
import { TSalesOrderItem } from "../../SO/salesOrder/salesOrder.type";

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

const SalesOrderAccept: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const { data, isLoading, isFetching, isError, refetch } =
        useGetSalesOrderByIdQuery(id!, { skip: !id });

    const order = data?.data?.[0];
    const items = useMemo(() => order?.salesOrders ?? [], [order]);
    const isPending = order?.status?.toUpperCase() === "PENDING";

    const totalQty = useMemo(
        () => items.reduce((sum: number, item: { requestQty: number }) => sum + Number(item.requestQty || 0), 0),
        [items]
    );

    const totalAmount = useMemo(
        () =>
            items.reduce(
                (sum: number, item: { requestQty: number; unitPrice: number; }) =>
                    sum + Number(item.requestQty || 0) * Number(item.unitPrice || 0),
                0
            ),
        [items]
    );
    const handleAcceptSalesOrder = () => {
        console.log(order)
    }

    const columns: ColumnsType<TSalesOrderItem> = [
        {
            title: "SI",
            key: "si",
            width: 60,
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
                <div>
                    <span className="font-semibold text-slate-800 text-xs block">
                        {item.product?.name ?? `Product #${item.productId}`}
                    </span>
                    <span className="text-[11px] text-slate-400">
                        ID: {item.productId}
                    </span>
                </div>
            ),
        },
        {
            title: "Order Date",
            dataIndex: "orderDate",
            key: "orderDate",
            width: 140,
            render: (date: string) => (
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
            render: (qty: number) => (
                <span className="font-mono font-bold text-slate-800 text-xs">
                    {Number(qty || 0).toLocaleString()}
                </span>
            ),
        },
        {
            title: "Unit Price",
            dataIndex: "unitPrice",
            key: "unitPrice",
            width: 130,
            align: "right",
            render: (price: string | number) => (
                <span className="font-mono text-slate-700 text-xs">
                    ৳{" "}
                    {Number(price || 0).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    })}
                </span>
            ),
        },
        {
            title: "Amount",
            key: "amount",
            width: 150,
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
    ];

    if (isLoading && !order) {
        return (
            <div className="p-6 max-w-[1400px] mx-auto min-h-[400px] flex flex-col items-center justify-center gap-3">
                <Spin size="large" />
                <span className="text-xs text-slate-500 font-medium">
                    Loading sales order details...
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
                            ? "Could not load sales order details."
                            : `No sales order found for ID #${id}.`
                    }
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
                        onClick={() => navigate(-1)}
                        className="rounded-lg h-9 text-xs font-semibold text-slate-600 hover:text-slate-800 no-print"
                    >
                        Back
                    </Button>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-lg md:text-xl font-bold text-slate-800 m-0 tracking-tight">
                                Sales Order: {order.voucherNo || `#${order.id}`}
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

                <div className="flex items-center gap-2 no-print">
                    <Button
                        icon={<ReloadOutlined spin={isFetching} />}
                        onClick={() => refetch()}
                        className="rounded-lg h-9 text-xs font-medium text-slate-600 hover:text-slate-800"
                    >
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Meta Cards */}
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
                    <span className="font-semibold text-slate-700 text-xs block">
                        {order.date ? dayjs(order.date).format("DD-MMM-YYYY") : "—"}
                    </span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    <span className="text-slate-400 font-semibold text-[11px] mb-1 flex items-center gap-1">
                        <UserOutlined /> Party
                    </span>
                    <span className="font-semibold text-slate-800 text-xs block truncate">
                        {order.party?.name || "—"}
                    </span>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
                    <span className="text-slate-400 font-semibold text-[11px] mb-1 flex items-center gap-1">
                        <AppstoreOutlined /> Total Products
                    </span>
                    <span className="font-mono font-bold text-slate-800 text-xs block">
                        {items.length} item(s)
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

            {/* Items Table */}
            <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.04)] space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                        <h3 className="text-xs font-bold text-slate-800 m-0 uppercase tracking-wider">
                            Order Products
                        </h3>
                        <Badge
                            count={`${items.length} item(s)`}
                            className="font-semibold text-[11px]"
                            style={{
                                backgroundColor: "#F3F4F6",
                                color: "#4B5563",
                                border: "1px solid #E5E7EB",
                            }}
                        />
                    </div>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-200/80">
                    <Table<TSalesOrderItem>
                        dataSource={items}
                        columns={columns}
                        rowKey="id"
                        pagination={false}
                        size="small"
                        scroll={{ x: 640 }}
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
                                </Table.Summary.Row>
                            </Table.Summary>
                        )}
                    />
                </div>
            </div>

            {/* Bottom Confirm Action Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-white border border-slate-200/80 rounded-xl shadow-xs no-print">
                <span className="text-xs text-slate-600">
                    {isPending
                        ? 'Review the sales order items above and click "Confirm" to confirm this order.'
                        : `This sales order is already ${order.status}.`}
                </span>
                {isPending ? (
                    <Button
                        type="primary"
                        icon={<CheckCircleOutlined />}
                        className="bg-emerald-600 hover:bg-emerald-500 border-none text-white text-xs font-semibold px-5 h-9 rounded-lg shadow-sm"
                        onClick={handleAcceptSalesOrder}>
                        Confirm
                    </Button>
                ) : (
                    <Tag
                        color={getStatusColor(order.status)}
                        icon={<CheckCircleOutlined />}
                        className="text-xs font-semibold px-3 py-1 rounded-lg uppercase m-0"
                    >
                        {order.status}
                    </Tag>
                )}
            </div>
        </div>
    );
};

export default SalesOrderAccept;
