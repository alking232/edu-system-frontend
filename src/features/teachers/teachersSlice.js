import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll, fetchAllRows } from "../../lib/aggregate";

const initialState = {
  teachers: [],
  current: null,
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
  // ✅ إحصاءات كامل الجدول (لا تتأثر بالصفحة الحالية)
  stats: { total: 0, male: 0, female: 0, withSubjects: 0, complete: true },
  statsLoading: false,
};

// ✅ كائن populate (لاستخدامه داخل URLSearchParams)
const LIST_POPULATE_OBJ = {
  "populate[sections]": "true",
  "populate[subjects]": "true",
};

// ✅ string (لاستخدامه في POST/PUT)
const LIST_POPULATE_STR =
  "populate[sections]=true&populate[subjects]=true";

// ✅ جلب المعلمين مع Server-side Pagination
export const fetchTeachers = createAsyncThunk(
  "teachers/fetchTeachers",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "name:asc",
        ...LIST_POPULATE_OBJ,
        ...filters,
      });

      const response = await axiosInstance.get(`/teachers?${params}`);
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

// ✅ جلب معلم واحد (للتعديل)
export const fetchTeacherById = createAsyncThunk(
  "teachers/fetchTeacherById",
  async (documentId, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/teachers/${documentId}?${LIST_POPULATE_STR}`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إضافة معلم
export const addTeacher = createAsyncThunk(
  "teachers/addTeacher",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post(
        `/teachers?${LIST_POPULATE_STR}`,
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

// ✅ تعديل معلم
export const updateTeacher = createAsyncThunk(
  "teachers/updateTeacher",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/teachers/${documentId}?${LIST_POPULATE_STR}`,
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

// ✅ حذف معلم
export const deleteTeacher = createAsyncThunk(
  "teachers/deleteTeacher",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/teachers/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إحصاءات المعلمين على كامل الجدول
// قبل: كانت تُحسب من `teachers` أي الصفحة الحالية (20 معلماً).
export const fetchTeacherStats = createAsyncThunk(
  "teachers/fetchTeacherStats",
  async (_, thunkAPI) => {
    try {
      const [total, male, female] = await Promise.all([
        countAll("/teachers"),
        countAll("/teachers", "&filters[sex][$eq]=male"),
        countAll("/teachers", "&filters[sex][$eq]=female"),
      ]);

      // «لديهم مواد» يحتاج العلاقات — المعلمون مئات كحد أقصى فالمسح مقبول
      const { rows, complete } = await fetchAllRows("/teachers", {
        filters: "&populate[subjects]=true",
      });
      const withSubjects = rows.filter(
        (t) => Array.isArray(t.subjects) && t.subjects.length > 0
      ).length;

      return { total, male, female, withSubjects, complete };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const teachersSlice = createSlice({
  name: "teachers",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTeacherStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchTeacherStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchTeacherStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      // ===== Server-side Pagination =====
      .addCase(fetchTeachers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTeachers.fulfilled, (state, action) => {
        state.loading = false;
        state.teachers = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchTeachers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      // ===== جلب معلم واحد =====
      .addCase(fetchTeacherById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTeacherById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchTeacherById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      // ===== إضافة =====
      .addCase(addTeacher.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addTeacher.fulfilled, (state, action) => {
        state.loading = false;
        state.teachers.unshift(action.payload);
      })
      .addCase(addTeacher.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشلت إضافة المعلم";
      })
      // ===== تعديل =====
      .addCase(updateTeacher.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateTeacher.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.teachers.findIndex(
          (t) => t.documentId === action.payload.documentId
        );
        if (index !== -1) state.teachers[index] = action.payload;
      })
      .addCase(updateTeacher.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل المعلم";
      })
      // ===== حذف =====
      .addCase(deleteTeacher.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteTeacher.fulfilled, (state, action) => {
        state.loading = false;
        state.teachers = state.teachers.filter(
          (t) => t.documentId !== action.meta.arg
        );
      })
      .addCase(deleteTeacher.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const teachersReducer = teachersSlice.reducer;