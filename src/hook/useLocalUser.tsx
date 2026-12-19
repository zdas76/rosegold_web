import { useAppSelector } from "../redux/hooks";
import { Department } from "../pages/store RMPM/productTransfer/types";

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
