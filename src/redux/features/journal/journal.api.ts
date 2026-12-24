/* eslint-disable @typescript-eslint/no-explicit-any */
import { TPurchaseVaouchar } from "../../../types/types";
import { baseApi } from "../../api/baseApi";

export type TSalesOrderProduct = {
    productId: number;
    requestQty: number;
    unitPrice: number;
};

export type TSalesOrderRecord = {
    id: number;
    orderDate: string;
    requestQty: number;
    approvedQty: number;
    unitPrice: string | number;
    status: string;
    product?: {
        id: number;
        name: string;
    };
    user?: {
        name: string;
    };
    transactionInfo?: {
        voucherNo: string;
        party?: {
            name: string;
        };
    };
};

type TGetSalesOrdersResponse = {
    success: boolean;
    message: string;
    data: {
        meta: {
            page: number;
            limit: number;
            total: number;
        };
        data: TSalesOrderRecord[];
    };
};

type TCreateSalesOrderRequest = {
    partyId: number;
    orderDate: string;
    orderCreatedBy: string;
    products: TSalesOrderProduct[];
};

type TCreateSalesOrderResponse = {
    success?: boolean;
    message?: string;
};

const journalApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        addPurchaseReceive: builder.mutation({
            query: (data) => ({
                url: '/journal/purchase',
                method: 'POST',
                body: data,
            }),
        }),
        purchasePackingMaterials: builder.mutation({
            query: (data) => ({
                url: '/journal/purchase-packing-material',
                method: 'POST',
                body: data,
            }),
        }),
        createSalesVoucher: builder.mutation({
            query: (data: any) => {
                return {
                    url: `/journal/sales`,
                    method: "POST",
                    body: data
                }
            }
        }),
        createMaterialSalesVoucher: builder.mutation({
            query: (data: any) => {
                return {
                    url: `/journal/material-sale`,
                    method: "POST",
                    body: data
                }
            }
        }),
        createSalesOrder: builder.mutation<
            TCreateSalesOrderResponse,
            TCreateSalesOrderRequest
        >({
            query: (data) => ({
                url: "/sales-order",
                method: "POST",
                body: data,
            }),
            invalidatesTags: ["salesOrder"],
        }),
        getSalesOrders: builder.query<
            TGetSalesOrdersResponse,
            { page: number; limit: number }
        >({
            query: (params) => ({
                url: "/sales-order",
                method: "GET",
                params,
            }),
            providesTags: ["salesOrder"],
        }),
        getSalesOrderById: builder.query<TGetSalesOrdersResponse, { page: number; limit: number, id:number }>({
            query: (params) => ({
                url: `/sales-order/${params.id}`,
                method: "GET",
                params,
            }),
            providesTags: ["salesOrder"],
        }),
        //  updateSalesOrder: builder.mutation({
        //     query: ({data: any}) => {
        //         return {
        //             url: `/journal/received`,
        //             method: "POST",
        //             body: data
        //         }
        //     }
        // }),
        createReceiveVoucher: builder.mutation({
            query: (data: any) => {
                return {
                    url: `/journal/received`,
                    method: "POST",
                    body: data
                }
            }
        }),
        addContraVoucher: builder.mutation({
            query: (data: any) => {
                return {
                    url: `/journal/contra`,
                    method: "POST",
                    body: data
                }
            }
        }),
        addJournalVoucher: builder.mutation({
            query: (data: any) => {
                return {
                    url: `/journal/journal`,
                    method: "POST",
                    body: data
                }
            }
        }),
        addPurchaseOrder: builder.mutation({
            query: (data: any) => ({
                url: '/purchase-order',
                method: 'POST',
                body: data,
            }),
            invalidatesTags: ['requisiton']
        }),
        getPurchaseOrders: builder.query({
            query: (params: any) => ({
                url: '/purchase-order',
                method: 'GET',
                params,
            }),
            providesTags: ["requisiton"]
        }),
        getPurchaseOrderById: builder.query({
            query: (id: number) => ({
                url: `/purchase-order/${id}`,
                method: 'GET',
            }),
            providesTags: ["requisiton"]
        }),
        getPurchaseOrderByOrderNo: builder.query({
            query: (orderNo: string) => ({
                url: `/purchase-order/requisition/${encodeURIComponent(orderNo)}`,
                method: 'GET',
            }),
            providesTags: ["requisiton"]
        }),
        // update purchase order
        updatePurchaseOrder: builder.mutation({
            query: ({ id, data }: { id: number; data: any }) => ({
                url: `/purchase-order/${id}`,
                method: 'PATCH',
                body: data,
            }),
        }),
    })
})

export const {
    useAddPurchaseReceiveMutation,
    useCreateSalesVoucherMutation,
    useCreateReceiveVoucherMutation,
    useAddContraVoucherMutation,
    useAddJournalVoucherMutation,
    useCreateMaterialSalesVoucherMutation,
    useCreateSalesOrderMutation,
    useGetSalesOrdersQuery,
    useAddPurchaseOrderMutation,
    useGetPurchaseOrdersQuery,
    useGetPurchaseOrderByIdQuery,
    useGetPurchaseOrderByOrderNoQuery,
    useLazyGetPurchaseOrderByOrderNoQuery,
    useUpdatePurchaseOrderMutation,
    usePurchasePackingMaterialsMutation
} = journalApi;