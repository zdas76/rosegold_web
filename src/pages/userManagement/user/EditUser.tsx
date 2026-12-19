/* eslint-disable @typescript-eslint/no-explicit-any */
import { Alert, Form, Input, Button, Select, Spin } from "antd";
import { useEffect } from "react";
import { getResponse } from "../../../utils/getResponse";
import {
    useGetDesignationsQuery,
    useGetUserByIdQuery,
    useUpdateUserMutation,
} from "../../../redux/features/auth/authApi";
import { TDesignation, TStauffUser, UserRole } from "../../../types/types";

const EditUser = ({ userData, setOpenModal }: { userData: TStauffUser; setOpenModal: any }) => {
    const [form] = Form.useForm();
    const [updateUser, { isLoading }] = useUpdateUserMutation();
    const { data: userResponse, isFetching: isUserFetching, isError: isUserError } =
        useGetUserByIdQuery(userData.id ?? "", { skip: !userData.id });
    const { data: designations, isLoading: isDesignationsLoading } = useGetDesignationsQuery({});
    const designationOptions = designations?.data?.map((item: TDesignation) => ({
        label: item.name,
        value: item.id,
    })) || [];
    const fetchedUser = userResponse?.data as TStauffUser | undefined;

    useEffect(() => {
        if (!fetchedUser) return;
        form.setFieldsValue({
            name: fetchedUser.name,
            email: fetchedUser.email,
            phone: fetchedUser.phone,
            role: fetchedUser.role,
            designationId: fetchedUser.designation?.id ?? fetchedUser.designationId,
        });
    }, [form, fetchedUser]);

    const onFinish = async (values: {
        name?: string;
        email?: string;
        phone?: string;
        role?: TStauffUser["role"];
        designationId?: number;
    }) => {
        if (!userData.id) return;

        const response = await updateUser({
            data: values,
            id: userData.id,
        });

        const res = getResponse(response);
        if (res?.success) {
            form.resetFields();
            setOpenModal(false);
        }
    };

    if (isUserError) {
        return <Alert type="error" message="Unable to load user details." />;
    }

    return (
        <Spin spinning={isUserFetching}>
            <Form form={form} layout="vertical" onFinish={onFinish}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Form.Item label="Name" name="name" rules={[{ required: true, message: "Please enter your name" }]}>
                        <Input placeholder="Enter your name" />
                    </Form.Item>
                    <Form.Item label="Email" name="email">
                        <Input type="email" disabled placeholder="Enter your email" />
                    </Form.Item>
                </div>
                <div className="grid grid-cols-1 items-center md:grid-cols-2 gap-4">
                    <Form.Item label="Mobile Number" name="phone">
                        <Input placeholder="Enter your phone" />
                    </Form.Item>
                    <Form.Item
                        label="Role"
                        name="role"
                        rules={[{ required: true, message: "Please select a role" }]}
                    >
                        <Select
                            placeholder="Select role"
                            options={Object.values(UserRole).map((role) => ({ label: role, value: role }))}
                        />
                    </Form.Item>
                    <Form.Item
                        label="Designation"
                        name="designationId"
                        rules={[{ required: true, message: "Please select a designation" }]}
                    >
                        <Select
                            loading={isDesignationsLoading}
                            placeholder="Select designation"
                            options={designationOptions}
                        />
                    </Form.Item>
                </div>
                <Form.Item>
                    <Button type="primary" htmlType="submit" loading={isLoading || isUserFetching}>
                        {isLoading ? "Submitting..." : "Submit"}
                    </Button>
                </Form.Item>
            </Form>
        </Spin>
    )
}

export default EditUser