import { UPI_VERIFICATION } from "../../endPoints";
import { baseApi } from "../baseApi";

export const upiVerification = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    upiVerification: builder.mutation({
      query: (data) => {
        return({
        url: UPI_VERIFICATION, 
        method: "POST",
        body: data,
      })},
      providesTags: ["upiVerification"],
    }),
  }),
});

export const { useUpiVerificationMutation } = upiVerification;