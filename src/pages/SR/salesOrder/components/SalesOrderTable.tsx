import { useState } from "react";
import { Alert, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import {
    useGetSalesOrdersQuery,
    type TSalesOrderRecord,
} from "../../../../redux/features/journal/journal.api";

const { Text } = Typography;

const SalesOrderTable = () => {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const { data, isLoading, isFetching, isError } = useGetSalesOrdersQuery({
        page,
        limit: pageSize,
    });

    const orders = data?.data.data ?? [];
    const total = data?.data.meta.total ?? 0;

    const columns: ColumnsType<TSalesOrderRecord> = [
        {
            title: "Order Date",
            dataIndex: "orderDate",
            key: "orderDate",
            render: (date: string) => dayjs(date).format("DD-MMM-YYYY"),
        },
        {
            title: "Product",
            key: "product",
            render: (_, record) => record.product?.name ?? "—",
        },
        {
            title: "Dealer",
            key: "dealer",
            render: (_, record) => record.transactionInfo?.party?.name ?? "—",
        },
        {
            title: "Request Qty",
            dataIndex: "requestQty",
            key: "requestQty",
            align: "right",
        },
        {
            title: "Unit Price",
            dataIndex: "unitPrice",
            key: "unitPrice",
            align: "right",
            render: (price: string | number) => Number(price).toFixed(2),
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            render: (status: string) => {
                const color =
                    status === "PENDING"
                        ? "orange"
                        : status === "APPROVED" || status === "CONFIRMED"
                          ? "green"
                          : status === "REJECTED" || status === "CANCELLED"
                            ? "red"
                            : "blue";
                return <Tag color={color}>{status}</Tag>;
            },
        },
        {
            title: "Created By",
            key: "createdBy",
            render: (_, record) => record.user?.name ?? "—",
        },
    ];

    return (
        <section className="mt-4 rounded-lg bg-white p-4 shadow-md">
            <Text strong className="mb-3 block text-lg">
                Sales Orders
            </Text>
            {isError ? (
                <Alert
                    type="error"
                    showIcon
                    message="Could not load sales orders."
                    className="mb-3"
                />
            ) : null}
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
                locale={{ emptyText: "No sales orders found." }}
                scroll={{ x: 900 }}
            />
        </section>
    );
};

export default SalesOrderTable;
