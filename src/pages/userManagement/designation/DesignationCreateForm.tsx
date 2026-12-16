import { Button, Form, Input } from "antd";
import { useAddDesignationMutation } from "../../../redux/features/auth/authApi";
import { TDesignation } from "../../../types/types";
import { getResponse } from "../../../utils/getResponse";

type TDesignationInput = Omit<TDesignation, "id" | "createdAt" | "updatedAt">;

const DesignationCreateForm = ({ setIsModalOpen }: { setIsModalOpen: (open: boolean) => void }) => {
    const [form] = Form.useForm<TDesignationInput>();
    const [addDesignation, { isLoading }] = useAddDesignationMutation();

    const onFinish = async (values: TDesignationInput) => {
        const response = await addDesignation(values);
        const result = getResponse(response);
        if (result?.success) {
            form.resetFields();
            setIsModalOpen(false);
        }
    };

    return (
        <Form form={form} layout="vertical" onFinish={onFinish}>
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
                <Button type="primary" htmlType="submit" loading={isLoading} block>
                    {isLoading ? "Submitting..." : "Submit"}
                </Button>
            </Form.Item>
        </Form>
    );
};

export default DesignationCreateForm;
