import { Navigate } from "react-router-dom";
import type { PropsWithChildren } from "react";
import { useAuth } from "../features/auth/useAuth";
import type { UserRole } from "../features/auth/authTypes";

type Props = PropsWithChildren<{
  allowedRoles: readonly UserRole[];
}>;

export default function RoleRoute({ allowedRoles, children }: Props) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
