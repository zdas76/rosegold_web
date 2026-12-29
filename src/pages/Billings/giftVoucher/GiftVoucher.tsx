import React, { useMemo, useState } from "react";
import {
    Button,
    DatePicker,
    Form,
    Input,
    InputNumber,
    Select,
    Table,
    Tag,
    message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
    DeleteOutlined,
    GiftOutlined,
    PlusOutlined,
    ReloadOutlined,
    SendOutlined,
} from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { useGetPartiesQuery } from "../../../redux/features/auth/authApi";
import { useGetProductsQuery } from "../../../redux/features/product/product.api";
import { generateInvoiceNumber } from "../../../utils/generateRandomNumber";
import Loading from "../../../components/shared/Loading";
import type { TParty, TProduct } from "../../../types/types";

type TGiftVoucherFormValues = {
    partyId: number;
    date: Dayjs;
    remarks?: string;
};

type TGiftItemFormValues = {
    productId: number;
    quantity: number;
    unitPrice: number;
    narration?: string;
};

type TGiftVoucherItem = {
    key: string;
    productId: number;
    productName: string;
    unitName: string;
    quantity: number;
    unitPrice: number;
    narration?: string;
};

const GiftVoucher: React.FC = () => {
    const [form] = Form.useForm<TGiftVoucherFormValues>();
    const [itemForm] = Form.useForm<TGiftItemFormValues>();
    const [voucherNo, setVoucherNo] = useState<string>(() =>
        generateInvoiceNumber("GV")
    );
    const [items, setItems] = useState<TGiftVoucherItem[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { data: partyRes, isLoading: isPartyLoading } = useGetPartiesQuery({});
    const { data: productRes, isLoading: isProductLoading } = useGetProductsQuery({});

    const parties: TParty[] = partyRes?.data ?? [];
    const products: TProduct[] = productRes?.data ?? [];

    const totalQty = useMemo(
        () => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
        [items]
    );

    const totalAmount = useMemo(
        () =>
            items.reduce(
                (sum, item) =>
                    sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
                0
            ),
        [items]
    );

    if (isPartyLoading || isProductLoading) {
        return <Loading tip="Loading Gift Voucher details..." />;
    }

    const handleAddItem = (values: TGiftItemFormValues) => {
        const selected = products.find((p) => p.id === values.productId);
        if (!selected) {
            message.error("Please select a valid product.");
            return;
        }

        const newItem: TGiftVoucherItem = {
            key: `${values.productId}-${Date.now()}`,
            productId: selected.id,
            productName: selected.name,
            unitName: selected.unit?.name ?? "pcs",
            quantity: Number(values.quantity) || 0,
            unitPrice: Number(values.unitPrice) || 0,
            narration: values.narration?.trim() || undefined,
        };

        setItems((prev) => [...prev, newItem]);
        itemForm.resetFields();
    };

    const handleRemoveItem = (key: string) => {
        setItems((prev) => prev.filter((item) => item.key !== key));
    };

    const handleReset = () => {
        form.resetFields();
        itemForm.resetFields();
        setItems([]);
        setVoucherNo(generateInvoiceNumber("GV"));
    };

    const onFinish = async (values: TGiftVoucherFormValues) => {
        if (items.length === 0) {
            message.error("Please add at least one gift item.");
            return;
        }

        const payload = {
            voucherNo,
            partyId: values.partyId,
            date: values.date.format("YYYY-MM-DD"),
            remarks: values.remarks?.trim() || "",
            totalQuantity: totalQty,
            totalAmount,
            items: items.map(({ key: _key, ...rest }) => rest),
        };

        try {
            setIsSubmitting(true);
            // TODO: Connect gift voucher create API mutation when backend endpoint is ready
            console.log("Gift Voucher Payload:", payload);
            message.success(`Gift Voucher ${voucherNo} prepared successfully.`);
            handleReset();
        } finally {
            setIsSubmitting(false);
        }
    };

    const columns: ColumnsType<TGiftVoucherItem> = [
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
            title: "Gift Item",
            dataIndex: "productName",
            key: "productName",
            render: (name: string, record) => (
                <div>
                    <span className="font-semibold text-slate-800 text-xs block">
                        {name}
                    </span>
                    <span className="text-[11px] text-slate-400">
                        Unit: {record.unitName}
                    </span>
                </div>
            ),
        },
        {
            title: "Quantity",
            dataIndex: "quantity",
            key: "quantity",
            width: 120,
            align: "right",
            render: (qty: number, record) => (
                <span className="font-mono font-bold text-slate-800 text-xs">
                    {qty.toLocaleString()} {record.unitName}
                </span>
            ),
        },
        {
            title: "Unit Price",
            dataIndex: "unitPrice",
            key: "unitPrice",
            width: 120,
            align: "right",
            render: (price: number) => (
                <span className="font-mono text-slate-700 text-xs">
                    ৳ {price.toFixed(2)}
                </span>
            ),
        },
        {
            title: "Amount",
            key: "amount",
            width: 130,
            align: "right",
            render: (_, record) => (
                <span className="font-mono font-bold text-[#C58D2F] text-xs">
                    ৳ {(record.quantity * record.unitPrice).toFixed(2)}
                </span>
            ),
        },
        {
            title: "Narration",
            dataIndex: "narration",
            key: "narration",
            render: (text?: string) => (
                <span className="text-slate-500 text-xs">{text || "—"}</span>
            ),
        },
        {
            title: "Action",
            key: "action",
            width: 75,
            align: "center",
            render: (_, record) => (
                <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => handleRemoveItem(record.key)}
                />
            ),
        },
    ];

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="bg-white rounded-xl px-5 py-4 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-[#C58D2F] flex items-center justify-center text-xl">
                        <GiftOutlined />
                    </div>
                    <div>
                        <h2 className="text-lg md:text-xl font-bold text-slate-800 m-0">
                            Gift Voucher
                        </h2>
                        <p className="text-xs text-slate-400 m-0 mt-0.5">
                            Create and issue promotional or gift item vouchers for parties
                        </p>
                    </div>
                </div>
                <Tag color="gold" className="font-mono font-semibold text-xs px-3 py-1 rounded-full m-0">
                    {voucherNo}
                </Tag>
            </div>

            {/* Voucher Info Form */}
            <Form
                form={form}
                layout="vertical"
                onFinish={onFinish}
                initialValues={{ date: dayjs() }}
            >
                <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4">
                    <Form.Item
                        name="partyId"
                        label="Party / Dealer"
                        rules={[{ required: true, message: "Party is required" }]}
                    >
                        <Select
                            showSearch
                            optionFilterProp="label"
                            placeholder="Select party"
                            options={parties.map((p) => ({
                                value: p.id,
                                label: p.name,
                            }))}
                        />
                    </Form.Item>

                    <Form.Item
                        name="date"
                        label="Voucher Date"
                        rules={[{ required: true, message: "Please select voucher date" }]}
                    >
                        <DatePicker className="w-full" />
                    </Form.Item>

                    <Form.Item label="Voucher No">
                        <Input
                            value={voucherNo}
                            disabled
                            className="font-mono"
                            style={{ color: "#000" }}
                        />
                    </Form.Item>

                    <Form.Item name="remarks" label="Remarks">
                        <Input placeholder="Remarks (optional)" />
                    </Form.Item>
                </div>

                {/* Gift Items Section */}
                <div className="bg-white mt-4 rounded-xl p-4 shadow-sm border border-slate-200/80">
                    <h3 className="text-base font-semibold text-slate-800 mb-3">
                        Gift Items
                    </h3>

                    <Form
                        component="div"
                        form={itemForm}
                        layout="vertical"
                        onFinish={handleAddItem}
                        initialValues={{ quantity: 1, unitPrice: 0 }}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
                            <Form.Item
                                name="productId"
                                label="Product / Gift Item"
                                rules={[{ required: true, message: "Required" }]}
                            >
                                <Select
                                    showSearch
                                    optionFilterProp="label"
                                    placeholder="Select product"
                                    options={products.map((p) => ({
                                        value: p.id,
                                        label: `${p.name}${p.unit?.name ? ` (${p.unit.name})` : ""}`,
                                    }))}
                                />
                            </Form.Item>

                            <Form.Item
                                name="quantity"
                                label="Quantity"
                                rules={[{ required: true, message: "Required" }]}
                            >
                                <InputNumber min={1} className="w-full" placeholder="Qty" />
                            </Form.Item>

                            <Form.Item
                                name="unitPrice"
                                label="Unit Price"
                                rules={[{ required: true, message: "Required" }]}
                            >
                                <InputNumber
                                    min={0}
                                    className="w-full"
                                    placeholder="Price"
                                />
                            </Form.Item>

                            <Form.Item name="narration" label="Narration">
                                <Input placeholder="Narration (optional)" />
                            </Form.Item>

                            <Form.Item label=" ">
                                <Button
                                    onClick={() =>
                                        itemForm.validateFields().then(handleAddItem)
                                    }
                                    icon={<PlusOutlined />}
                                    style={{
                                        background: "#2d1849",
                                        color: "white",
                                        width: "100%",
                                    }}
                                >
                                    Add Item
                                </Button>
                            </Form.Item>
                        </div>
                    </Form>

                    <div className="mt-2 rounded-lg overflow-hidden border border-slate-200/80">
                        <Table<TGiftVoucherItem>
                            dataSource={items}
                            columns={columns}
                            rowKey="key"
                            pagination={false}
                            size="small"
                            scroll={{ x: 650 }}
                            locale={{
                                emptyText: "No gift items added yet.",
                            }}
                            summary={() =>
                                items.length > 0 ? (
                                    <Table.Summary.Row className="bg-slate-50 font-bold text-xs">
                                        <Table.Summary.Cell index={0} colSpan={2}>
                                            Total
                                        </Table.Summary.Cell>
                                        <Table.Summary.Cell
                                            index={1}
                                            className="text-right font-mono text-slate-800"
                                        >
                                            {totalQty.toLocaleString()}
                                        </Table.Summary.Cell>
                                        <Table.Summary.Cell index={2} className="text-right">
                                            —
                                        </Table.Summary.Cell>
                                        <Table.Summary.Cell
                                            index={3}
                                            className="text-right font-mono text-[#C58D2F]"
                                        >
                                            ৳ {totalAmount.toFixed(2)}
                                        </Table.Summary.Cell>
                                        <Table.Summary.Cell index={4} colSpan={2} />
                                    </Table.Summary.Row>
                                ) : null
                            }
                        />
                    </div>
                </div>

                {/* Action Footer */}
                <div className="flex items-center justify-end gap-3 mt-4">
                    <Button
                        icon={<ReloadOutlined />}
                        size="large"
                        onClick={handleReset}
                        disabled={isSubmitting}
                    >
                        Reset
                    </Button>
                    <Button
                        type="primary"
                        size="large"
                        htmlType="submit"
                        icon={<SendOutlined />}
                        loading={isSubmitting}
                        disabled={items.length === 0}
                        className="min-w-44"
                    >
                        {isSubmitting ? "Submitting..." : "Submit Voucher"}
                    </Button>
                </div>
            </Form>
        </div>
    );
};

export default GiftVoucher;
