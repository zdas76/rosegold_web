import { useState } from "react";
import { Alert, Table, Tag, Typography, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import {
    useGetSalesOrdersQuery
} from "../../../../redux/features/journal/journal.api";
import { TSalesOrderRecord } from "../salesOrder.type";

const { Text } = Typography;

const SalesOrderTable = () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const { data, isLoading, isFetching, isError } =
        useGetSalesOrdersQuery({
            page,
            limit: pageSize,
        });

    const orders = data?.data ?? [];
    const total = data?.data?.meta?.total ?? 0;
    console.log(orders)
    const columns: ColumnsType<TSalesOrderRecord> = [
        {
            title: "Voucher No",
            dataIndex: "voucherNo",
            key: "voucherNo",
            render: (value: string) => (
                <Text strong>{value}</Text>
            ),
        },
        {
            title: "Order Date",
            dataIndex: "date",
            key: "date",
            render: (date: string) =>
                dayjs(date).format("DD-MMM-YYYY"),
        },
        {
            title: "Party",
            dataIndex: "party",
            key: "party",
            render: (record: {name: string}) => record?.name ?? "—",
        },
        {
            title: "Products",
            key: "products",
            align: "center",
            render: (_, record) => {
                const products = record.salesOrders ?? [];
                return (
                    <Tooltip
                        title={
                            <div className="min-w-[220px]">
                                <div className="mb-2 font-semibold">
                                    Product Details
                                </div>

                                {products.map((item, index) => (
                                    <div
                                        key={item.id}
                                        className="mb-2 border-b border-gray-500 pb-2"
                                    >
                                        <div>
                                            {index + 1}. Product ID:{" "}
                                            {item.productId}
                                        </div>

                                        <div>
                                            Qty: {item.requestQty}
                                        </div>

                                        <div>
                                            Unit Price:{" "}
                                            {Number(
                                                item.unitPrice
                                            ).toFixed(2)}
                                        </div>

                                        <div>
                                            Amount:{" "}
                                            {(
                                                item.requestQty *
                                                Number(item.unitPrice)
                                            ).toFixed(2)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        }
                    >
                        <Tag color="blue" className="cursor-pointer">
                            {products.length} Products
                        </Tag>
                    </Tooltip>
                );
            },
        },
        {
            title: "Total Qty",
            key: "totalQty",
            align: "right",
            render: (_, record) => {
                const totalQty = (record.salesOrders ?? [])?.reduce(
                    (sum, item) => sum + item.requestQty,
                    0
                );
                return totalQty;
            },
        },
        {
            title: "Total Amount",
            key: "totalAmount",
            align: "right",
            render: (_, record) => {
                const totalAmount = (record.salesOrders ?? []).reduce(
                    (sum, item) =>
                        sum +
                        item.requestQty * Number(item.unitPrice),
                    0
                );

                return (
                    <Text strong>
                        {totalAmount.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </Text>
                );
            },
        },
        {
            title: "Order Status",
            dataIndex: "status",
            key: "status",
            render: (status: string) => {
                const colors: Record<string, string> = {
                    PENDING: "orange",
                    CONFIRMED: "green",
                    APPROVED: "green",
                    REJECTED: "red",
                    CANCELLED: "red",
                };

                return (
                    <Tag color={colors[status] ?? "blue"}>
                        {status}
                    </Tag>
                );
            },
        },
        {
            title: "Payment Status",
            dataIndex: "paymentStatus",
            key: "paymentStatus",
            render: (status: string) => {
                const colors: Record<string, string> = {
                    DUE: "red",
                    PAID: "green",
                    PARTIAL: "orange",
                };

                return (
                    <Tag color={colors[status] ?? "default"}>
                        {status}
                    </Tag>
                );
            },
        },
    ];

    return (
        <section className="mt-4 rounded-lg bg-white p-4 shadow-md">
            <Text strong className="mb-3 block text-lg">
                Sales Orders
            </Text>

            {isError && (
                <Alert
                    type="error"
                    showIcon
                    message="Could not load sales orders."
                    className="mb-3"
                />
            )}

            <Table<TSalesOrderRecord>
                rowKey="id"
                columns={columns}
                dataSource={orders}
                loading={isLoading || isFetching}
                pagination={{
                    current: page,
                    pageSize,
                    total,
                    showSizeChanger: true,
                    showTotal: (count) => `Total ${count} orders`,
                    onChange: (nextPage, nextPageSize) => {
                        setPage(nextPage);
                        setPageSize(nextPageSize);
                    },
                }}
                locale={{
                    emptyText: "No sales orders found.",
                }}
                scroll={{ x: 1000 }}
            />
        </section>
    );
};

export default SalesOrderTable;