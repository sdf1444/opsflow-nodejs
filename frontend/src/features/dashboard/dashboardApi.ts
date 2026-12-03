import { get } from "../../api/request";
import { dashboardSummarySchema } from "./dashboardTypes";

export function getDashboard() {
  return get("/dashboard", dashboardSummarySchema);
}
