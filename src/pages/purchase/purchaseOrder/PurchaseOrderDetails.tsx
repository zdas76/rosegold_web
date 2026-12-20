/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { useParams, useNavigate } from "react-router";
import { Button, Descriptions, Table, Tag } from "antd";
import { ArrowLeftOutlined, ReloadOutlined } from "@ant-design/icons";
import {
    useGetPurchaseOrderByIdQuery,
} from "../../../redux/features/journal/journal.api";
import Loading from "../../../components/shared/Loading";
import NotesDrawer from "./notesDrawer/NotesDrawer";
import { TNote } from "./notesDrawer/note.type";
import { PurchaseOrNotes } from "./notesDrawer/PurchaseOrNotes";

const PurchaseOrderDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { data: orderResponse, isLoading, isFetching, refetch } = useGetPurchaseOrderByIdQuery(
        Number(id),
        { pollingInterval: 10000, skipPollingIfUnfocused: true }
    );

    const order = orderResponse?.data;
    const notes: TNote[] = order?.notes || [];
    if (isLoading && !orderResponse) {
        return <Loading tip="Loading Purchase Order..." />;
    }

    if (!order) {
        return <div className="text-center py-10 text-gray-500">Order not found</div>;
    }

    const items = order.purchaseOrder || [];
    const grandTotal = items.reduce((sum: number, item: any) => sum + (item.amount || 0), 0);

    const columns = [
        {
            title: "#",
            key: "index",
            width: 50,
            render: (_: any, __: any, index: number) => index + 1,
        },
        {
            title: "Item name",
            key: "raWMaterial",
            render: (_: any, record: any) =>
                record?.raWMaterial?.name ||
                record?.product?.name ||
                record?.packingMaterial?.name
        },
        {
            title: "Quantity",
            dataIndex: "quantity",
            key: "quantity",
            width: 120,
            render: (value: number) => value?.toFixed(2) || "0.00",
        },
        {
            title: "Unit Price",
            dataIndex: "unitPrice",
            key: "unitPrice",
            width: 120,
            render: (value: number) => value?.toFixed(2) || "0.00",
        },
        {
            title: "Amount",
            dataIndex: "amount",
            key: "amount",
            width: 120,
            render: (value: number) => <b>{value?.toFixed(2) || "0.00"}</b>,
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            width: 100,
            render: (status: string) => (
                <Tag color={status === "APPROVED" ? "green" : status === "PENDING" ? "orange" : "blue"}>
                    {status || "PENDING"}
                </Tag>
            ),
        },
    ];

    return (
        <div className="p-1">
            {/* <NotesDrawer orderId={order.id} orderNo={order.orderNo} notes={notes} /> */}

            <div className="flex items-center gap-3 mb-4">
                <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} />
                <h2 className="text-xl font-bold m-0">Purchase Requisition Order Details</h2>
                <div className="ml-auto flex gap-2">
                    <Button
                        icon={<ReloadOutlined spin={isFetching} />}
                        onClick={() => refetch()}
                        title="Refresh"
                    />
                </div>
            </div>

            <div className="bg-white rounded-lg p-4 shadow mb-4">
                <Descriptions bordered column={{ xs: 1, sm: 2, md: 3 }} size="small">
                    <Descriptions.Item label="Order No">
                        <b>{order.orderNo}</b>
                    </Descriptions.Item>
                    <Descriptions.Item label="Date">
                        {new Date(order.date).toLocaleDateString()}
                    </Descriptions.Item>
                    <Descriptions.Item label="Status">
                        <Tag color={order.status === "APPROVED" ? "green" : order.status === "PENDING" ? "orange" : "blue"}>
                            {order.status || "PENDING"}
                        </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="Supplier">
                        {order.party?.name || "-"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Contact">
                        {order.party?.contactNo || "-"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Address">
                        {order.party?.address || "-"}
                    </Descriptions.Item>
                </Descriptions>
            </div>

            <div className="bg-white rounded-lg p-4 shadow">
                <h3 className="font-semibold mb-3">Order Items</h3>
                <Table

                    dataSource={items}
                    columns={columns}
                    rowKey="id"
                    pagination={false}
                    bordered
                    size="small"
                    locale={{
                        emptyText: "Requisition not accepted.",
                    }}
                />
                <div className="flex justify-end mt-3">
                    <div className="text-right">
                        <p className="text-lg font-bold">
                            Grand Total: {grandTotal.toLocaleString()} ৳
                        </p>
                    </div>
                </div>
                <PurchaseOrNotes
                    notes={notes}
                    purchaseOrderInfoId={order.id}
                    referenceNo={order.orderNo}
                />
            </div>


        </div>
    );
};

export default PurchaseOrderDetails;
