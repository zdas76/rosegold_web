
import type { TNote } from "../pages/purchase/purchaseOrder/notesDrawer/note.type";

export interface IPurchaseReceiveVoucherResponse {
    success: boolean;
    message: string;
    data: IPurchaseReceiveVoucher;
}

export interface IPurchaseReceiveVoucher {
    id: number;
    voucherNo: string;
    invoiceNo: string | null;
    status: string;
    paymentStatus: string;
    date: string;
    partyId: number;
    voucherType: string;
    generatedBy: string | null;
    createdAt: string;
    updatedAt: string;

    party: IPurchaseVoucherParty;

    inventory: IPurchaseVoucherInventory[];
    pminventories?: IPurchaseVoucherInventory[];
    journal: IPurchaseVoucherJournal[];
    bankTransaction: IPurchaseVoucherBankTransaction[];
    notes?: TNote[];
}

export interface IPurchaseVoucherParty {
    name: string;
    contactNo: string;
    address: string;
    partyType: string;
}

export interface IPurchaseVoucherInventory {
    id: number;
    productId?: number | null;
    rawId?: number | null;
    packingMaterialId?: number | null;

    product?: {
        name: string;
        unit?: IPurchaseVoucherUnit | null;
    } | null;

    raWMaterial?: {
        name: string;
        unit?: IPurchaseVoucherUnit | null;
    } | null;

    packingMaterial?: {
        name: string;
        unit?: IPurchaseVoucherUnit | null;
    } | null;

    unit?: IPurchaseVoucherUnit | null;

    date: string;
    quantityAdd: string;
    quantityLess: string;
    unitPrice?: string | null;
    debitAmount: string;
    creditAmount: string;
}

export interface IPurchaseVoucherUnit {
    id?: number;
    unitName: string;
}

export interface IPurchaseVoucherJournal {
    accountsItemId: number;
    date: string;
    debitAmount: string;
    creditAmount: string;
    narration: string;

    accountsItem: {
        accountsItemName: string;
    };
}

export interface IPurchaseVoucherBankTransaction {
    id?: number;
    amount?: string | number;
    narration?: string | null;
    transactionType?: string | null;
    date?: string;
}
