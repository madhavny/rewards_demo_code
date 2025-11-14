import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://192.168.100.235:3000";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// Add token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const fetchDashboardOverview = createAsyncThunk(
  "dashboard/fetchOverview",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/api/v1/admin/dashboard/overview");
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch dashboard data"
      );
    }
  }
);

export const fetchUserManagement = createAsyncThunk(
  "dashboard/fetchUserManagement",
  async (
    { page = 1, limit = 20, type, status, search },
    { rejectWithValue }
  ) => {
    try {
      const params = new URLSearchParams({ page, limit });
      if (type) params.append("type", type);
      if (status) params.append("status", status);
      if (search) params.append("search", search);

      const response = await api.get(`/api/v1/admin/users?${params}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch users"
      );
    }
  }
);

export const fetchDistributors = createAsyncThunk(
  "dashboard/fetchDistributors",
  async ({ search }, { rejectWithValue }) => {
    try {
      const response = await api.get("/api/v1/distList", {
        params: { search },
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch distributors"
      );
    }
  }
);
export const fetchSSList = createAsyncThunk(
  "dashboard/fetchSSList",
  async ({ search }, { rejectWithValue }) => {
    try {
      const response = await api.post("/api/v1/superStockistList", {
        search,
      });
      return response.data.result;
    } catch (error) {
      return rejectWithValue(
        error.response?.result?.message || "Failed to fetch distributors"
      );
    }
  }
);
export const fetchFactoryAndSSList = createAsyncThunk(
  "dashboard/fetchFactoryAndSSList",
  async ({ search }, { rejectWithValue }) => {
    try {
      const response = await api.post("/api/v1/ssList", {
        search,
      });

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.result?.message || "Failed to fetch distributors"
      );
    }
  }
);
export const fetchCouponStartList = createAsyncThunk(
  "dashboard/fetchCouponStartList",
  async ({ search }, { rejectWithValue }) => {
    try {
      const response = await api.post("/api/v1/couponStartList", {
        search,
      });

      return response.data?.result;
    } catch (error) {
      return rejectWithValue(
        error.response?.result?.message || "Failed to fetch distributors"
      );
    }
  }
);
export const fetchCouponEndList = createAsyncThunk(
  "dashboard/fetchCouponEndList",
  async ({ search, serial_no }, { rejectWithValue }) => {
    try {
      const response = await api.post("/api/v1/couponEndList", {
        search,
        serial_no,
      });

      return response.data?.result;
    } catch (error) {
      return rejectWithValue(
        error.response?.result?.message || "Failed to fetch distributors"
      );
    }
  }
);
export const factoryToSSStockOut = createAsyncThunk(
  "dashboard/factoryToSSStockOut",
  async ({ factoryId, ssId, couponStart, couponEnd }, { rejectWithValue }) => {
    try {
      const response = await api.post("/api/v1/factoryToSSStockOut", {
        factoryId,
        ssId,
        couponStart,
        couponEnd,
      });

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.result?.message || "Failed to fetch distributors"
      );
    }
  }
);
export const addInfluencer = createAsyncThunk(
  "dashboard/addInfluencer",
  async ({ data}, { rejectWithValue }) => {
    try {
      const response = await api.post("/api/v1/addInfluencer", {data});

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.result?.message || "Failed to fetch distributors"
      );
    }
  }
);
export const updateUpiId = createAsyncThunk(
  "dashboard/updateUpiId",
  async ({id, upiId}, { rejectWithValue }) => {
    try {
      const response = await api.post("/api/v1/updateUpiId", {id,upiId});

      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.result?.message || "Failed to fetch distributors"
      );
    }
  }
);

export const fetchSSAsignedDist = createAsyncThunk(
  "dashboard/fetchSSAsignedDist",
  async ({ ssID, search }, { rejectWithValue }) => {
    try {
      const response = await api.get(`/api/v1/ssAssignedDist/${Number(ssID)}`, {
        params: { search },
      });
      return response.data.result;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch distributors"
      );
    }
  }
);

export const fetchCouponCodes = createAsyncThunk(
  "dashboard/fetchCouponCodes",
  async ({ search }, { rejectWithValue }) => {
    try {
      const response = await api.get("/api/v1/couponList", {
        params: { search },
      });
      return response.data.result;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch Coupon Codes"
      );
    }
  }
);

export const updateAltNumbers = createAsyncThunk(
  "dashboard/updateSupportNumber",
  async ({ userId, supportContactNo }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/api/v1/updateSupportNumber/${userId}`, {
        supportContactNo,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update support numbers"
      );
    }
  }
);
export const ssDistAssign = createAsyncThunk(
  "dashboard/ssDistAssign",
  async ({ userId, distId }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/api/v1/ssDistAssign/${userId}`, {
        distId,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update support numbers"
      );
    }
  }
);

export const assignDistributors = createAsyncThunk(
  "dashboard/assignDistributors",
  async ({ userId, supportContactNo }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/api/v1/assignDistributors/${userId}`, {
        supportContactNo,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update support numbers"
      );
    }
  }
);

export const resetAllFailedPayments = createAsyncThunk(
  "dashboard/resetAllFailedPayments",
  async ({ filter }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/api/v1/resetAllFailedPayments`, {
        filter,
      });
      

      const downloadFromUrl = async (url) => {
        if (!url) {
          setError("Please enter a valid URL");
          return;
        }


        try {
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          console.log('downloading...')
          const blob = await response.blob();
          const downloadUrl = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          const urlParts = url.split("/");
          const filename =
            urlParts[urlParts.length - 1] || "downloaded_file.csv";

          link.href = downloadUrl;
          link.setAttribute("download", filename);
          link.style.visibility = "hidden";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(downloadUrl);
        } catch (err) {
          setError(`Failed to download file: ${err.message}`);
          console.log("something went wrong");
        }
      };

      if(response?.data?.success){
        downloadFromUrl(API_BASE_URL + "/api/v1" + response?.data?.fileUrl);
      }


      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update support numbers"
      );
    }
  }
);
export const ssStockOutManual = createAsyncThunk(
  "dashboard/ssStockOutManual",
  async ({ couponCodes, ssId, distId }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/api/v1/ssStockOutManual`, {
        couponCodes,
        ssId,
        distId,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update support numbers"
      );
    }
  }
);
export const resetFailedPayments = createAsyncThunk(
  "dashboard/resetFailedPayments",
  async ({ couponCode, infId, amount }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/api/v1/resetFailedPayments`, {
        couponCode,
        infId,
        amount,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update support numbers"
      );
    }
  }
);
export const updateUserStatus = createAsyncThunk(
  "dashboard/updateUserStatus",
  async ({ userId, status }, { rejectWithValue }) => {
    try {
      const response = await api.patch(`/api/v1/admin/users/${userId}/status`, {
        status,
      });
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update user status"
      );
    }
  }
);

export const fetchPaymentMonitoring = createAsyncThunk(
  "dashboard/fetchPaymentMonitoring",
  async (
    { page = 1, limit = 20, status, startDate, endDate },
    { rejectWithValue }
  ) => {
    try {
      const params = new URLSearchParams({ page, limit });
      if (status) params.append("status", status);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const response = await api.get(`/api/v1/admin/payments?${params}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch payments"
      );
    }
  }
);
export const downloadStockLedgerFile = createAsyncThunk(
  "dashboard/downloadStockLedgerFile",
  async ({ filter }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/api/v1/downloadStockLedgerFile`, {
        filter,
      });
      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update support numbers"
      );
    }
  }
);
export const downloadInfluencerLedgerFile = createAsyncThunk(
  "dashboard/downloadInfluencerLedgerFile",
  async ({ filter }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/api/v1/downloadInfluencerLedgerFile`, {
        filter,
      });
      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update support numbers"
      );
    }
  }
);
export const fetchAnalytics = createAsyncThunk(
  "dashboard/fetchAnalytics",
  async ({ startDate, endDate, groupBy = "day" }, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams({ groupBy });
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const response = await api.get(`/api/v1/admin/analytics?${params}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch analytics"
      );
    }
  }
);

export const fetchSystemHealth = createAsyncThunk(
  "dashboard/fetchSystemHealth",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/api/v1/admin/system/health");
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch system health"
      );
    }
  }
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState: {
    overview: null,
    users: { data: [], pagination: null },
    distributors: { data: [], pagination: null },
    payments: { data: [], pagination: null },
    analytics: null,
    couponCodes: null,
    addInfluencerData:null,
    superStockistList: null,
    ssDistributors: null,
    updatedUpiIdData:null,
    stockFileInfo: null,
    paymentsFileInfo: null,
    systemHealth: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Overview
      .addCase(fetchDashboardOverview.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDashboardOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.overview = action.payload.data || action.payload;
      })
      .addCase(fetchDashboardOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // User Management
      .addCase(fetchUserManagement.fulfilled, (state, action) => {
        state.users = {
          data: action.payload.data || [],
          pagination: action.payload.pagination || null,
        };
      })

      .addCase(fetchDistributors.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDistributors.fulfilled, (state, action) => {
        state.loading = false;
        state.distributors = {
          data: action.payload.data || [],
          pagination: action.payload.pagination || null,
        };
      })
      .addCase(fetchDistributors.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchSSAsignedDist.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchSSAsignedDist.fulfilled, (state, action) => {
        state.loading = false;
        state.ssDistributors = action.payload;
      })
      .addCase(fetchSSAsignedDist.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchCouponCodes.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCouponCodes.fulfilled, (state, action) => {
        state.loading = false;
        state.couponCodes = action.payload;
      })
      .addCase(fetchCouponCodes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchSSList.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchSSList.fulfilled, (state, action) => {
        state.loading = false;

        state.superStockistList = action.payload;
      })
      .addCase(fetchSSList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchFactoryAndSSList.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchFactoryAndSSList.fulfilled, (state, action) => {
        state.loading = false;

        state.fetchFactoryAndSSListData = action.payload;
      })
      .addCase(fetchFactoryAndSSList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchCouponStartList.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCouponStartList.fulfilled, (state, action) => {
        state.loading = false;

        state.fetchCouponStartListData = action.payload;
      })
      .addCase(fetchCouponStartList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(fetchCouponEndList.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCouponEndList.fulfilled, (state, action) => {
        state.loading = false;

        state.fetchCouponEndListData = action.payload;
      })
      .addCase(fetchCouponEndList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(factoryToSSStockOut.pending, (state) => {
        state.loading = true;
      })
      .addCase(factoryToSSStockOut.fulfilled, (state, action) => {
        state.loading = false;

        state.factoryToSSStockOutData = action.payload;
      })
      .addCase(factoryToSSStockOut.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })


      .addCase(addInfluencer.pending, (state) => {
        state.loading = true;
      })
      .addCase(addInfluencer.fulfilled, (state, action) => {
        state.loading = false;

        state.addInfluencerData = action.payload;
      })
      .addCase(addInfluencer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })


      .addCase(updateUpiId.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateUpiId.fulfilled, (state, action) => {
        state.loading = false;

        state.updatedUpiIdData = action.payload;
      })
      .addCase(updateUpiId.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(assignDistributors.pending, (state) => {
        state.loading = true;
      })

      .addCase(updateAltNumbers.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateAltNumbers.fulfilled, (state, action) => {
        state.loading = false;
        // Optionally update the user in state
        const userId = action.meta.arg.userId;
        const userIndex = state.users.data.findIndex((u) => u.id === userId);
        if (userIndex !== -1 && action.payload.data) {
          state.users.data[userIndex] = {
            ...state.users.data[userIndex],
            supportContactNo: action.payload.data.supportContactNo,
          };
        }
      })
      .addCase(updateAltNumbers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(ssStockOutManual.pending, (state) => {
        state.loading = true;
      })
      .addCase(ssStockOutManual.fulfilled, (state, action) => {
        state.loading = false;
      })
      .addCase(ssStockOutManual.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(ssDistAssign.pending, (state) => {
        state.loading = true;
      })
      .addCase(ssDistAssign.fulfilled, (state, action) => {
        state.loading = false;
        // Optionally update the user in state
        const userId = action.meta.arg.userId;
        const userIndex = state.users.data.findIndex((u) => u.id === userId);
        if (userIndex !== -1 && action.payload.data) {
          state.users.data[userIndex] = {
            ...state.users.data[userIndex],
            distId: action.payload.data.distId,
          };
        }
      })
      .addCase(ssDistAssign.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(downloadStockLedgerFile.pending, (state) => {
        state.loading = true;
      })
      .addCase(downloadStockLedgerFile.fulfilled, (state, action) => {
        state.loading = false;

        state.stockFileInfo = action.payload.data;
      })
      .addCase(downloadStockLedgerFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(resetFailedPayments.pending, (state) => {
        state.loading = true;
      })
      .addCase(resetFailedPayments.fulfilled, (state, action) => {
        state.loading = false;

        state.resetFailedInfo = action.payload.data;
      })
      .addCase(resetFailedPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(resetAllFailedPayments.pending, (state) => {
        state.loading = true;
      })
      .addCase(resetAllFailedPayments.fulfilled, (state, action) => {
        state.loading = false;

        state.resetFailedInfo = action.payload.data;
      })
      .addCase(resetAllFailedPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(downloadInfluencerLedgerFile.pending, (state) => {
        state.loading = true;
      })
      .addCase(downloadInfluencerLedgerFile.fulfilled, (state, action) => {
        state.loading = false;
        state.paymentsFileInfo = action.payload.data;
      })
      .addCase(downloadInfluencerLedgerFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Payment Monitoring
      .addCase(fetchPaymentMonitoring.fulfilled, (state, action) => {
        state.payments = {
          data: action.payload.payments || [],
          pagination: action.payload.pagination || null,
          summary: action.payload.summary || null,
        };
      })
      // Analytics
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.analytics = action.payload.data || action.payload;
      })
      // System Health
      .addCase(fetchSystemHealth.fulfilled, (state, action) => {
        state.systemHealth = action.payload.health || action.payload;
      });
  },
});

export const { clearError } = dashboardSlice.actions;
export default dashboardSlice.reducer;
