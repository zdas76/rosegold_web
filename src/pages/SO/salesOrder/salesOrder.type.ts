export type TSalesOrderItem = {
    id: number;
    orderDate: string;
    transactionInfoId: number;
    requestQty: number;
    unitPrice: string | number;
    productId: number;
    product?: {
        id: number;
        name: string;
    };
};

export type TSalesOrderRecord = {
    id: number;
    voucherNo?: string;
    invoiceNo?: string | null;
    status: string;
    date: string;
    partyId: number;
    voucherType?: string;
    createdAt: string;
    updatedAt: string;
    party?: {
        id: number;
        name: string;
    };
    salesOrders: TSalesOrderItem[];
};