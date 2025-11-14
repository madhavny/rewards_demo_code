import { GET_STOCKIEST_DETAIL } from "../../endPoints";
import { baseApi } from "../baseApi";

export const getStockiestDetail = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStockiestData: builder.mutation({
       query: (data) => {
        return({
        url: GET_STOCKIEST_DETAIL, // API endpoint
        method: "POST",
        body: data,
      })},
      providesTags: ["getStockiestDetail"],
    }),
  }),
});

export const { useGetStockiestDataMutation } = getStockiestDetail;


