import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ManagerOrAdminRoute from "../components/ManagerOrAdminRoute";
import ProtectedRoute from "../components/ProtectedRoute";
import RoleRoute from "../components/RoleRoute";
import MainLayout from "../layouts/MainLayout";
import LoadingSpinner from "../components/ui/LoadingSpinner";

const DashboardPage = lazy(() => import("../features/dashboard/DashboardPage"));
const ApprovalQueuePage = lazy(() => import("../features/approvals/ApprovalQueuePage"));
const AdminPage = lazy(() => import("../pages/AdminPage"));
const EditRequestPage = lazy(() => import("../pages/EditRequestPage"));
const LoginPage = lazy(() => import("../pages/LoginPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const ProfilePage = lazy(() => import("../pages/ProfilePage"));
const RequestDetailPage = lazy(() => import("../features/requests/RequestDetailPage"));
const RequestsPage = lazy(() => import("../features/requests/RequestsPage"));
const CreateRequestPage = lazy(() => import("../features/requests/CreateRequestPage"));

export default function AppRouter() {
  return (
    <Suspense fallback={<LoadingSpinner fullPage />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/"
          element={(
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="requests/new" element={<CreateRequestPage />} />
          <Route path="requests/:id" element={<RequestDetailPage />} />
          <Route path="requests/:id/edit" element={<EditRequestPage />} />
          <Route
            path="approvals"
            element={(
              <ManagerOrAdminRoute>
                <ApprovalQueuePage />
              </ManagerOrAdminRoute>
            )}
          />
          <Route
            path="admin"
            element={
              <RoleRoute allowedRoles={["Admin"]}>
                <AdminPage />
              </RoleRoute>
            }
          />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
