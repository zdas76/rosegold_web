import type { ReactNode } from "react";
import { useAppSelector } from "../../redux/hooks";
import type { TUserRole } from "../../types/types";
import { hasRoleAccess } from "../../utils/routeAccess";

type RoleBasedAccessProps = {
    children: ReactNode;
} & (
        | { allowedRoles: TUserRole[]; excludedRoles?: never }
        | { excludedRoles: TUserRole[]; allowedRoles?: never }
    );

const RoleBasedAccess = ({
    children,
    allowedRoles,
    excludedRoles,
}: RoleBasedAccessProps) => {
    const role = useAppSelector(state => state.auth.user?.role);
    const hasAccess = role !== undefined && (
        allowedRoles !== undefined
            ? hasRoleAccess(role as TUserRole, allowedRoles)
            : excludedRoles !== undefined && !excludedRoles.includes(role as TUserRole)
    );

    return hasAccess ? <>{children}</> : null;
};

export default RoleBasedAccess;
