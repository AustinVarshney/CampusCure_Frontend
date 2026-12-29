import { AdminLevel, User, UserRole } from "@/types";

export const getAdminLevel = (user?: User | null): AdminLevel => {
  return user?.adminProfile?.adminLevel ?? "NORMAL";
};

export const getRoleRedirect = (
  role: UserRole,
): string => {
  if (role === "SUPER_ADMIN") return "/superadmin/dashboard";
  if (role === "ADMIN") return "/admin/dashboard";
  const map: Record<string, string> = {
    STUDENT: "/student/dashboard",
    FACULTY: "/faculty/dashboard",
    STAFF: "/staff/dashboard",
  };
  return map[role] ?? "/";
};
