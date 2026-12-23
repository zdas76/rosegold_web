
import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import type { BaseQueryApi } from "@reduxjs/toolkit/query";

import type { RootState } from "../store";

import {
  clearCredentials,
  setCredentials,
} from "../features/auth/authSlice";
import { decodeToken } from "../../utils/decodeToken";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: "http://localhost:5000/api/v1",
  credentials: "include",

  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;

    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }

    return headers;
  },
});

type RefreshOutcome =
  | { accessToken: string }
  | { error: FetchBaseQueryError };

let refreshPromise: Promise<RefreshOutcome> | null = null;

const readAccessToken = (value: unknown): string | null => {
  if (typeof value !== "object" || value === null || !("data" in value)) {
    return null;
  }

  const responseData = value.data;
  if (
    typeof responseData !== "object" ||
    responseData === null ||
    !("accessToken" in responseData) ||
    typeof responseData.accessToken !== "string"
  ) {
    return null;
  }

  return responseData.accessToken;
};

const makeCustomError = (error: string): FetchBaseQueryError => ({
  status: "CUSTOM_ERROR",
  error,
});

const clearAuthAndApiCache = (api: BaseQueryApi) => {
  api.dispatch(clearCredentials());
  api.dispatch(baseApi.util.resetApiState());
};

const baseQueryWithAuth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(
    args,
    api,
    extraOptions
  );

  if (result.error?.status !== 401) {
    return result;
  }

  const requestUrl =
    typeof args === "string" ? args : args.url;

  if (requestUrl.includes("/auth/refresh-token")) {
    clearAuthAndApiCache(api);
    return result;
  }

  if (
    requestUrl.includes("/auth/login") ||
    requestUrl.includes("/auth/logout")
  ) {
    return result;
  }

  const authState = (api.getState() as RootState).auth;
  if (authState.status === "unauthenticated") {
    return result;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshResult = await rawBaseQuery(
        {
          url: "/auth/refresh-token",
          method: "POST",
        },
        api,
        extraOptions
      );

      if (refreshResult.error) {
        if (refreshResult.error.status === 401) {
          clearAuthAndApiCache(api);
        }
        return { error: refreshResult.error };
      }

      const accessToken = readAccessToken(refreshResult.data);
      if (!accessToken) {
        return {
          error: makeCustomError(
            "The refresh response did not contain an access token."
          ),
        };
      }

      try {
        api.dispatch(
          setCredentials({
            user: decodeToken(accessToken),
            token: accessToken,
          })
        );
      } catch {
        return {
          error: makeCustomError(
            "The refreshed access token could not be decoded."
          ),
        };
      }

      return { accessToken };
    })();
  }

  const pendingRefresh = refreshPromise;
  let refreshed: RefreshOutcome;
  try {
    refreshed = await pendingRefresh;
  } finally {
    if (refreshPromise === pendingRefresh) {
      refreshPromise = null;
    }
  }

  if ("error" in refreshed) {
    return { error: refreshed.error };
  }

  result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status === 401) {
    clearAuthAndApiCache(api);
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: baseQueryWithAuth,

  refetchOnFocus: true,
  refetchOnReconnect: true,

  tagTypes: [
    "employee",
    "category",
    "party",
    "unit",
    "product",
    "rowMaterials",
    "accounts_item",
    "bank",
    "logs",
    "grade",
    "user",
    "designation",
    "logToRaw",
    "worker",
    "logOrderVoucher",
    "production",
    "packaging",
    "productIngradient",
    "packingMaterial",
    "productionExpItem",
    "internalTransaction",
    "product-request",
    "requisiton",
    "salesOrder",
  ],

  endpoints: () => ({}),
});
