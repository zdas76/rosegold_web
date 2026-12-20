export interface TNote {
  id: number;
  note: string;
  purchaseOrderInfoId: number;
  noteTime?: string;
  createdAt?: string;
  status: "PENDING" | "PROCESSING" | "APPROVED" | "REJECTED";
  userId: string;
  user: {
    id: string;
    designationId: number;
    email: string;
    password: string;
    name: string;
    phone: string;
    role: string;
    designation?: {
      name: string;
    };
    status: "ACTIVE" | "INACTIVE";
    createdAt: string;
    updatedAt: string;
  };
}