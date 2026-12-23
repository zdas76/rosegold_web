import { useState } from "react";
import { Button, DatePicker, Divider, Form, InputNumber, Select, Table, message } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import CommonModal from "../../../components/modals/CommonModal";
import { useGetPartiesQuery } from "../../../redux/features/auth/authApi";
import { useLocalUser } from "../../../hook/useLocalUser";
import { useGetProductsQuery } from "../../../redux/features/product/product.api";
import {
    useCreateSalesOrderMutation,
    type TSalesOrderProduct,
} from "../../../redux/features/journal/journal.api";
import SalesOrderTable from "./components/SalesOrderTable";
import type { TParty, TProduct } from "../../../types/types";

type TSalesOrderFormValues = {
    dealerId: number;
    orderDate: Dayjs;
};

type TSalesOrderItemFormValues = TSalesOrderProduct;
type TSalesOrderProductItem = TSalesOrderItemFormValues & {
    key: string;
    productName: string;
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

    return "Failed to create sales order. Please try again.";
};

const SoOrderGenerate = () => {
    const [form] = Form.useForm<TSalesOrderFormValues>();
    const [itemForm] = Form.useForm<TSalesOrderItemFormValues>();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [items, setItems] = useState<TSalesOrderProductItem[]>([]);
    const { userId } = useLocalUser();
    const { data: party, isLoading: isDealersLoading } = useGetPartiesQuery({
        partyType: "DEALER",
    });
    const { data: productsResponse, isLoading: isProductsLoading } =
        useGetProductsQuery({});
    const [createSalesOrder, { isLoading: isSubmitting }] =
        useCreateSalesOrderMutation();
    const selectedProductId = Form.useWatch("productId", itemForm);

    const selectedProduct = productsResponse?.data?.find(
        (product: TProduct) => product.id === selectedProductId
    );
    const minimumUnitPrice = Number(
        selectedProduct?.minimumSalePrice ?? 0
    );

    const setModalVisibility = (open: boolean) => {
        setIsModalOpen(open);
        if (!open) {
            form.resetFields();
            itemForm.resetFields();
            setItems([]);
        }
    };

    const handleAddItem = (values: TSalesOrderItemFormValues) => {
        const product = products.find((item) => item.id === values.productId);
        if (!product) {
            message.error("Please select a valid product.");
            return;
        }

        setItems((currentItems) => [
            ...currentItems,
            {
                ...values,
                key: `${values.productId}-${Date.now()}-${currentItems.length}`,
                productName: product.name,
            },
        ]);
        itemForm.resetFields();
    };

    const onFinish = async (values: TSalesOrderFormValues) => {
        if (!userId) {
            message.error("Could not identify the signed-in user.");
            return;
        }

        if (!items.length) {
            message.error("Please add at least one product.");
            return;
        }

        try {
            const response = await createSalesOrder({
                partyId: values.dealerId,
                orderDate: values.orderDate.format("YYYY-MM-DD"),
                orderCreatedBy: userId,
                products: items.map((item) => ({
                    productId: item.productId,
                    requestQty: Number(item.requestQty),
                    unitPrice: Number(item.unitPrice),
                })),
            }).unwrap();

            if (response.success === false) {
                message.error(response.message || "Could not create sales order.");
                return;
            }

            message.success(response.message || "Sales order created successfully.");
            setModalVisibility(false);
        } catch (error: unknown) {
            message.error(getApiErrorMessage(error));
        }
    };

    const dealers: TParty[] = party?.data ?? [];
    const products: TProduct[] = productsResponse?.data ?? [];

    return (
        <div>
            <div className="flex items-center justify-between">
                <div className="rounded-lg bg-white px-4 py-2">
                    <h1 className="m-0 text-lg font-bold md:text-xl">Sales Order</h1>
                </div>
                <CommonModal
                    title="Create Sales Order"
                    btnClass="px-4 bg-slate-800 text-white py-2"
                    btnText="Create"
                    isModalOpen={isModalOpen}
                    setIsModalOpen={setModalVisibility}
                    modalWidth="800px">
                    <Form
                        form={form}
                        layout="vertical"
                        onFinish={onFinish}
                        initialValues={{ orderDate: dayjs() }}>
                        <div className="grid grid-cols-1 gap-x-4 rounded bg-white p-2 sm:grid-cols-2">
                            <Form.Item
                                name="dealerId"
                                label="Dealer"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please select a dealer.",
                                    },
                                ]}>
                                <Select
                                    showSearch
                                    optionFilterProp="label"
                                    placeholder="Select dealer"
                                    loading={isDealersLoading}
                                    options={dealers.map((dealer) => ({
                                        value: dealer.id,
                                        label: dealer.name,
                                    }))}
                                />
                            </Form.Item>
                            <Form.Item
                                name="orderDate"
                                label="Order Date"
                                rules={[{ required: true, message: "Please select an order date." }]}
                            >
                                <DatePicker className="w-full" />
                            </Form.Item>
                        </div>
                    </Form>
                    <div className="rounded-lg bg-white p-3 shadow-md">
                        <Divider orientation="left" className="!mt-1">
                            Product Items
                        </Divider>
                        <Form
                            form={itemForm}
                            layout="vertical"
                            onFinish={handleAddItem}
                            initialValues={{ requestQty: 1 }}
                        >
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                                <Form.Item
                                    name="productId"
                                    label="Product"
                                    rules={[{ required: true, message: "Please select a product." }]}
                                >
                                    <Select
                                        showSearch
                                        optionFilterProp="label"
                                        placeholder="Select product"
                                        loading={isProductsLoading}
                                        options={products.map((product) => ({
                                            value: product.id,
                                            label: product.name,
                                        }))}
                                    />
                                </Form.Item>
                                <Form.Item
                                    name="requestQty"
                                    label="Quantity"
                                    rules={[{ required: true, message: "Please enter quantity." }]}
                                >
                                    <InputNumber
                                        className="!w-full"
                                        min={0.01}
                                        step="any"
                                        placeholder="Quantity"
                                    />
                                </Form.Item>
                                <Form.Item
                                    name="unitPrice"
                                    label="Unit Price"
                                    dependencies={["productId"]}
                                    help={selectedProduct ? `Minimum: ${minimumUnitPrice}` : undefined}
                                    rules={[
                                        { required: true, message: "Please enter unit price." },
                                        {
                                            validator: (_, value: number | undefined) => {
                                                if (value == null || !selectedProduct || value >= minimumUnitPrice) {
                                                    return Promise.resolve();
                                                }
                                                return Promise.reject(
                                                    new Error(`Unit price must be at least ${minimumUnitPrice}.`)
                                                );
                                            },
                                        },
                                    ]}
                                >
                                    <InputNumber
                                        className="!w-full"
                                        min={minimumUnitPrice}
                                        step="any"
                                        placeholder="Unit price"
                                    />
                                </Form.Item>
                                <Form.Item label=" ">
                                    <Button
                                        className="w-full"
                                        type="primary"
                                        htmlType="submit"
                                        icon={<PlusOutlined />}
                                    >
                                        Add
                                    </Button>
                                </Form.Item>
                            </div>
                        </Form>
                        <Table<TSalesOrderProductItem>
                            className="mt-2"
                            dataSource={items}
                            rowKey="key"
                            pagination={false}
                            locale={{ emptyText: "No products added yet." }}
                            columns={[
                                { title: "Product", dataIndex: "productName" },
                                { title: "Quantity", dataIndex: "requestQty" },
                                {
                                    title: "Unit Price",
                                    dataIndex: "unitPrice",
                                    render: (price: number) => price.toFixed(2),
                                },
                                {
                                    title: "Amount",
                                    render: (_, item) => (item.requestQty * item.unitPrice).toFixed(2),
                                },
                                {
                                    title: "Action",
                                    render: (_, item) => (
                                        <Button
                                            type="link"
                                            danger
                                            aria-label={`Remove ${item.productName}`}
                                            icon={<DeleteOutlined />}
                                            onClick={() =>
                                                setItems((currentItems) =>
                                                    currentItems.filter(({ key }) => key !== item.key)
                                                )
                                            }
                                        />
                                    ),
                                },
                            ]}
                        />
                    </div>
                    <div className="mt-4">
                        <Button
                            type="primary"
                            loading={isSubmitting}
                            onClick={() => form.submit()}
                        >
                            {isSubmitting ? "Submitting..." : "Submit"}
                        </Button>
                    </div>
                </CommonModal>
            </div>
            <SalesOrderTable />
        </div>
    );
};

export default SoOrderGenerate;
