
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";

export interface IUser {
    id: string;
    name: string;
    email: string;
    role: string;
    designation?: {
        name: string;
    };
    exp?: number;
    iat?: number;
}

interface IAuthState {
    user: IUser | null;
    token: string | null;
    status: "checking" | "authenticated" | "unauthenticated";
}

const initialState: IAuthState = {
    user: null,
    token: null,
    status: "checking",
};

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        setToken: (state, action: PayloadAction<string>) => {
            state.user = null;
            state.token = action.payload;
            state.status = "checking";
        },
        setCredentials: (
            state,
            action: PayloadAction<{
                user: IUser;
                token: string;
            }>
        ) => {
            state.user = action.payload.user;
            state.token = action.payload.token;
            state.status = "authenticated";
        },

        setAuthStatus: (
            state,
            action: PayloadAction<IAuthState["status"]>
        ) => {
            state.status = action.payload;
        },

        clearCredentials: (state) => {
            state.user = null;
            state.token = null;
            state.status = "unauthenticated";
        },
    },
});

export const {
    setToken,
    setCredentials,
    setAuthStatus,
    clearCredentials,
} = authSlice.actions;

export default authSlice.reducer;

// Selectors
export const selectCurrentUser = (state: RootState) =>
    state.auth.user;

export const selectCurrentToken = (state: RootState) =>
    state.auth.token;

export const selectIsAuthenticated = (state: RootState) =>
    state.auth.status === "authenticated" &&
    Boolean(state.auth.user && state.auth.token);

export const selectAuthStatus = (state: RootState) =>
    state.auth.status;
