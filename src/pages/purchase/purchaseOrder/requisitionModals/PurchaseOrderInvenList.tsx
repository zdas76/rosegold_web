/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { Table, Button, Tag, message, Popover } from "antd";
import {
    CheckOutlined,
    ClockCircleOutlined,
    CloseOutlined,
    CopyOutlined,
    EditOutlined,
    PlusOutlined,
    ReloadOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router";
import { useGetPurchaseOrdersQuery } from "../../../../redux/features/journal/journal.api";
import Loading from "../../../../components/shared/Loading";
import RoleBasedAccess from "../../../../components/shared/RoleBasedAccess";
import PurchaseOrderRMModal from "./PurchaseOrderRMPM";
import PurchaseOrderEditModal from "./PurchaseOrderEditModal";
import { UserRole } from "../../../../types/types";
import dayjs from "dayjs";
import { useAppSelector } from "../../../../redux/hooks";

const PurchaseOrderInvenList: React.FC = () => {
    const [messageApi, contextHolder] = message.useMessage();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
    const navigate = useNavigate();
    const userRole = useAppSelector((state) => state.auth.user?.role);

    const canOpenPendingOrders =
        userRole === UserRole.ADMIN1 || userRole === UserRole.ADMIN2;
    const { data: orders, isLoading, isFetching, refetch } = useGetPurchaseOrdersQuery({ type: "RAW_MATERIAL" }, { pollingInterval: 10000, skipPollingIfUnfocused: true });

    const isPendingOrderLocked = (record: any) =>
        record?.status === "PENDING" && !canOpenPendingOrders;
    const isPendingOrderBlurred = (record: any) =>
        isPendingOrderLocked(record) && userRole !== UserRole.PURCHASE;
    const getLatestRoleStatus = (record: any, role: string) => {
        const notes = Array.isArray(record?.notes) ? record.notes : [];
        const roleNotes = notes.filter((note: any) => note?.user?.role === role);
        return roleNotes[roleNotes.length - 1]?.status || "PENDING";
    };
    const isApprovedByBothAdmins = (record: any) =>
        getLatestRoleStatus(record, UserRole.ADMIN1) === "APPROVED" &&
        getLatestRoleStatus(record, UserRole.ADMIN2) === "APPROVED";

    if (isLoading && !orders) {
        return <Loading tip="Loading Purchase Orders..." />;
    }
    const columns = [
        {
            title: "Item Type",
            key: "requisitionType",
            render: (_: any, record: any) => <span className="text-xs text-slate-700 font-medium">{record?.requisitionType || "-"}</span>,
        },
        {
            title: "Requisition No",
            dataIndex: "orderNo",
            key: "orderNo",
            render: (value: string, record: any) => {
                const isLocked = isPendingOrderLocked(record);
                return (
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
                                disabled={isLocked}
                                onClick={async (e) => {
                                    e.stopPropagation();
                                    if (isLocked) return;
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
                );
            },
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
            render: (date: any) => <span className="text-xs text-slate-500 font-medium">{dayjs(date).format("DD-MMM-YY") || "-"}</span>,
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            align: "center" as const,
            render: (status: string, record: any) => {
                const notes = Array.isArray(record?.notes) ? record.notes : [];
                const hasApprovalNote = notes.some(
                    (note: any) =>
                        note?.user?.role === UserRole.ADMIN1 ||
                        note?.user?.role === UserRole.ADMIN2,
                );
                const admin1Status = getLatestRoleStatus(record, UserRole.ADMIN1);
                const admin2Status = getLatestRoleStatus(record, UserRole.ADMIN2);

                return (
                    <div className="flex flex-row items-center justify-center gap-2">
                        <Tag
                            className="rounded text-[11px] font-medium"
                            color={status === "APPROVED" ? "success" : status === "PENDING" ? "warning" : "processing"}>
                            {status || "PENDING"}
                        </Tag>
                        {hasApprovalNote && (
                            <div className="flex flex-col gap-0 leading-3">
                                <span
                                    className={`flex items-center gap-1 text-[11px] ${admin1Status === "APPROVED"
                                        ? "text-green-600"
                                        : admin1Status === "REJECTED"
                                            ? "text-red-500"
                                            : "text-amber-600"
                                        }`}
                                    title={`GM ${admin1Status.toLowerCase()}`}>
                                    GM
                                    {admin1Status === "APPROVED" ? (
                                        <CheckOutlined style={{ fontSize: 12 }} />
                                    ) : admin1Status === "REJECTED" ? (
                                        <CloseOutlined style={{ fontSize: 12 }} />
                                    ) : (
                                        <ClockCircleOutlined style={{ fontSize: 12 }} />
                                    )}
                                </span>
                                <span
                                    className={`flex items-center gap-1 text-[11px] ${admin2Status === "APPROVED"
                                        ? "text-green-600"
                                        : admin2Status === "REJECTED"
                                            ? "text-red-500"
                                            : "text-amber-600"
                                        }`}
                                    title={`DGM ${admin2Status.toLowerCase()}`}>
                                    DGM
                                    {admin2Status === "APPROVED" ? (
                                        <CheckOutlined style={{ fontSize: 12 }} />
                                    ) : admin2Status === "REJECTED" ? (
                                        <CloseOutlined style={{ fontSize: 12 }} />
                                    ) : (
                                        <ClockCircleOutlined style={{ fontSize: 12 }} />
                                    )}
                                </span>
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            title: "Action",
            key: "action",
            align: "center" as const,
            render: (_: any, record: any) => {
                const isLocked = isPendingOrderLocked(record);
                const canEdit =
                    record?.status === "PENDING" && !isApprovedByBothAdmins(record);
                return (
                    <div className="flex items-center justify-center gap-2">
                        <button
                            disabled={isLocked}
                            className={isLocked ? "cursor-not-allowed" : "cursor-pointer"}
                            onClick={(event) => {
                                event.stopPropagation();
                                if (!isLocked) {
                                    navigate(`/dashboard/purchase-order/${record.id}`);
                                }
                            }}
                        >
                            View
                        </button>
                        <RoleBasedAccess allowedRoles={[UserRole.PURCHASE]}>
                            {canEdit && (
                                <Button
                                    size="small"
                                    icon={<EditOutlined />}
                                    className="text-xs"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        setEditingOrderId(record.id);
                                    }}
                                >
                                    Edit
                                </Button>
                            )}
                        </RoleBasedAccess>
                    </div>
                );
            },
        },
    ];

    return (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_4px_24px_-2px_rgba(15,23,42,0.06),0_1px_3px_0_rgba(15,23,42,0.04)] p-6 space-y-5">
            <style>{`
                .po-inven-table .ant-table-tbody > tr.row-pending-locked > td:not(:last-child) {
                    filter: blur(0.5px);
                    opacity: 0.65;
                }
            `}</style>
            {contextHolder}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-1 border-b border-slate-100">
                <div>
                    <h1 className="text-lg font-bold text-slate-800 m-0 tracking-tight">Requisition List</h1>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        icon={<ReloadOutlined spin={isFetching} />}
                        onClick={() => refetch()}
                        className="rounded-lg h-9 text-xs font-semibold">
                        Refresh
                    </Button>
                    <RoleBasedAccess allowedRoles={[UserRole.PURCHASE]}>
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
                    className="po-inven-table"
                    pagination={{ pageSize: 10, showTotal: (total) => `Total ${total} orders` }}
                    onRow={(record) => {
                        const isLocked = isPendingOrderLocked(record);

                        return {
                            onClick: () => {
                                if (!isLocked) {
                                    navigate(`/dashboard/purchase-order/${record.id}`);
                                }
                            },
                            style: {
                                cursor: isLocked ? "not-allowed" : "pointer",
                            },
                            className: isPendingOrderBlurred(record)
                                ? "row-pending-locked"
                                : "hover:bg-slate-50/70 transition-colors",
                        };
                    }}
                />
            </div>
            <RoleBasedAccess allowedRoles={[UserRole.PURCHASE]}>
                <PurchaseOrderRMModal open={isModalOpen} onClose={() => setIsModalOpen(false)} />
                <PurchaseOrderEditModal
                    open={editingOrderId !== null}
                    orderId={editingOrderId}
                    onClose={() => setEditingOrderId(null)}
                    onSuccess={() => refetch()}
                />
            </RoleBasedAccess>
        </div>
    );
};

export default PurchaseOrderInvenList;
