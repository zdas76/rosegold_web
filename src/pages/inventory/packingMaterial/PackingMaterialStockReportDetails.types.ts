export interface LedgerItem {
  id: number;
  date: string;
  packingMaterialId?: number;
  transactionId?: number | string | null;
  unitPrice?: number | string;
  integratedUnitPrice?: number | string;
  perUnitQty?: number | string;
  perUnitCost?: number | string;
  quantityAdd: number;
  quantityLess: number;
  debitAmount: number;
  creditAmount: number;
  integratedDebitAmount?: number;
  integratedCreditAmount?: number;
  quantityBalance?: number;
  amountBalance?: number;
  status?: string;
  chronoIndex?: number;
}
