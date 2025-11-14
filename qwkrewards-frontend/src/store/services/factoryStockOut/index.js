import { FACTORY_STOCK_OUT } from "../../endPoints";
import { baseApi } from "../baseApi";

export const factoryStockOut = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    factoryStockOut: builder.mutation({
      query: (data) => {
        return({
        url: FACTORY_STOCK_OUT, // API endpoint
        method: "POST",
        body: data,
      })},
      providesTags: ["factoryStockOut"],
    }),
  }),
});

export const { useFactoryStockOutMutation } = factoryStockOut;
