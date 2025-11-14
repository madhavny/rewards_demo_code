import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  scannedQR: "",
  isVerified: false,
};

const qrSlice = createSlice({
  name: "qrReducer",
  initialState,
  reducers: {
    setQR: (state, action) => {
      state.scannedQR = action.payload;
    },
    clearQR: (state) => {
      state.scannedQR = null;
      state.isVerified = false;
    },
  },
});

export const { setQR, clearQR } = qrSlice.actions;
export default qrSlice.reducer;
