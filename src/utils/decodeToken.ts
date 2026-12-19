import { jwtDecode } from "jwt-decode"
import type { TUserRole } from "../types/types";
type CustomJwtPayload = { email: string; exp: number; iat: number; role: TUserRole, id: string, name: string; }


export const decodeToken = (token: string): CustomJwtPayload => {
    return jwtDecode<CustomJwtPayload>(token)
}