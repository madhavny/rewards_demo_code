import { STOCK_OUT_SCAN } from "../../endPoints";
import { baseApi } from "../baseApi";

export const stockOut = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    stockOutCoupon: builder.mutation({
      query: (data) => {
        return({
        url: STOCK_OUT_SCAN, // API endpoint
        method: "POST",
        body: data,
      })},
      providesTags: ["stockOutCoupon"],
    }),
  }),
});

export const { useStockOutCouponMutation } = stockOut;
