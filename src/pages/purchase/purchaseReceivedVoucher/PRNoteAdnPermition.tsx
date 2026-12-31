import { useState } from "react";
import { Button, Input, message, Table, Tag } from "antd";
import { CheckOutlined, CloseOutlined, SendOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import type { TNote } from "../purchaseOrder/notesDrawer/note.type";
import { useLocalUser } from "../../../hook/useLocalUser";
import { useCreateNoteMutation } from "../../../redux/features/notes/notes.api";
import { UserRole } from "../../../types/types";

interface PRNoteAdnPermitionProps {
    notes: TNote[];
    transactionInfoId: number;
    referenceNo: string;
    onSuccess?: () => void;
}

export function PRNoteAdnPermition({
    notes,
    transactionInfoId,
    referenceNo,
    onSuccess,
}: PRNoteAdnPermitionProps) {
    const [reply, setReply] = useState("");
    const [hasApproved, setHasApproved] = useState(false);
    const [hasRejected, setHasRejected] = useState(false);
    const { user, userId } = useLocalUser();
    const [createNote, { isLoading: isSubmitting }] = useCreateNoteMutation();

    const canReply =
        user?.role === UserRole.ADMIN1 || user?.role === UserRole.ADMIN2;

    const isMyApproved = Boolean(
        user?.role &&
        (hasApproved ||
            notes.some(
                (item) =>
                    item.status === "APPROVED" &&
                    item.user?.role === user.role,
            )),
    );

    const isMyRejected = Boolean(
        user?.role &&
        (hasRejected ||
            notes.some(
                (item) =>
                    item.status === "REJECTED" &&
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

    const columns: ColumnsType<TNote> = [
        {
            title: "Name",
            key: "name",
            width: 160,
            render: (_, item) => (
                <div>
                    <h6 className="m-0 font-semibold text-xs text-slate-800">
                        {item.user?.name || "Unknown user"}
                    </h6>
                    <Tag color="green" className="mt-1 text-[10px]">
                        {item.user?.designation?.name || item.user?.role || "Unknown"}
                    </Tag>
                </div>
            ),
        },
        {
            title: "Notes",
            dataIndex: "note",
            key: "note",
            render: (note: string) => (
                <span className="whitespace-pre-wrap break-words text-xs text-slate-700">
                    {note || "—"}
                </span>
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

    const handleDecision = async (status: "APPROVED" | "REJECTED" | "PENDING") => {
        const noteText = reply.trim();
        if (!canReply || !noteText || !userId || isApproved || isMyApproved || isMyRejected) {
            return;
        }
        try {
            const response = await createNote({
                transactionInfoId,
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
            } else if (status === "REJECTED") {
                setHasRejected(true);
            }
            onSuccess?.();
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
        <section className="rounded-lg border border-slate-200 bg-white p-4 print:hidden">
            <h3 className="text-xs font-semibold text-[#2d1849] uppercase tracking-wide mb-3">
                Notes & Approval ({notes.length})
            </h3>
            <Table<TNote>
                columns={columns}
                dataSource={notes}
                rowKey="id"
                pagination={false}
                bordered
                size="small"
                scroll={{ x: 560, y: 320 }}
                locale={{ emptyText: "No notes yet." }}
            />

            {canReply && (
                <div className="mt-4 border-t border-slate-200 pt-4">
                    {isApproved || isMyApproved || isMyRejected ? (
                        <p
                            className={`m-0 text-center text-sm font-medium ${
                                isApproved || isMyApproved ? "text-green-700" : "text-red-600"
                            }`}
                        >
                            {isApproved || isMyApproved
                                ? "Approved — replies are closed."
                                : "Rejected — replies are closed."}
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
                                    icon={<SendOutlined />}
                                    loading={isSubmitting}
                                    disabled={!reply.trim() || !user?.email}
                                    onClick={() => void handleDecision("PENDING")}
                                >
                                    Send
                                </Button>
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
            )}
        </section>
    );
}

export default PRNoteAdnPermition;
