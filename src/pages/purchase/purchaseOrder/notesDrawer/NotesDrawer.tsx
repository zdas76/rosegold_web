import { useState } from "react";
import { Badge, Button, Drawer, Input, message, Tag } from "antd";
import {
    CheckOutlined,
    CloseOutlined,
    MessageOutlined,
} from "@ant-design/icons";
import { useLocalUser } from "../../../../hook/useLocalUser";
import { useCreateNoteMutation } from "../../../../redux/features/notes/notes.api";

type PurchaseOrderNote = {
    id: number | string;
    note?: string;
    status?: string;
    noteTime?: string;
    createdAt?: string;
    user?: {
        id?: string;
        name?: string;
        role?: string;
    };
};

type NotesDrawerProps = {
    orderId: number;
    orderNo: string;
    notes: PurchaseOrderNote[];
};

const NotesDrawer = ({ orderId, orderNo, notes }: NotesDrawerProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [reply, setReply] = useState("");
    const [hasApproved, setHasApproved] = useState(false);
    const { user } = useLocalUser();
    const [createNote, { isLoading: isSubmitting }] = useCreateNoteMutation();
    const replyTarget = notes[notes.length - 1];
    const isApproved = Boolean(
        user?.role &&
        (hasApproved ||
            notes.some(
                (note) =>
                    note.status === "APPROVED" &&
                    note.user?.role === user.role,
            )),
    );

    const handleDecision = async (status: "APPROVED" | "REJECTED") => {
        const noteText = reply.trim();
        const submitterId = user?.id;
        if (!noteText || !submitterId || !replyTarget?.user?.id) {
            return;
        }

        try {
            const response = await createNote({
                purchaseOrderInfoId: orderId,
                referenceNo: orderNo,
                userId: submitterId,
                note: noteText,
                status,
                noteTime: new Date().toISOString(),
            }).unwrap();

            if (response.success === false) {
                message.error(response.message || "Could not submit the note.");
                return;
            }

            message.success(response.message || `Purchase order ${status.toLowerCase()}.`);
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
        <>
            <Button
                type="primary"
                icon={<MessageOutlined />}
                onClick={() => setIsOpen(true)}
                style={{
                    position: "fixed",
                    right: 0,
                    top: "80%",
                    zIndex: 1000,
                    borderTopRightRadius: 0,
                    borderBottomRightRadius: 0,
                }}
            >
                <Badge count={notes.length} size="small" offset={[8, -8]}>
                    Aproved / Reject
                </Badge>
            </Button>

            <Drawer
                title={`Notes${orderNo ? ` · ${orderNo}` : ""}`}
                placement="right"
                width={420}
                onClose={() => setIsOpen(false)}
                open={isOpen}
                styles={{ body: { padding: 16, display: "flex", flexDirection: "column" } }}
            >
                <div className="flex-1 overflow-y-auto space-y-4 pb-4">
                    {notes.length === 0 ? (
                        <p className="py-8 text-center text-gray-500">No notes have been added yet.</p>
                    ) : (
                        notes.map((note) => (
                            <div key={note.id} className="flex justify-start">
                                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-gray-100 px-4 py-3">
                                    <div className="mb-1 flex items-center justify-between gap-3">
                                        <span className="text-sm font-semibold text-gray-800">
                                            {note.user?.name || "Unknown user"}
                                            {note.user?.role && (
                                                <span className="ml-1 text-xs font-medium text-gray-500">
                                                    ({note.user.role})
                                                </span>
                                            )}
                                        </span>
                                        {note.status && (
                                            <Tag
                                                color={
                                                    note.status === "APPROVED"
                                                        ? "green"
                                                        : note.status === "REJECTED"
                                                            ? "red"
                                                            : "orange"
                                                }
                                            >
                                                {note.status}
                                            </Tag>
                                        )}
                                    </div>
                                    <p className="m-0 whitespace-pre-wrap break-words text-gray-700">
                                        {note.note}
                                    </p>
                                    {note.noteTime || note.createdAt ? (
                                        <span className="mt-2 block text-xs text-gray-500">
                                            {new Date(note.noteTime || note.createdAt!).toLocaleString()}
                                        </span>
                                    ) : null}
                                </div>
                            </div>
                        ))
                    )}
                    {reply.trim() && !isApproved && (
                        <div className="flex justify-end">
                            <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-amber-100 px-4 py-3">
                                <span className="mb-1 block text-sm font-semibold text-gray-800">
                                    {user?.name || "You"}
                                    {user?.role && (
                                        <span className="ml-1 text-xs font-medium text-gray-500">
                                            ({user.role})
                                        </span>
                                    )}
                                </span>
                                <p className="m-0 whitespace-pre-wrap break-words text-gray-700">
                                    {reply}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="border-t border-gray-200 pt-4">
                    {isApproved ? (
                        <p className="m-0 text-center text-sm font-medium text-green-700">
                            Approved — replies are closed.
                        </p>
                    ) : (
                        <>
                            <Input.TextArea
                                value={reply}
                                onChange={(event) => setReply(event.target.value)}
                                placeholder="Write your reply..."
                                autoSize={{ minRows: 3, maxRows: 6 }}
                                maxLength={1000}
                                showCount
                                disabled={!replyTarget?.user?.id || isSubmitting}
                            />
                            {!replyTarget?.user?.id && (
                                <p className="mt-2 text-xs text-gray-500">
                                    A note with an author is required before you can respond.
                                </p>
                            )}
                            <div className="mt-3 flex justify-end gap-2">
                                <Button
                                    danger
                                    icon={<CloseOutlined />}
                                    loading={isSubmitting}
                                    disabled={!reply.trim() || !replyTarget?.user?.id}
                                    onClick={() => void handleDecision("REJECTED")}
                                >
                                    Reject
                                </Button>
                                <Button
                                    type="primary"
                                    icon={<CheckOutlined />}
                                    loading={isSubmitting}
                                    disabled={!reply.trim() || !replyTarget?.user?.id}
                                    onClick={() => void handleDecision("APPROVED")}
                                >
                                    Accept
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </Drawer>
        </>
    );
};

export default NotesDrawer;
