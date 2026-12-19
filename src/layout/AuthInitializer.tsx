import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useRefreshTokenMutation, type AuthTokenResponse } from "../redux/features/auth/authApi";
import { clearCredentials, setAuthStatus, setCredentials } from "../redux/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import { baseApi } from "../redux/api/baseApi";
import { decodeToken } from "../utils/decodeToken";
import { getResponse } from "../utils/getResponse";

const AuthInitializer: React.FC<React.PropsWithChildren> = ({ children }) => {
    const dispatch = useAppDispatch();
    const [refreshToken] = useRefreshTokenMutation();
    const status = useAppSelector((state) => state.auth.status);
    const user = useAppSelector((state) => state.auth.user);
    const token = useAppSelector((state) => state.auth.token);
    const statusRef = useRef(status);
    const tokenRef = useRef(token);
    const initialStatusRef = useRef(status);
    const initialTokenRef = useRef(token);
    const initializedRef = useRef(false);

    statusRef.current = status;
    tokenRef.current = token;

    useEffect(() => {
        if (initializedRef.current || initialStatusRef.current === "unauthenticated") {
            return;
        }
        initializedRef.current = true;
        const initialize = async () => {
            try {
                // The backend has no /auth/me endpoint; refresh currently verifies the HttpOnly session cookie.
                const response: AuthTokenResponse = await refreshToken().unwrap();
                if (
                    statusRef.current === "unauthenticated" ||
                    tokenRef.current !== initialTokenRef.current
                ) {
                    return;
                }

                const accessToken = response.data?.accessToken;
                if (!response.success || !accessToken) {
                    dispatch(clearCredentials());
                    dispatch(baseApi.util.resetApiState());
                    toast.error(response.message || "Session could not be restored.");
                    return;
                }

                try {
                    dispatch(setCredentials({
                        user: decodeToken(accessToken),
                        token: accessToken,
                    }));
                } catch {
                    dispatch(clearCredentials());
                    dispatch(baseApi.util.resetApiState());
                    toast.error("The session returned an invalid access token.");
                }
            } catch (error: unknown) {
                if (
                    statusRef.current === "unauthenticated" ||
                    tokenRef.current !== initialTokenRef.current
                ) {
                    return;
                }

                const statusCode =
                    typeof error === "object" &&
                    error !== null &&
                    "status" in error
                        ? error.status
                        : undefined;

                if (statusCode === 401) {
                    dispatch(setAuthStatus("unauthenticated"));
                    return;
                }

                if (user && token) {
                    dispatch(setAuthStatus("authenticated"));
                } else {
                    dispatch(setAuthStatus("unauthenticated"));
                }
                getResponse({ error });
            }
        };

        void initialize();
    }, [dispatch, refreshToken, user, token]);

    return <>{children}</>;
};

export default AuthInitializer;
