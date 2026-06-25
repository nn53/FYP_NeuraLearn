// src/app/components/ui/ProtectedRoute.tsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

interface Props {
  /** If provided, only users with this role can access the route. */
  role?: "student" | "admin";
  /** Where to redirect unauthenticated users. Defaults to /login. */
  redirectTo?: string;
}

const ProtectedRoute: React.FC<Props> = ({
  role,
  redirectTo = "/login",
}) => {
  const { user, accessToken } = useAuthStore();

  // Not authenticated at all
  if (!accessToken || !user) {
    return <Navigate to={redirectTo} replace />;
  }

  // Authenticated but wrong role
  if (role && user.role !== role) {
    // Send admins to admin panel, students to dashboard
    const fallback = user.role === "admin" ? "/admin" : "/dashboard";
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
