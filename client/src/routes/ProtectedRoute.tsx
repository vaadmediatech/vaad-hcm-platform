import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuthStore } from "@/store/auth.store";

const ProtectedRoute = () => {
    const token = useAuthStore((state) => state.token);
    const location = useLocation();

    if (!token) {
        // Remember the page so signing back in returns to it.
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
