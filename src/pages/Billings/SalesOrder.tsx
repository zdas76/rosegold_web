/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import {
    Alert,
    Select,
    Table,
    Tag,
    Tooltip,
    Typography,
    Space,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import {
    TSalesOrderRecord,
    useGetSalesOrdersQuery,
} from "../../redux/features/journal/journal.api";

const { Text } = Typography;

const SalesOrder = () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const { data, isLoading, isFetching, isError } =
        useGetSalesOrdersQuery({
            page,
            limit: pageSize,
        });

    const orders: any = data?.data ?? [];
    const total = data?.data?.meta?.total;

    const columns: ColumnsType<any> = [
        {
            title: "Order Date",
            dataIndex: "date",
            key: "date",
            render: (date: string) =>
                dayjs(date).format("DD-MMM-YY"),
        },
        {
            title: "Voucher No",
            dataIndex: "voucherNo",
            key: "voucherNo",
        },
        {
            title: "Dealer",
            key: "dealer",
            render: (_, record) => (
                <Text strong>
                    {record.party?.name ?? "—"}
                </Text>
            ),
        },
        {
            title: "Products",
            key: "products",
            render: (_, record) => {
                return (
                    <Tooltip
                        title={
                            <Table
                                size="small"
                                pagination={false}
                                rowKey="id"
                                dataSource={record.salesOrders ?? []}
                                columns={[
                                    {
                                        title: "name",
                                        dataIndex: "product",
                                        key: "product",
                                        render: (record) => <span>{record.name}</span>
                                    },
                                    {
                                        title: "Qty",
                                        key: "requestQty",
                                        dataIndex: "requestQty"
                                    },
                                    {
                                        title: "Price",
                                        dataIndex: "unitPrice",
                                        key: "unitPrice",
                                        render: (price: string) =>
                                            Number(price).toFixed(2),
                                    },

                                ]}
                            />
                        }
                        color="white"
                        placement="left"
                    >
                        <Tag color="blue" className="cursor-pointer">
                            Items: <b>{record.salesOrders?.length ?? 0}</b>
                        </Tag>
                    </Tooltip>
                );
            },
        },
        {
            title: "Total Amount",
            key: "totalAmount",
            align: "right",
            render: (_, record) => {
                const amount = record.salesOrders?.reduce(
                    (sum: number, item: any) =>
                        sum +
                        Number(item.requestQty || 0) *
                        Number(item.unitPrice || 0),
                    0
                ) ?? 0;

                return (
                    <Text strong>
                        {amount.toFixed(2)}
                    </Text>
                );
            },
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            render: (status: string) => (
                <Tag color={status === "CONFIRMED" ? "green" : "orange"}>
                    {status}
                </Tag>
            ),
        },
        {
            title: "Action",
            key: "action",
            render: (_, record) => (
                <Select
                    defaultValue={record.status}
                    style={{ width: 140 }}
                    options={[
                        { label: "CONFIRMED", value: "CONFIRMED" },
                        { label: "CANCEL", value: "CANCEL" },
                    ]}
                    onChange={(value) => {
                        console.log("Order ID:", record.id);
                        console.log("New Status:", value);
                    }}
                />
            ),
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

            <Table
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
            />
        </section>
    );
};

export default SalesOrder;