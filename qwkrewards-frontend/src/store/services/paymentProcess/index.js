import { GET_STOCK_COUPON_DETAIL } from "../../endPoints";
import { baseApi } from "../baseApi";

export const getStockCuponDetail = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStockCuponData: builder.mutation({
      query: (data) => {
        return({
        url: GET_STOCK_COUPON_DETAIL, // API endpoint
        method: "POST",
        body: data,
      })},
      providesTags: ["getStockCuponDetail"],
    }),
  }),
});

export const { useGetStockCuponDataMutation } = getStockCuponDetail;
