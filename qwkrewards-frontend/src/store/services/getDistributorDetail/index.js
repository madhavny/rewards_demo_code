import { GET_DISTRIBUTOR_DETAIL } from "../../endPoints";
import { baseApi } from "../baseApi";

export const getDistributorDetail = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDistributorData: builder.mutation({
       query: (data) => {
        return({
        url: GET_DISTRIBUTOR_DETAIL, // API endpoint
        method: "POST",
        body: data,
      })},
      providesTags: ["getDistributorDetail"],
    }),
  }),
});

export const { useGetDistributorDataMutation } = getDistributorDetail;


