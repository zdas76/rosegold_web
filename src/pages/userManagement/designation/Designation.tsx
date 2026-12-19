/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Button, Table } from "antd";
import Column from "antd/es/table/Column";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import Swal from "sweetalert2";
import CommonModal from "../../../components/modals/CommonModal";
import {
    useDeleteDesignationMutation,
    useGetDesignationsQuery,
} from "../../../redux/features/auth/authApi";
import { TDesignation } from "../../../types/types";
import { getResponse } from "../../../utils/getResponse";
import DesignationCreateForm from "./DesignationCreateForm";
import EditDesignation from "./EditDesignation";

const Designation = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editDesignationData, setEditDesignationData] = useState<TDesignation | null>(null);
    const { data, isLoading, isFetching } = useGetDesignationsQuery({});
    const [deleteDesignation] = useDeleteDesignationMutation();

    const tableData = data?.data?.map((item: TDesignation, idx: number) => ({
        ...item,
        key: idx + 1,
    }));

    const handleDelete = (id: number) => {
        Swal.fire({
            title: "Are you sure?",
            text: "You won't be able to revert this!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#C58D2F",
            cancelButtonColor: "#d33",
            confirmButtonText: "Yes, delete it!",
        }).then(async (result) => {
            if (result.isConfirmed) {
                const response = await deleteDesignation(id);
                getResponse(response);
            }
        });
    };

    return (
        <div>
            <div className="flex items-center justify-between">
                <div className="bg-white rounded-lg px-4 py-2">
                    <h1 className="font-bold text-lg md:text-xl m-0">Designation</h1>
                </div>
                <CommonModal
                    title="Add Designation"
                    btnClass="px-4 bg-slate-800 text-white py-2"
                    isModalOpen={isModalOpen}
                    btnText={
                        <span className="text-xs flex items-center gap-2">
                            <FaPlus size={10} />
                            Add Designation
                        </span>
                    }
                    setIsModalOpen={setIsModalOpen}
                >
                    <DesignationCreateForm setIsModalOpen={setIsModalOpen} />
                </CommonModal>
            </div>
            <div className="mt-4 bg-white p-4 rounded-md shadow pb-1">
                <Table dataSource={tableData} loading={isFetching || isLoading} size="small">
                    <Column title="No" dataIndex="key" key="key" width={60} />
                    <Column title="Name" dataIndex="name" key="name" />
                    <Column title="Qualification" dataIndex="qualification" key="qualification" />
                    <Column title="Responsibility" dataIndex="responsibility" key="responsibility" />
                    <Column
                        title="Created At"
                        dataIndex="createdAt"
                        key="createdAt"
                        render={(createdAt?: string) => createdAt ? new Date(createdAt).toLocaleString() : "-"}
                    />
                    <Column
                        title="Action"
                        render={(item: TDesignation) => (
                            <div className="space-x-2 text-lg flex gap-2 items-center">
                                <CommonModal
                                    btnText={<span className="flex gap-1 items-center"><FaEdit /> <small>Edit</small></span>}
                                    isModalOpen={editDesignationData?.id === item.id}
                                    setIsModalOpen={(state: any) => setEditDesignationData(state ? item : null)}
                                    title="Edit Designation"
                                >
                                    {editDesignationData && (
                                        <EditDesignation
                                            designationData={editDesignationData}
                                            setOpenModal={setEditDesignationData}
                                        />
                                    )}
                                </CommonModal>
                                {/* <Button
                                    onClick={() => handleDelete(item.id)}
                                    className="hover:text-red-500 cursor-pointer flex gap-2 items-center border px-1"
                                >
                                    <FaTrash />
                                    Delete
                                </Button> */}
                            </div>
                        )}
                    />
                </Table>
            </div>
        </div>
    );
};

export default Designation;
