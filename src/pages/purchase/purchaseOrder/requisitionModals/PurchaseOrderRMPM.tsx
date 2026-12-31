/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState, useMemo } from "react";
import { Form, Input, Button, Select, DatePicker, Table, InputNumber, Modal } from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { TParty } from "../../../../types/types";
import { useGetPartiesQuery } from "../../../../redux/features/auth/authApi";
import { useAddPurchaseOrderMutation } from "../../../../redux/features/journal/journal.api";
import { getResponse } from "../../../../utils/getResponse";
import PostSubmitModal from "../../../../components/shared/PostSubmitModal";
import Loading from "../../../../components/shared/Loading";
import { useAppDispatch, useAppSelector } from "../../../../redux/hooks";
import {
    addPurchaseOrderRMItem,
    removePurchaseOrderRMItem,
    clearPurchaseOrderRMItems,
} from "../../../../redux/features/purchaseOrder/purchaseOrderRMSlice";
import { ItemType } from "../purchase.const";
import { useGetInventoryItem } from "../../../../hook/useGetInventoryItem";
import NumericInput from "../../../../components/shared/InputNumber";
import useLocalUser from "../../../../hook/useLocalUser";

const requisitionTypeByItemType = {
    raw_materials: "RAW",
    product: "PRODUCT",
    packing_materials: "PACKING",
} as const;

interface Props {
    open: boolean;
    onClose: () => void;
}
const PurchaseOrderRMModal: React.FC<Props> = ({ open, onClose }) => {
    const [isPostSubmitOpen, setIsPostSubmitOpen] = useState(false);
    const dispatch = useAppDispatch();
    const items = useAppSelector((state) => state.purchaseOrderRM.items)
    const reversed = items ? [...items].reverse() : [];
    const [itemForm] = Form.useForm();
    const [form] = Form.useForm();
    const watchedItemType = Form.useWatch("itemType", form);
    const watchedItemId = Form.useWatch("itemId", itemForm);
    const { user } = useLocalUser()

    useEffect(() => {
        if (open) {
            form.setFieldsValue({ date: dayjs() });
        }
    }, [open, form]);
    const [addPurchaseOrder, { isLoading: isSubmitting }] = useAddPurchaseOrderMutation();
    const { data: party, isLoading: isPartiesLoading } = useGetPartiesQuery({});
    const {
        rawMaterialOptions,
        packingMaterialOptions,
        productOptions,
        isLoading: isItemsLoading,
    } = useGetInventoryItem();
    const partyData = party?.data?.map((item: TParty) => {
        if (item?.partyType === "SUPPLIER") {
            return { key: item?.id, label: item?.name, value: item?.id };
        }
    }).filter(Boolean);
    const addedItemIds = useMemo(() => {
        return {
            raw: new Set(items.map((item: any) => item.rawId).filter(Boolean)),
            packing: new Set(items.map((item: any) => item.packingMaterialId).filter(Boolean)),
            product: new Set(items.map((item: any) => item.productId).filter(Boolean)),
        };
    }, [items]);
    const selectedItemOptions = watchedItemType === "raw_materials"
        ? rawMaterialOptions
        : watchedItemType === "packing_materials"
            ? packingMaterialOptions
            : watchedItemType === "product"
                ? productOptions
                : [];
    const selectedItem = selectedItemOptions.find((item: any) => item.value === watchedItemId);
    const selectedUnitName = selectedItem?.unitName || "";
    const itemOptions = useMemo(() => {
        if (!watchedItemType) return [];
        if (watchedItemType === "raw_materials") {
            return rawMaterialOptions.map((item: any) => ({
                ...item,
                disabled: addedItemIds.raw.has(item.value),
            }));
        }
        if (watchedItemType === "packing_materials") {
            return packingMaterialOptions.map((item: any) => ({
                ...item,
                disabled: addedItemIds.packing.has(item.value),
            }));
        }
        return productOptions.map((item: any) => ({
            ...item,
            disabled: addedItemIds.product.has(item.value),
        }));
    }, [watchedItemType, rawMaterialOptions, packingMaterialOptions, productOptions, addedItemIds]);
    const handleAddItem = () => {
        itemForm.validateFields().then((values) => {
            const itemType = form.getFieldValue("itemType");
            if (!itemType) return;
            const itemIdField = itemType === "raw_materials"
                ? { rawId: values.itemId }
                : itemType === "packing_materials"
                    ? { packingMaterialId: values.itemId }
                    : { productId: values.itemId };

            dispatch(addPurchaseOrderRMItem({
                key: Date.now(),
                ...itemIdField,
                itemName: selectedItem?.label || "",
                quantity: values.quantity,
                unit: selectedItem?.unitName || "",
                itemType
            }));
            itemForm.resetFields();
        });
    };
    const removeItem = (key: number | undefined) => {
        if (key !== undefined) dispatch(removePurchaseOrderRMItem(key));
    };
    const handleSubmit = async (values: any) => {
        const { itemType, ...orderValues } = values;
        const data = {
            userId: user.id,
            ...orderValues,
            requisitionType: requisitionTypeByItemType[itemType as keyof typeof requisitionTypeByItemType],
            requisitionInventoryItems: items.map(({ quantity, rawId, packingMaterialId, productId }) => ({
                quantity,
                ...(rawId != null && { rawId }),
                ...(packingMaterialId != null && { packingMaterialId }),
                ...(productId != null && { productId }),
            })),
        };
        const res = await addPurchaseOrder(data);
        const result = getResponse(res);
        if (result?.success) {
            setIsPostSubmitOpen(true);
            form.resetFields();
            itemForm.resetFields();
            dispatch(clearPurchaseOrderRMItems());
            onClose();
        }
    };
    const handleNewVoucher = () => {
        form.resetFields();
        itemForm.resetFields();
        dispatch(clearPurchaseOrderRMItems());
        setIsPostSubmitOpen(false);
        onClose();
    };
    const handleClose = () => {
        form.resetFields();
        itemForm.resetFields();
        dispatch(clearPurchaseOrderRMItems());
        onClose();
    };


    return (
        <>
            <Modal
                title="Requisition Order Create"
                open={open}
                onCancel={handleClose}
                footer={null}
                width={1000}
                centered>
                {isPartiesLoading || isItemsLoading ? (
                    <Loading tip="Loading..." />
                ) : (
                    <Form
                        size="middle"
                        form={form}
                        layout="vertical"
                        onFinish={handleSubmit}
                        initialValues={{
                            date: dayjs(),
                        }}>
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 border px-2 border-gray-200 rounded-md mb-2">
                            <Form.Item name="itemType" label="Select type" rules={[{ required: true, message: "Required" }]}>
                                <Select
                                    placeholder="Select Type"
                                    options={ItemType}
                                    disabled={items.length > 0}
                                    onChange={() => itemForm.setFieldValue("itemId", undefined)}
                                />
                            </Form.Item>
                            <Form.Item name="partyId" label="Select Supplier" rules={[{ required: true, message: "Please select a party" }]}>
                                <Select
                                    showSearch
                                    style={{ width: "100%" }}
                                    placeholder="Select Name"
                                    options={partyData}
                                    filterOption={(input, option) =>
                                        (option?.label ?? "").toString().toLowerCase().includes(input.toLowerCase())
                                    }
                                />
                            </Form.Item>
                            <Form.Item label="Date" name="date" rules={[{ required: true, message: "Select a date" }]}>
                                <DatePicker className="w-full" />
                            </Form.Item>
                        </div>
                        <div className="shadow px-2 border border-gray-200 rounded-lg requisitionTable">
                            {/* <h3 className="text-lg font-semibold mb-1">Items</h3> */}
                            <Form
                                component="div"
                                form={itemForm}
                                layout="vertical"
                                className="mb-3">
                                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                    <Form.Item name="itemId" label={ItemType.find((type) => type.value === watchedItemType)?.label || "Item"} rules={[{ required: true, message: "Required" }]}>
                                        <Select
                                            showSearch
                                            disabled={!watchedItemType}
                                            placeholder="Select Name"
                                            options={itemOptions}
                                            filterOption={(input, option) =>
                                                (option?.label ?? "").toString().toLowerCase().includes(input.toLowerCase())
                                            }
                                        />
                                    </Form.Item>
                                    <Form.Item
                                        name="quantity"
                                        label="Qty"
                                        rules={[{ required: true, message: "Required" }]}
                                    >
                                        <NumericInput addonAfter={<span>{selectedUnitName || "Unit"}</span>} />
                                    </Form.Item>
                                    <Form.Item label=" ">
                                        <Button disabled={!watchedItemType} onClick={handleAddItem} icon={<PlusOutlined />} style={{ fontSize: "12px", background: "#2d1849", color: "white", width: "100%" }}>
                                            Add
                                        </Button>
                                    </Form.Item>
                                </div>
                            </Form>
                            {items.length > 0 && (
                                <Table
                                    dataSource={reversed}
                                    className="mb-0 itemsTable"
                                    size="small"
                                    rowKey="key"
                                    columns={[
                                        { title: "Item Name", dataIndex: "itemName" },
                                        {
                                            title: "Quantity",
                                            dataIndex: "quantity",
                                            render: (qty: any, record: any) =>
                                                `${qty} ${record.unit || ""}`.trim(),
                                        },
                                        {
                                            title: "Actions",
                                            render: (_, record) => (
                                                <Button
                                                    type="link"
                                                    icon={<DeleteOutlined />}
                                                    onClick={() => removeItem(record.key)}
                                                    danger
                                                />
                                            ),
                                        },
                                    ]}
                                    pagination={{
                                        pageSize: 6,
                                        showSizeChanger: false,
                                        size: "small",
                                    }}
                                />
                            )}
                            <Form.Item name="note" className="w-full" label="Write Note">
                                <Input.TextArea placeholder="Write Comment..." rows={2} style={{ margin: 0 }} />
                            </Form.Item>
                        </div>

                        <div className="flex justify-end items-center mt-4">
                            <Button type="primary" htmlType="submit" loading={isSubmitting} style={{ background: "black", color: "white" }}>
                                {isSubmitting ? "Submitting..." : "Submit"}
                            </Button>
                        </div>

                    </Form>
                )}
            </Modal>
            {/* <PostSubmitModal isOpen={isPostSubmitOpen} onClose={() => setIsPostSubmitOpen(false)} onNewVoucher={handleNewVoucher} /> */}
        </>
    );
};

export default PurchaseOrderRMModal;
