/**
 * Staff directory (CC-27).
 *
 * Readable by every authenticated role: the point is that a student with a
 * flooded bathroom can find the plumber rather than filing a complaint and
 * waiting for it to be routed.
 *
 * Every approved, active faculty and staff member is included automatically.
 */
import { api } from "./auth";
import { Complaint } from "@/types";

export const getStaffProfile = async () => {
  const { data } = await api.get("/staff/me");
  return data.profile;
};

export const updateStaffProfile = async (profile: {
  department?: string;
  branch?: string;
  phoneNumber?: string;
  address?: string;
  staffRole?: string;
  handlesCategories?: string[];
  directoryOptIn?: boolean;
}) => {
  const { data } = await api.put("/staff/me", profile);
  return data.profile;
};

export const assignedStaffComplaints = async (): Promise<Complaint[]> => {
  const { data } = await api.get("/staff/complaints");
  return data.complaints;
};

export const updateStaffComplaintStatus = async (
  complaintId: string,
  status: "IN_PROGRESS" | "PENDING_CONFIRMATION",
  resolutionNote?: string,
  resolutionAttachmentIds?: string[],
) => {
  const { data } = await api.put(
    `/staff/complaints/${complaintId}/status`,
    { status, resolutionNote, resolutionAttachmentIds },
  );
  return data;
};

export interface StaffDirectoryEntry {
  id: string;
  name: string;
  department: string;
  staffRole: string | null;
  isTeaching: boolean;
  handlesCategories: string[];
  subjects: string[];
  email: string;
  phoneNumber: string | null;
}

export const getStaffDirectory = async (filters: {
  category?: string;
  teaching?: boolean;
  q?: string;
} = {}): Promise<StaffDirectoryEntry[]> => {
  const params: Record<string, string> = {};
  if (filters.category) params.category = filters.category;
  if (typeof filters.teaching === "boolean") {
    params.teaching = String(filters.teaching);
  }
  if (filters.q) params.q = filters.q;

  const { data } = await api.get<{ staff: StaffDirectoryEntry[] }>(
    "/staff/directory",
    { params },
  );
  return data.staff;
};
