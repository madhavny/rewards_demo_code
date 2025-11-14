import { GET_REWARD_BANNER_DETAIL } from "../../endPoints";
import { baseApi } from "../baseApi";

export const getRewardBanner = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRwardDetail: builder.query({
      query: () => ({
        url: GET_REWARD_BANNER_DETAIL, // API endpoint
        method: "GET",
      }),
      providesTags: ["getRwardDetail"],
    }),
  }),
});

export const { useGetRwardDetailQuery } = getRewardBanner;