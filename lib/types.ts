export type Role = "CREATOR" | "REVIEWER";

export type Status = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "CANCELLED";

export type Action = "submit" | "approve" | "reject" | "cancel";

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface WorkRequest {
  id: string;
  title: string;
  description: string;
  status: Status;
  createdBy: string;
  createdAt: string;
}
