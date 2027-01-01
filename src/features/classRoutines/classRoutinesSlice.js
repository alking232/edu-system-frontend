import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = {
  classRoutines: [],
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
};

// ✅ تحويل إلى object
const LIST_POPULATE_OBJ = {
  "populate[section][populate]": "class_room",
  "populate[subject]": "true",
  "populate[teacher]": "true",
};

// ✅ string للاستخدام في POST/PUT
const LIST_POPULATE_STR =
  "populate[section][populate]=class_room&populate[subject]=true&populate[teacher]=true";

// ✅ جلب الجدول الدراسي مع Server-side Pagination
export const fetchClassRoutines = createAsyncThunk(
  "classRoutines/fetchClassRoutines",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "period_number:asc",
        ...LIST_POPULATE_OBJ,
        ...filters,
      });

      const response = await axiosInstance.get(`/class-routines?${params}`);
      return {
        data: response.data.data,
        pagination: response.data.meta.pagination,
      };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إضافة حصة
export const addClassRoutine = createAsyncThunk(
  "classRoutines/addClassRoutine",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post(
        `/class-routines?${LIST_POPULATE_STR}`,
        { data }
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ تعديل حصة
export const updateClassRoutine = createAsyncThunk(
  "classRoutines/updateClassRoutine",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/class-routines/${documentId}?${LIST_POPULATE_STR}`,
        { data }
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ حذف حصة
export const deleteClassRoutine = createAsyncThunk(
  "classRoutines/deleteClassRoutine",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/class-routines/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const classRoutinesSlice = createSlice({
  name: "classRoutines",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchClassRoutines.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchClassRoutines.fulfilled, (state, action) => {
        state.loading = false;
        state.classRoutines = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchClassRoutines.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(addClassRoutine.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addClassRoutine.fulfilled, (state, action) => {
        state.loading = false;
        state.classRoutines.unshift(action.payload);
      })
      .addCase(addClassRoutine.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشلت إضافة الحصة";
      })
      .addCase(updateClassRoutine.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateClassRoutine.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.classRoutines.findIndex(
          (r) => r.documentId === action.payload.documentId
        );
        if (index !== -1) state.classRoutines[index] = action.payload;
      })
      .addCase(updateClassRoutine.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل الحصة";
      })
      .addCase(deleteClassRoutine.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteClassRoutine.fulfilled, (state, action) => {
        state.loading = false;
        state.classRoutines = state.classRoutines.filter(
          (r) => r.documentId !== action.meta.arg
        );
      })
      .addCase(deleteClassRoutine.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const classRoutinesReducer = classRoutinesSlice.reducer;