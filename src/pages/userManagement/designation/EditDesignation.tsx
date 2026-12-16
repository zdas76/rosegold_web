import { Button, Form, Input } from "antd";
import { Dispatch, SetStateAction } from "react";
import { useUpdateDesignationMutation } from "../../../redux/features/auth/authApi";
import { TDesignation } from "../../../types/types";
import { getResponse } from "../../../utils/getResponse";

type TDesignationInput = Omit<TDesignation, "id" | "createdAt" | "updatedAt">;

const EditDesignation = ({
    designationData,
    setOpenModal,
}: {
    designationData: TDesignation;
    setOpenModal: Dispatch<SetStateAction<TDesignation | null>>;
}) => {
    const [form] = Form.useForm<TDesignationInput>();
    const [updateDesignation, { isLoading }] = useUpdateDesignationMutation();

    const onFinish = async (values: TDesignationInput) => {
        const response = await updateDesignation({ data: values, id: designationData.id });
        const result = getResponse(response);
        if (result?.success) {
            form.resetFields();
            setOpenModal(null);
        }
    };

    return (
        <Form
            form={form}
            layout="vertical"
            initialValues={{
                name: designationData.name,
                qualification: designationData.qualification ?? "",
                responsibility: designationData.responsibility ?? "",
            }}
            onFinish={onFinish}
        >
            <Form.Item
                label="Name"
                name="name"
                rules={[{ required: true, message: "Please enter designation name" }]}
            >
                <Input maxLength={50} placeholder="Enter designation name" />
            </Form.Item>
            <Form.Item label="Qualification" name="qualification">
                <Input.TextArea maxLength={500} rows={3} placeholder="Enter qualification" />
            </Form.Item>
            <Form.Item label="Responsibility" name="responsibility">
                <Input.TextArea maxLength={500} rows={3} placeholder="Enter responsibility" />
            </Form.Item>
            <Form.Item>
                <Button type="primary" htmlType="submit" loading={isLoading}>
                    {isLoading ? "Submitting..." : "Submit"}
                </Button>
            </Form.Item>
        </Form>
    );
};

export default EditDesignation;
