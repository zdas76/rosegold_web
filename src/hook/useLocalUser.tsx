import { useGetMeQuery } from "../redux/features/auth/authApi";
import { useAppSelector } from "../redux/hooks";

export const useLocalUser = () => {
    const user = useAppSelector((state) => state.auth.user);
    const token = useAppSelector((state) => state.auth.token);
    // const department = useAppSelector(selectCurrentDepartment);
    const { data: me } = useGetMeQuery()


    return {
        user: {
            ...user,
            id: me?.data?.user?.id
        },
        token,
        userId: me?.data?.user?.id
    };
};
export default useLocalUser;
