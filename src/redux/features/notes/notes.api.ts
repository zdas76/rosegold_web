import { baseApi } from "../../api/baseApi";

export type CreateNotePayload = {
    purchaseOrderInfoId?: number;
    transactionInfoId?: number;
    referenceNo: string;
    userId: string;
    note: string;
    status: "APPROVED" | "REJECTED" | "PENDING";
    noteTime: string;
};

const notesApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        createNote: builder.mutation<{ success?: boolean; message?: string }, CreateNotePayload
        >({
            query: (data) => ({
                url: "/notes",
                method: "POST",
                body: data,
            }),
            invalidatesTags: ["requisiton"],
        }),
    }),
});

export const { useCreateNoteMutation } = notesApi;
