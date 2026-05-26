import { ReactNode } from "react";
import { useAuth } from "./AuthContext";
import type { Role } from "@/api/types";

export function RoleGate({
  role,
  children,
  fallback = null,
}: {
  role: Role;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { hasRole } = useAuth();
  if (!hasRole(role)) return <>{fallback}</>;
  return <>{children}</>;
}
