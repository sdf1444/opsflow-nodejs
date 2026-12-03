import type { PropsWithChildren } from "react";
import RoleRoute from "./RoleRoute";

export default function ManagerOrAdminRoute({ children }: PropsWithChildren) {
  return <RoleRoute allowedRoles={["Manager", "Admin"]}>{children}</RoleRoute>;
}
