import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = {
  subjects: [],
  loading: false,
  error: null,
};

// ✅ جلب المواد
export const fetchSubjects = createAsyncThunk(
  "subjects/fetchSubjects",
  async (_, thunkAPI) => {
    try {
      const response = await axiosInstance.get("/subjects?populate=*");
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إضافة مادة
export const addSubject = createAsyncThunk(
  "subjects/addSubject",
  async (data, thunkAPI) => { 
    try {
      const response = await axiosInstance.post("/subjects?populate=*", { data });
      
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ تعديل مادة
export const updateSubject = createAsyncThunk(
  "subjects/updateSubject",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/subjects/${documentId}?populate=*`, 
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

// ✅ حذف مادة
export const deleteSubject = createAsyncThunk(
  "subjects/deleteSubject",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/subjects/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const subjectsSlice = createSlice({
  name: "subjects",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // ---------- جلب ----------
      .addCase(fetchSubjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSubjects.fulfilled, (state, action) => {
        state.loading = false;
        const data = action.payload;
        state.subjects = Array.isArray(data) ? data : data?.data || [];
      })
      .addCase(fetchSubjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })

      // ---------- إضافة ----------
      .addCase(addSubject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addSubject.fulfilled, (state, action) => {
        state.loading = false;
        state.subjects.push(action.payload);
      })
      .addCase(addSubject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل إضافة المادة";
      })

      // ---------- تعديل ----------
      .addCase(updateSubject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateSubject.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.subjects.findIndex(
          (s) => s.documentId === action.payload.documentId
        );
        if (index !== -1) {
          state.subjects[index] = action.payload;
        }
      })
      .addCase(updateSubject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل المادة";
      })

      // ---------- حذف ----------
      .addCase(deleteSubject.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteSubject.fulfilled, (state, action) => {
        state.loading = false;  // ← كان true (خطأ)
        state.subjects = state.subjects.filter(  // ← يجب إسناد النتيجة
          (s) => s.documentId !== action.meta.arg
        );
      })
      .addCase(deleteSubject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const subjectsReducer = subjectsSlice.reducer;