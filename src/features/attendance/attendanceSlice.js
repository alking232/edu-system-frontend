import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll } from "../../lib/aggregate";

const initialState = {
  attendances: [],
  monthlyReport: [],
  reportMeta: null, // ← أضف هذا السطر
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
  // ✅ إحصاءات كامل الجدول (لا تتأثر بالصفحة الحالية)
  stats: { total: 0, present: 0, absent: 0, late: 0, excused: 0, rate: 0 },
  statsLoading: false,
};

// ✅ تحويل إلى object
const LIST_POPULATE_OBJ = {
  "populate[student]": "true",
  "populate[section][populate]": "class_room",
};

// ✅ string للاستخدام في POST/PUT
const LIST_POPULATE_STR =
  "populate[student]=true&populate[section][populate]=class_room";

// ✅ جلب سجلات الحضور مع Server-side Pagination
export const fetchAttendances = createAsyncThunk(
  "attendance/fetchAttendances",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "date:desc",
        ...LIST_POPULATE_OBJ,
        ...filters,
      });

      const response = await axiosInstance.get(`/attendances?${params}`);
      return {
        data: response.data.data,
        pagination: response.data.meta.pagination,
      };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);
export const fetchAttendanceByMonth = createAsyncThunk(
  "attendance/fetchByMonth",
  async ({ year, month, sectionId }, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        year: String(year),
        month: String(month),
        ...(sectionId && { sectionId }),
      });

      const response = await axiosInstance.get(
        `/attendances/monthly-report?${params}`,
        { timeout: 30000 },
      );

      return {
        data: response.data.data,
        meta: response.data.meta,
      };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);
// ✅ إضافة سجل حضور
export const addAttendance = createAsyncThunk(
  "attendance/addAttendance",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post(
        `/attendances?${LIST_POPULATE_STR}`,
        { data },
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ تعديل سجل حضور
export const updateAttendance = createAsyncThunk(
  "attendance/updateAttendance",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/attendances/${documentId}?${LIST_POPULATE_STR}`,
        { data },
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ حذف سجل حضور
export const deleteAttendance = createAsyncThunk(
  "attendance/deleteAttendance",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/attendances/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ إحصاءات الحضور على كامل الجدول
// قبل: كانت تُحسب من `attendances` أي الصفحة الحالية، وكانت البطاقات
// مكتوباً عليها «(الصفحة)» صراحةً.
// النطاق: فلتر التاريخ + الشعبة (سياق الصفحة)، ولا يتأثر بالبحث أو حالة الحضور
// ولا برقم الصفحة.
export const fetchAttendanceStats = createAsyncThunk(
  "attendance/fetchAttendanceStats",
  async ({ dateFrom = "", dateTo = "", section = "" } = {}, thunkAPI) => {
    try {
      const scope =
        (dateFrom ? `&filters[date][$gte]=${dateFrom}` : "") +
        (dateTo ? `&filters[date][$lte]=${dateTo}` : "") +
        (section ? `&filters[section][documentId][$eq]=${section}` : "");

      const [total, present, absent, late, excused] = await Promise.all([
        countAll("/attendances", scope),
        countAll("/attendances", `&filters[attend_status][$eq]=present${scope}`),
        countAll("/attendances", `&filters[attend_status][$eq]=absent${scope}`),
        countAll("/attendances", `&filters[attend_status][$eq]=late${scope}`),
        countAll("/attendances", `&filters[attend_status][$eq]=excused${scope}`),
      ]);

      const rate =
        total > 0 ? Math.round(((present + late) / total) * 100) : 0;

      return { total, present, absent, late, excused, rate };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const attendanceSlice = createSlice({
  name: "attendance",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAttendanceStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchAttendanceStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchAttendanceStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      .addCase(fetchAttendances.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAttendances.fulfilled, (state, action) => {
        state.loading = false;
        state.attendances = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchAttendances.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(fetchAttendanceByMonth.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.monthlyReport = [];
      })
      .addCase(fetchAttendanceByMonth.fulfilled, (state, action) => {
        state.loading = false;
        state.monthlyReport = action.payload.data;
        state.reportMeta = action.payload.meta; // ← أضف هذا
      })
      .addCase(fetchAttendanceByMonth.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(addAttendance.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addAttendance.fulfilled, (state, action) => {
        state.loading = false;
        state.attendances.unshift(action.payload);
      })
      .addCase(addAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل إضافة سجل الحضور";
      })
      .addCase(updateAttendance.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateAttendance.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.attendances.findIndex(
          (a) => a.documentId === action.payload.documentId,
        );
        if (index !== -1) state.attendances[index] = action.payload;
      })
      .addCase(updateAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل سجل الحضور";
      })
      .addCase(deleteAttendance.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteAttendance.fulfilled, (state, action) => {
        state.loading = false;
        state.attendances = state.attendances.filter(
          (a) => a.documentId !== action.meta.arg,
        );
      })
      .addCase(deleteAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const attendanceReducer = attendanceSlice.reducer;
