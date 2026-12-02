import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api",
  }),
  tagTypes: [
    "accounts",
    "transactions",
    "loans",
    "customers",
    "staff",
    "requests",
    "Requests",
    "adminAnalytics",
    "treasury",
    "fees",
  ],
  endpoints: () => ({}),
});