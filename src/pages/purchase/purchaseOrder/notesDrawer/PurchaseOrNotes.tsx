import { useState } from "react";
import { Button, Input, message, Table, Tag } from "antd";
import { CheckOutlined, CloseOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import type { TNote } from "./note.type";
import { useLocalUser } from "../../../../hook/useLocalUser";
import { useCreateNoteMutation } from "../../../../redux/features/notes/notes.api";

type PurchaseOrNotesProps = {
    notes: TNote[];
    purchaseOrderInfoId: number;
    referenceNo: string;
};

export const PurchaseOrNotes = ({
    notes,
    purchaseOrderInfoId,
    referenceNo,
}: PurchaseOrNotesProps) => {
    const [reply, setReply] = useState("");
    const [hasApproved, setHasApproved] = useState(false);
    const { user, userId } = useLocalUser();
    const [createNote, { isLoading: isSubmitting }] = useCreateNoteMutation();
    const isMyApproved = Boolean(
        user?.role &&
        (hasApproved ||
            notes.some(
                (item) =>
                    item.status === "APPROVED" &&
                    item.user?.role === user.role,
            )),
    );
    const isApproved = Boolean(
        hasApproved &&
        ["ADMIN1", "ADMIN2"].every((role) =>
            notes.some(
                (item) =>
                    item.status === "APPROVED" &&
                    item.user?.role === role,
            ),
        ),
    );
    console.log(isApproved, "isApproved", notes)
    const columns: ColumnsType<TNote> = [
        {
            title: "Name",
            key: "name",
            width: 160,
            render: (_, item) => <div>
                <h6>{item.user?.name || "Unknown user"}</h6>
                <Tag color="green">{item.user.designation!.name || "Unknown"}</Tag>
            </div>,
        },
        {
            title: "Notes",
            dataIndex: "note",
            key: "note",
            render: (note: string) => (
                <span className="whitespace-pre-wrap break-words">{note || "—"}</span>
            ),
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            width: 120,
            render: (status: TNote["status"]) => (
                <Tag
                    color={
                        status === "APPROVED"
                            ? "green"
                            : status === "REJECTED"
                                ? "red"
                                : "orange"
                    }
                >
                    {status}
                </Tag>
            ),
        },
    ];

    const handleDecision = async (status: "APPROVED" | "REJECTED") => {
        const noteText = reply.trim();
        if (!noteText || !userId || isApproved || isMyApproved) {
            return;
        }
        try {
            const response = await createNote({
                purchaseOrderInfoId,
                referenceNo,
                userId,
                note: noteText,
                status,
                noteTime: new Date().toISOString(),
            }).unwrap();

            if (response.success === false) {
                message.error(response.message || "Could not submit the note.");
                return;
            }

            message.success(response.message || "Note submitted successfully.");
            setReply("");
            if (status === "APPROVED") {
                setHasApproved(true);
            }
        } catch (error: unknown) {
            const apiMessage =
                typeof error === "object" &&
                    error !== null &&
                    "data" in error &&
                    typeof error.data === "object" &&
                    error.data !== null &&
                    "message" in error.data &&
                    typeof error.data.message === "string"
                    ? error.data.message
                    : null;
            message.error(apiMessage || "Failed to submit your note. Please try again.");
        }
    };

    return (
        <section className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-base font-semibold text-slate-800">Notes</h3>
            <Table<TNote>
                columns={columns}
                dataSource={notes}
                rowKey="id"
                pagination={false}
                bordered
                size="small"
                scroll={{ x: 620, y: 380 }}
                locale={{ emptyText: "No notes yet." }}
            />

            <div className="mt-4 border-t border-slate-200 pt-4">
                {isApproved || isMyApproved ? (
                    <p className="m-0 text-center text-sm font-medium text-green-700">
                        Approved — replies are closed.
                    </p>
                ) : (
                    <>
                        <Input.TextArea
                            value={reply}
                            onChange={(event) => setReply(event.target.value)}
                            placeholder="Write a note..."
                            autoSize={{ minRows: 3, maxRows: 6 }}
                            maxLength={1000}
                            showCount
                            disabled={!user?.email || isSubmitting}
                        />
                        {!user?.email && (
                            <p className="mt-2 text-xs text-red-600">
                                Sign in to send a note.
                            </p>
                        )}
                        <div className="mt-3 flex justify-end gap-2">
                            <Button
                                danger
                                icon={<CloseOutlined />}
                                loading={isSubmitting}
                                disabled={!reply.trim() || !user?.email}
                                onClick={() => void handleDecision("REJECTED")}
                            >
                                Reject
                            </Button>
                            <Button
                                type="primary"
                                icon={<CheckOutlined />}
                                loading={isSubmitting}
                                disabled={!reply.trim() || !user?.email}
                                onClick={() => void handleDecision("APPROVED")}
                            >
                                Accept
                            </Button>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
};
