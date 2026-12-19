import { Result } from "antd";
import { Navigate, Outlet, useLocation } from "react-router";
import { useAppSelector } from "../redux/hooks";
import Loading from "../components/shared/Loading";
import { hasRoleAccess } from "../utils/routeAccess";
import type { TUserRole } from "../types/types";

interface ProtectedRouteProps {
    allowedRoles?: TUserRole[];
    children?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
    children,
    allowedRoles,
}) => {
    const user = useAppSelector((state) => state.auth.user);
    const token = useAppSelector((state) => state.auth.token);
    const status = useAppSelector((state) => state.auth.status);
    const location = useLocation();

    if (status === "checking") {
        return <Loading tip="Checking your session..." minHeight="100vh" />;
    }

    if (status !== "authenticated" || !user || !token) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (!hasRoleAccess(user.role as TUserRole, allowedRoles)) {
        return (
            <Result
                status="403"
                title="403"
                subTitle="You do not have permission to access this page."
            />
        );
    }

    return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
