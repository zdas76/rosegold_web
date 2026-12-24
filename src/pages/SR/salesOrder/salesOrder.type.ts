export type TSalesOrderItem = {
    id: number;
    orderDate: string;
    productId: number;
    orderCreatedBy: string;
    transactionInfoId: number;
    requestQty: number;
    approvedQty: number;
    unitPrice: string | number;
    status: string;
    createdAt: string;
    updatedAt: string;
    party?: {
        id: number;
        name: string;
    }
};

export type TSalesOrderRecord = {
    id: number;
    voucherNo?: string;
    invoiceNo?: string | null;
    status: string;
    paymentStatus?: string;
    date: string;
    partyId: number;
    voucherType?: string;
    createdAt: string;
    updatedAt: string;
    salesOrders: TSalesOrderItem[];
};