import { Navigate, Outlet, useLocation } from "react-router";
import { useAppSelector } from "../redux/hooks";
import Loading from "../components/shared/Loading";
import { getRequestedPath } from "../utils/routeAccess";

interface PublicRouteProps {
    children?: React.ReactNode;
}

const PublicRoute: React.FC<PublicRouteProps> = ({ children }) => {
    const status = useAppSelector((state) => state.auth.status);
    const user = useAppSelector((state) => state.auth.user);
    const token = useAppSelector((state) => state.auth.token);
    const location = useLocation();

    if (status === "checking") {
        return <Loading tip="Checking your session..." minHeight="100vh" />;
    }

    if (status === "authenticated" && user && token) {
        return (
            <Navigate
                to={getRequestedPath(location.state) ?? "/dashboard"}
                replace
            />
        );
    }

    return children ? <>{children}</> : <Outlet />;
};

export default PublicRoute;
