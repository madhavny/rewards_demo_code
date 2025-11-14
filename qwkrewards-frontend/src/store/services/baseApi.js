import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { api } from "../../api/api";
const baseQuery = fetchBaseQuery({
  baseUrl: api,
  prepareHeaders: (headers) => {
    const token = JSON.parse(sessionStorage.getItem('userToken') || 'null');
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  endpoints: () => ({}),
  tagTypes: ["user", "product", "getUserDetail","getCuponDetail","getscanningHistory","getDistributorDetail","getStockCuponDetail","getRwardDetail","couponCodeScan","upiVerification"],
});
