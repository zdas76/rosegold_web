import React from "react";
import { useNavigate, useParams } from "react-router";
import { Button, Empty, Spin, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
    ArrowLeftOutlined,
    CalendarOutlined,
    CheckCircleOutlined,
    EnvironmentOutlined,
    PhoneOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { useGetReportByVoucherNoQuery } from "../../../redux/features/transactions/transactons.api";
import type {
    IPurchaseReceiveVoucher,
    IPurchaseVoucherBankTransaction,
    IPurchaseVoucherInventory,
    IPurchaseVoucherJournal,
} from "../../../types/purchaseReceiveVoucherDetails";
import PRNoteAdnPermition from "./PRNoteAdnPermition";
import dayjs from "dayjs";

const { Text } = Typography;

const formatAmount = (amount: number | string | null | undefined): string =>
    Number(amount || 0).toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

const formatDate = (date?: string): string => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getStatusColor = (status?: string): string => {
    switch (status?.toUpperCase()) {
        case "APPROVED":
        case "CONFIRMED":
        case "ACTIVE":
        case "COMPLETE":
        case "PAID":
            return "green";
        case "PENDING":
        case "PARTIAL":
            return "gold";
        case "CANCEL":
        case "CANCELLED":
        case "DUE":
            return "red";
        default:
            return "default";
    }
};

const PurchaseReceiveVoucherDetails: React.FC = () => {
    const params = useParams();
    const voucherNo = params["*"] || params.voucherNo;
    const navigate = useNavigate();

    const { data, isLoading, isError, refetch } = useGetReportByVoucherNoQuery(
        voucherNo!,
        { skip: !voucherNo }
    );

    const voucher = data?.data as IPurchaseReceiveVoucher | undefined;

    if (isLoading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
                <Spin size="large" />
                <span className="text-xs text-slate-500">Loading voucher details...</span>
            </div>
        );
    }

    if (isError || !voucher) {
        return (
            <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
                <Empty description="Purchase voucher not found" />
                <Button size="small" icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
                    Go Back
                </Button>
            </div>
        );
    }

    const inventory: IPurchaseVoucherInventory[] = [
        ...(voucher.inventory ?? []),
        ...(voucher.pminventories ?? []),
    ];
    const journal = voucher.journal ?? [];
    const bankTransactions = voucher.bankTransaction ?? [];

    const totalQtyIn = inventory.reduce(
        (sum: number, item: IPurchaseVoucherInventory) => sum + Number(item.quantityAdd || 0),
        0
    );
    const totalInventoryDebit = inventory.reduce(
        (sum: number, item: IPurchaseVoucherInventory) => sum + Number(item.debitAmount || 0),
        0
    );
    const totalInventoryCredit = inventory.reduce(
        (sum: number, item: IPurchaseVoucherInventory) => sum + Number(item.creditAmount || 0),
        0
    );
    const totalDebit = journal.reduce(
        (sum: number, item: IPurchaseVoucherJournal) => sum + Number(item.debitAmount || 0),
        0
    );
    const totalCredit = journal.reduce(
        (sum: number, item: IPurchaseVoucherJournal) => sum + Number(item.creditAmount || 0),
        0
    );
    const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

    const inventoryColumns: ColumnsType<IPurchaseVoucherInventory> = [
        {
            title: "SL",
            key: "sl",
            width: 50,
            align: "center",
            render: (_, __, index) => (
                <span className="font-mono text-xs text-slate-400">{index + 1}</span>
            ),
        },
        {
            title: "Item",
            key: "item",
            render: (_, record) => {
                const name =
                    record.raWMaterial?.name ||
                    record.product?.name ||
                    record.packingMaterial?.name ||
                    "—";
                const typeLabel = record.rawId
                    ? "Raw Material"
                    : record.productId
                        ? "Product"
                        : record.packingMaterialId || record.packingMaterial
                            ? "Packing Material"
                            : null;
                return (
                    <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-800 text-xs">{name}</span>
                        {typeLabel && (
                            <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                {typeLabel}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            title: "Unit",
            key: "unit",
            width: 80,
            align: "center",
            render: (_, record) => {
                const unitName =
                    record.unit?.unitName ||
                    record.raWMaterial?.unit?.unitName ||
                    record.product?.unit?.unitName ||
                    record.packingMaterial?.unit?.unitName ||
                    "—";
                return <span className="text-xs text-slate-600">{unitName}</span>;
            },
        },
        {
            title: "Qty",
            dataIndex: "quantityAdd",
            key: "quantityAdd",
            width: 100,
            align: "right",
            render: (value: string) => (
                <span className="font-mono font-semibold text-xs text-slate-800">
                    {Number(value || 0).toLocaleString()}
                </span>
            ),
        },
        {
            title: "Unit Price",
            dataIndex: "unitPrice",
            key: "unitPrice",
            width: 115,
            align: "right",
            render: (value?: string | null) => (
                <span className="font-mono text-xs text-slate-600">
                    {value != null ? `৳ ${formatAmount(value)}` : "—"}
                </span>
            ),
        },
        {
            title: "Debit",
            dataIndex: "debitAmount",
            key: "debitAmount",
            width: 125,
            align: "right",
            render: (value: string) => (
                <span className="font-mono font-semibold text-xs text-slate-800">
                    ৳ {formatAmount(value)}
                </span>
            ),
        },
        {
            title: "Credit",
            dataIndex: "creditAmount",
            key: "creditAmount",
            width: 125,
            align: "right",
            render: (value: string) => (
                <span className="font-mono text-xs text-slate-500">
                    ৳ {formatAmount(value)}
                </span>
            ),
        },
    ];

    const journalColumns: ColumnsType<IPurchaseVoucherJournal> = [
        {
            title: "SL",
            key: "sl",
            width: 50,
            align: "center",
            render: (_, __, index) => (
                <span className="font-mono text-xs text-slate-400">{index + 1}</span>
            ),
        },
        {
            title: "Account",
            key: "account",
            render: (_, record) => (
                <div className="font-medium text-slate-800 text-xs flex flex-col gap-1">
                    <span>
                        {record.accountsItem?.accountsItemName || "—"}
                    </span>
                    {/* <span className="text-[9px] font-normal">({voucher.party.name})</span> */}
                </div>
            ),
        },
        {
            title: "Narration",
            dataIndex: "narration",
            key: "narration",
            render: (value: string, record) => (
                <div className="flex flex-col gap-1">
                    <span className="text-xs text-slate-500">{value || "—"}</span>
                    <time className="text-[10px]">[{dayjs(record.date).format("DD-MMM-YY")}]</time>
                </div>
            ),
        },
        {
            title: "Debit",
            dataIndex: "debitAmount",
            key: "debitAmount",
            width: 130,
            align: "right",
            render: (value: string) => (
                <span className="font-mono text-xs text-slate-700">
                    ৳ {formatAmount(value)}
                </span>
            ),
        },
        {
            title: "Credit",
            dataIndex: "creditAmount",
            key: "creditAmount",
            width: 130,
            align: "right",
            render: (value: string) => (
                <span className="font-mono font-semibold text-xs text-slate-800">
                    ৳ {formatAmount(value)}
                </span>
            ),
        },
    ];

    const bankColumns: ColumnsType<IPurchaseVoucherBankTransaction> = [
        {
            title: "Type",
            dataIndex: "transactionType",
            key: "transactionType",
            render: (value?: string | null) => (
                <span className="text-xs font-medium text-slate-700">{value || "—"}</span>
            ),
        },
        {
            title: "Narration",
            dataIndex: "narration",
            key: "narration",
            render: (value?: string | null) => (
                <span className="text-xs text-slate-500">{value || "—"}</span>
            ),
        },
        {
            title: "Date",
            dataIndex: "date",
            key: "date",
            width: 120,
            render: (value?: string) => (
                <span className="text-xs text-slate-600">{formatDate(value)}</span>
            ),
        },
        {
            title: "Amount",
            dataIndex: "amount",
            key: "amount",
            width: 130,
            align: "right",
            render: (value?: string | number) => (
                <span className="font-mono font-semibold text-xs text-slate-800">
                    ৳ {formatAmount(value)}
                </span>
            ),
        },
    ];

    return (
        <div className="min-h-screen bg-slate-50 p-3 md:p-5 print:bg-white print:p-0">
            <div className="max-w-5xl mx-auto space-y-3">
                {/* Header */}
                <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button
                            size="small"
                            icon={<ArrowLeftOutlined />}
                            onClick={() => navigate(-1)}
                            className="print:hidden"
                        />
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-base font-bold text-[#2d1849] m-0">
                                    Purchase Receive Voucher
                                </h1>
                                <Tag color={getStatusColor(voucher.status)} className="m-0 text-[10px] font-semibold">
                                    Voucher Status: {voucher.status || "—"}
                                </Tag>
                                {voucher.paymentStatus && (
                                    <Tag color={getStatusColor(voucher.paymentStatus)} className="m-0 text-[10px] font-semibold">
                                        Payment Status: {voucher.paymentStatus}
                                    </Tag>
                                )}
                            </div>
                            <span className="font-mono text-xs text-[#C58D2F] font-semibold">
                                {voucher.voucherNo}
                            </span>
                        </div>
                    </div>

                </div>

                {/* Compact Summary Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                        <span className="text-[11px] text-slate-400 font-medium block">Voucher Date</span>
                        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                            <CalendarOutlined className="text-[#C58D2F]" />
                            {formatDate(voucher.date)}
                        </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                        <span className="text-[11px] text-slate-400 font-medium block">Invoice / Ref</span>
                        <span className="text-xs font-mono font-semibold text-slate-800 block mt-0.5">
                            {voucher.invoiceNo || "—"}
                        </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                        <span className="text-[11px] text-slate-400 font-medium block">Total Quantity</span>
                        <span className="text-xs font-mono font-bold text-slate-800 block mt-0.5">
                            {totalQtyIn.toLocaleString()}
                        </span>
                    </div>
                    <div className="bg-[#fdf8ec] border border-[#e9d5a1] rounded-lg px-3.5 py-2.5">
                        <span className="text-[11px] text-[#8f6620] font-medium block">Total Amount</span>
                        <span className="text-sm font-mono font-bold text-[#2d1849] block mt-0.5">
                            ৳ {formatAmount(totalInventoryDebit)}
                        </span>
                    </div>
                </div>

                {/* Party Details */}
                <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs">
                    <div className="flex items-center gap-2">
                        <UserOutlined className="text-[#C58D2F]" />
                        <Text strong className="text-slate-800 text-xs">
                            {voucher.party?.name || "—"}
                        </Text>
                        {voucher.party?.partyType && (
                            <Tag className="m-0 text-[10px] border-slate-200 bg-slate-50 text-slate-600">
                                {voucher.party.partyType}
                            </Tag>
                        )}
                        <Tag color={getStatusColor(voucher.paymentStatus)} className="m-0 font-semibold">
                            {voucher.paymentStatus}
                        </Tag>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-slate-500">
                        {voucher.party?.contactNo && (
                            <span className="flex items-center gap-1">
                                <PhoneOutlined /> {voucher.party.contactNo}
                            </span>
                        )}
                        {voucher.party?.address && (
                            <span className="flex items-center gap-1">
                                <EnvironmentOutlined /> {voucher.party.address}
                            </span>
                        )}
                    </div>
                </div>

                {/* Inventory Table */}
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#2d1849] uppercase tracking-wide">
                            Purchased Items ({inventory.length})
                        </span>
                    </div>
                    <Table<IPurchaseVoucherInventory>
                        dataSource={inventory}
                        columns={inventoryColumns}
                        rowKey={(record) =>
                            record.packingMaterialId != null || record.packingMaterial
                                ? `pm-${record.id}`
                                : `inv-${record.id}`
                        }
                        pagination={false}
                        size="small"
                        scroll={{ x: 640 }}
                        summary={() => (
                            <Table.Summary.Row className="bg-slate-50 text-xs font-semibold">
                                <Table.Summary.Cell index={0} colSpan={3} className="text-slate-600">
                                    Total
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={1} className="text-right font-mono text-slate-800">
                                    {totalQtyIn.toLocaleString()}
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={2} className="text-right text-slate-400">
                                    —
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={3} className="text-right font-mono text-[#2d1849]">
                                    ৳ {formatAmount(totalInventoryDebit)}
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={4} className="text-right font-mono text-slate-600">
                                    ৳ {formatAmount(totalInventoryCredit)}
                                </Table.Summary.Cell>
                            </Table.Summary.Row>
                        )}
                    />
                </div>

                {/* Journal Table */}
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#2d1849] uppercase tracking-wide">
                            Journal Entries ({journal.length})
                        </span>
                        <Tag
                            icon={<CheckCircleOutlined />}
                            color={isBalanced ? "green" : "red"}
                            className="m-0 text-[10px] font-semibold"
                        >
                            {isBalanced ? "Balanced" : "Unbalanced"}
                        </Tag>
                    </div>
                    <Table<IPurchaseVoucherJournal>
                        dataSource={journal}
                        columns={journalColumns}
                        rowKey={(record, index) => `${record.accountsItemId}-${index}`}
                        pagination={false}
                        size="small"
                        scroll={{ x: 560 }}
                        summary={() => (
                            <Table.Summary.Row className="bg-slate-50 text-xs font-semibold">
                                <Table.Summary.Cell index={0} colSpan={3} className="text-slate-600">
                                    Total
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={1} className="text-right font-mono text-slate-800">
                                    ৳ {formatAmount(totalDebit)}
                                </Table.Summary.Cell>
                                <Table.Summary.Cell index={2} className="text-right font-mono text-[#2d1849]">
                                    ৳ {formatAmount(totalCredit)}
                                </Table.Summary.Cell>
                            </Table.Summary.Row>
                        )}
                    />
                </div>

                {/* Bank Transactions (only if present) */}
                {bankTransactions.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                        <div className="px-4 py-2 border-b border-slate-100">
                            <span className="text-xs font-semibold text-[#2d1849] uppercase tracking-wide">
                                Bank Transactions ({bankTransactions.length})
                            </span>
                        </div>
                        <Table<IPurchaseVoucherBankTransaction>
                            dataSource={bankTransactions}
                            columns={bankColumns}
                            rowKey={(record, index) => `${record.id ?? index}`}
                            pagination={false}
                            size="small"
                            scroll={{ x: 500 }}
                        />
                    </div>
                )}
                <PRNoteAdnPermition
                    notes={voucher.notes ?? []}
                    transactionInfoId={voucher.id}
                    referenceNo={voucher.voucherNo}
                    onSuccess={() => void refetch()}
                />
            </div>
        </div>
    );
};

export default PurchaseReceiveVoucherDetails;
