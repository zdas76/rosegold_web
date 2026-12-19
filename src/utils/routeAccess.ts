import type { TrouteItems } from "../types/types";
import type { TUserRole } from "../types/types";

export const getRequestedPath = (state: unknown): string | undefined => {
    if (typeof state !== "object" || state === null || !("from" in state)) {
        return undefined;
    }

    const from = state.from;
    if (
        typeof from !== "object" ||
        from === null ||
        !("pathname" in from) ||
        typeof from.pathname !== "string" ||
        !from.pathname.startsWith("/") ||
        from.pathname.startsWith("//")
    ) {
        return undefined;
    }

    const search = "search" in from && typeof from.search === "string" ? from.search : "";
    const hash = "hash" in from && typeof from.hash === "string" ? from.hash : "";
    return `${from.pathname}${search}${hash}`;
};

export const hasRoleAccess = (
    role: TUserRole | undefined,
    allowedRoles?: TUserRole[],
) => allowedRoles === undefined || (role !== undefined && allowedRoles.includes(role));


export const filterSidebarRoutes = (
    routes: TrouteItems[],
    role: TUserRole | undefined
): TrouteItems[] => routes.flatMap((route) => {
    const { allowedRoles, ...menuItem } = route;

    if (!hasRoleAccess(role, allowedRoles)) {
        return [];
    }

    const children = route.children
        ? filterSidebarRoutes(route.children, role)
        : undefined;

    if (route.children && children?.length === 0 && !route.path && !route.element) {
        return [];
    }

    return [{ ...menuItem, children }];
});
