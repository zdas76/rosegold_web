import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { RootState } from '../../store';

export type TDepartment = "PRODUCTION" | "RMPM_STORE" | "FG_STORE";

interface TAuthInfo {
    user: { email: string; exp: number; iat: number; role: string, id: string, name: string; } | null;
    token: string | null;
    department: TDepartment | null;
}
const initialState = { user: null, token: null, department: null } satisfies TAuthInfo as TAuthInfo

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        addUser: (state, action: PayloadAction<TAuthInfo>) => {
            state.user = action.payload?.user;
            state.token = action.payload.token;
            state.department = action.payload.department;
        },
        setDepartment: (state, action: PayloadAction<TDepartment | null>) => {
            state.department = action.payload;
        },
        logOut: (state) => {
            state.user = null;
            state.token = null;
            state.department = null;
        }
    },
})

export const { addUser, setDepartment, logOut } = authSlice.actions

export default authSlice.reducer

export const useCurrentUser = (state: RootState) => state.auth.user
export const selectCurrentUser = (state: RootState) => state.auth.token
export const selectCurrentDepartment = (state: RootState) => state.auth.department