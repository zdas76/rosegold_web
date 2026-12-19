import { useAppSelector } from "../redux/hooks";
import { Department } from "../pages/store RMPM/productTransfer/types";
import { selectCurrentDepartment } from "../redux/features/department/departmentSlice";

export const useLocalUser = () => {
    const user = useAppSelector((state) => state.auth.user);
    const token = useAppSelector((state) => state.auth.token);
    // const department = useAppSelector(selectCurrentDepartment);

    return {
        // department: (department || "") as Department | string,
        user,
        token
    };
};

export default useLocalUser;
