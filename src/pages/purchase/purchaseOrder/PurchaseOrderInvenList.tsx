/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { Table, Button, Tag, message, Popover } from "antd";
import { CopyOutlined, PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router";
import { useGetPurchaseOrdersQuery } from "../../../redux/features/journal/journal.api";
import Loading from "../../../components/shared/Loading";
import RoleBasedAccess from "../../../components/shared/RoleBasedAccess";
import PurchaseOrderRMModal from "./PurchaseOrderRMPM";
import { UserRole } from "../../../types/types";

const PurchaseOrderInvenList: React.FC = () => {
    const [messageApi, contextHolder] = message.useMessage();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const navigate = useNavigate();
    const { data: orders, isLoading, isFetching, refetch } = useGetPurchaseOrdersQuery({ type: "RAW_MATERIAL" }, { pollingInterval: 10000, skipPollingIfUnfocused: true });


    if (isLoading && !orders) {
        return <Loading tip="Loading Purchase Orders..." />;
    }
    const handleAccept = (e: React.MouseEvent<HTMLElement>) => {
        e.stopPropagation();
        console.log("handle accepted ");
    };
    const columns = [
        {
            title: "Requisition No",
            dataIndex: "orderNo",
            key: "orderNo",
            render: (value: string) => (
                <div className="flex items-center gap-2">
                    <b className="font-mono text-xs text-slate-800">
                        {value || "-"}
                    </b>

                    {value && (
                        <Button
                            type="text"
                            size="small"
                            icon={<CopyOutlined />}
                            title="Copy Order No"
                            onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                    await navigator.clipboard.writeText(value);
                                    messageApi.success("Order No copied!");
                                } catch {
                                    messageApi.error("Copy failed!");
                                }
                            }}
                        />
                    )}
                </div>
            ),
        },
        {
            title: "Supplier",
            key: "partyName",
            render: (_: any, record: any) => <span className="text-xs text-slate-700 font-medium">{record?.party?.name || "-"}</span>,
        },
        {
            title: "Date",
            dataIndex: "date",
            key: "date",
            render: (date: any) => <span className="text-xs text-slate-500 font-medium">{date || "-"}</span>,
        },
        {
            title: "Total Items",
            key: "totalItems",
            align: "center" as const,
            render: (_: any, record: any) => {
                const items = record?.purchaseOrder || [];
                const content = (
                    <div
                        className="max-h-60 max-w-xs overflow-y-auto min-w-[200px]"
                        onClick={(e) => e.stopPropagation()}>
                        {items.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                                {items.map((item: any, idx: number) => {
                                    const itemName =
                                        item?.raWMaterial?.name ||
                                        item?.rawMaterial?.name ||
                                        item?.product?.name ||
                                        item?.packingMaterial?.name ||
                                        item?.name ||
                                        `Item ${idx + 1}`;
                                    return (
                                        <div
                                            key={item.id || idx}
                                            className="py-1.5 flex items-center justify-between gap-4 text-xs"
                                        >
                                            <span className="font-medium text-slate-800">
                                                {itemName}
                                            </span>
                                            {item.quantity != null && (
                                                <span className="text-slate-500 font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                                                    Qty: {item.quantity}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <span className="text-xs text-slate-400">No items</span>
                        )}
                    </div>
                );

                return (
                    <Popover
                        content={content}
                        trigger={["click", "hover"]}
                        placement="bottom">
                        <span
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer border border-slate-200 transition-colors">
                            {items.length}
                        </span>
                    </Popover>
                );
            },
        },
        {
            title: "Total Amount",
            key: "totalAmount",
            align: "right" as const,
            render: (_: any, record: any) => {
                const total = record?.purchaseOrder?.reduce((sum: number, item: any) => sum + (item.amount || 0), 0) || 0;
                return <span className="font-bold font-mono text-xs text-[#C58D2F]">{total.toFixed(2)} ৳</span>;
            },
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            align: "center" as const,
            render: (status: string) => (
                <Tag
                    className="rounded text-[11px] font-medium"
                    color={status === "APPROVED" ? "success" : status === "PENDING" ? "warning" : "processing"}
                >
                    {status || "PENDING"}
                </Tag>
            ),
        },
        {
            title: "Action",
            dataIndex: "status",
            key: "status",
            align: "center" as const,
            render: () => (
                <RoleBasedAccess allowedRoles={[UserRole.ADMIN1, UserRole.ADMIN2]}>
                    <Button onClick={handleAccept} className="btn">Accept</Button>
                </RoleBasedAccess>
            ),
        },
    ];

    return (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.06),0_1px_3px_0_rgba(15,23,42,0.04)] p-6 space-y-5">
            {contextHolder}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-1 border-b border-slate-100">
                <div>
                    <h1 className="text-lg font-bold text-slate-800 m-0 tracking-tight">Requisition - Raw Material</h1>
                    <p className="text-xs text-slate-400 m-0 mt-0.5">Manage and track purchase orders and requisitions for raw materials</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        icon={<ReloadOutlined spin={isFetching} />}
                        onClick={() => refetch()}
                        className="rounded-lg h-9 text-xs font-semibold"
                    >
                        Refresh
                    </Button>
                    <RoleBasedAccess excludedRoles={[UserRole.ADMIN1, UserRole.ADMIN2]}>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setIsModalOpen(true)}
                            className="bg-[#C58D2F] hover:bg-[#b07d28] border-none text-white font-semibold rounded-lg px-5 h-9 text-xs shadow-[0_3px_12px_rgba(197,141,47,0.3)] hover:shadow-[0_4px_16px_rgba(197,141,47,0.45)] transition-all">
                            Create Order
                        </Button>
                    </RoleBasedAccess>
                </div>
            </div>
            <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-[0_2px_12px_-3px_rgba(15,23,42,0.05)]">
                <Table
                    loading={isLoading && !orders}
                    dataSource={orders?.data || []}
                    columns={columns}
                    rowKey="id"
                    size="small"
                    pagination={{ pageSize: 10, showTotal: (total) => `Total ${total} orders` }}
                    onRow={(record) => ({
                        onClick: () => navigate(`/dashboard/purchase-order/${record.id}`),
                        style: { cursor: "pointer" },
                        className: "hover:bg-slate-50/70 transition-colors",
                    })}
                />
            </div>
            <RoleBasedAccess excludedRoles={[UserRole.ADMIN1, UserRole.ADMIN2]}>
                <PurchaseOrderRMModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />
            </RoleBasedAccess>
        </div>
    );
};

export default PurchaseOrderInvenList;
