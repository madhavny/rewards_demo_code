import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  stockFlag: 0,
  stockOutButton : "" ,
};

const stockFlagSlice = createSlice({
  name: "stockFlagReducer",
  initialState,
  reducers: {
    stockInFlag: (state, action) => {
      state.stockFlag = action.payload;
    },
    stockOutButtonFlag : (state,action) =>{
      state.stockOutButton = action.payload
    }
  },
});

export const { stockInFlag ,stockOutButtonFlag} = stockFlagSlice.actions;
export default stockFlagSlice.reducer;
