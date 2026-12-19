import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";

export type TDepartment = "PRODUCTION" | "RMPM_STORE" | "FG_STORE";

interface DepartmentState {
    current: TDepartment | null;
}

const initialState: DepartmentState = {
    current: null,
};

const departmentSlice = createSlice({
    name: "department",
    initialState,
    reducers: {
        setDepartment: (state, action: PayloadAction<TDepartment | null>) => {
            state.current = action.payload;
        },
        clearDepartment: (state) => {
            state.current = null;
        },
    },
});

export const { setDepartment, clearDepartment } = departmentSlice.actions;
export const selectCurrentDepartment = (state: RootState) => state.department.current;

export default departmentSlice.reducer;
