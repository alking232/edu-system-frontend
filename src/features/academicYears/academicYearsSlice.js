import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import getErrorMessages
 from "../../api/getErrorMessages
s";
const initialState = {
  academicYears: [],
  current: null,
  loading: false,
  error: null,
};

// ✅ جلب السنوات الدراسية
export const fetchAcademicYears = createAsyncThunk(
  "academicYears/fetchAcademicYears",
  async (_, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        "/academic-years?sort=name:asc&pagination[pageSize]=100&populate[invoice_types]=true"
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessages
(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إضافة سنة دراسية
export const addAcademicYear = createAsyncThunk(
  "academicYears/addAcademicYear",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post("/academic-years", { data });
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
getErrorMessages
(error) || error.message || "حدث خطأ"

      );
    }
  }
);

// ✅ تعديل سنة دراسية
export const updateAcademicYear = createAsyncThunk(
  "academicYears/updateAcademicYear",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/academic-years/${documentId}`,
        { data }
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
getErrorMessages
(error) || error.message || "حدث خطأ"

      );
    }
  }
);

// ✅ حذف سنة دراسية
export const deleteAcademicYear = createAsyncThunk(
  "academicYears/deleteAcademicYear",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/academic-years/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
getErrorMessages(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const academicYearsSlice = createSlice({
  name: "academicYears",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAcademicYears.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAcademicYears.fulfilled, (state, action) => {
        state.loading = false;
        state.academicYears = action.payload || [];
      })
      .addCase(fetchAcademicYears.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(addAcademicYear.fulfilled, (state, action) => {
        state.academicYears.push(action.payload);
      })
      .addCase(updateAcademicYear.fulfilled, (state, action) => {
        const index = state.academicYears.findIndex(
          (y) => y.documentId === action.payload.documentId
        );
        if (index !== -1) state.academicYears[index] = action.payload;
      })
      .addCase(deleteAcademicYear.fulfilled, (state, action) => {
        state.academicYears = state.academicYears.filter(
          (y) => y.documentId !== action.meta.arg
        );
      });
  },
});

export const academicYearsReducer = academicYearsSlice.reducer;