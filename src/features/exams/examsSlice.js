import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = {
  exams: [],
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
};

// ✅ تحويل إلى object
const LIST_POPULATE_OBJ = {
  "populate[subject]": "true",
  "populate[section][populate]": "class_room",
};

// ✅ string للاستخدام في POST/PUT
const LIST_POPULATE_STR =
  "populate[subject]=true&populate[section][populate]=class_room";

// ✅ جلب الامتحانات مع Server-side Pagination
export const fetchExams = createAsyncThunk(
  "exams/fetchExams",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "exam_date:desc",
        ...LIST_POPULATE_OBJ,
        ...filters,
      });

      const response = await axiosInstance.get(`/exams?${params}`);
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
// ✅ جلب امتحان واحد مع المادة والشعبة والصف والمرحلة
export const fetchExamById = createAsyncThunk(
  "exams/fetchExamById",
  async (id, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/exams/${id}?populate[subject]=true&populate[section][populate][class_room][populate]=educational_stage`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);
// ✅ إضافة امتحان
export const addExam = createAsyncThunk(
  "exams/addExam",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post(`/exams?${LIST_POPULATE_STR}`, { data });
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ تعديل امتحان
export const updateExam = createAsyncThunk(
  "exams/updateExam",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/exams/${documentId}?${LIST_POPULATE_STR}`,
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

// ✅ حذف امتحان
export const deleteExam = createAsyncThunk(
  "exams/deleteExam",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/exams/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const examsSlice = createSlice({
  name: "exams",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchExams.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExams.fulfilled, (state, action) => {
        state.loading = false;
        state.exams = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchExams.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
            // ---------- جلب امتحان واحد ----------
      .addCase(fetchExamById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchExamById.fulfilled, (state, action) => {
        state.loading = false;
        state.exam = action.payload;
      })
      .addCase(fetchExamById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(addExam.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addExam.fulfilled, (state, action) => {
        state.loading = false;
        state.exams.unshift(action.payload);
      })
      .addCase(addExam.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشلت إضافة الامتحان";
      })
      .addCase(updateExam.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateExam.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.exams.findIndex(
          (e) => e.documentId === action.payload.documentId
        );
        if (index !== -1) state.exams[index] = action.payload;
      })
      .addCase(updateExam.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل الامتحان";
      })
      .addCase(deleteExam.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteExam.fulfilled, (state, action) => {
        state.loading = false;
        state.exams = state.exams.filter(
          (e) => e.documentId !== action.meta.arg
        );
      })
      .addCase(deleteExam.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const examsReducer = examsSlice.reducer;