import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll, fetchAllRows } from "../../lib/aggregate";

const initialState = {
  marks: [],
  examMarks: [],
  studentMarks: [],  
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
  // ✅ إحصاءات كامل الجدول. avgPct/passCount/failCount = null حتى يُحدَّد امتحان
  stats: {
    total: 0,
    avgPct: null,
    passCount: null,
    failCount: null,
    scoped: false,
    complete: true,
  },
  statsLoading: false,
};

// ✅ تحويل إلى object (ليس string)
const LIST_POPULATE_OBJ = {
  "populate[student]": "true",
  "populate[exam][populate][subject]": "true",
  "populate[exam][populate][section]": "true",
};

// ✅ string للاستخدام في POST/PUT
const LIST_POPULATE_STR =
  "populate[student]=true&populate[exam][populate][subject]=true&populate[exam][populate][section]=true";

// ✅ جلب العلامات مع Server-side Pagination
export const fetchMarks = createAsyncThunk(
  "marks/fetchMarks",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "createdAt:desc",
        ...LIST_POPULATE_OBJ,
        ...filters,
      });

      const response = await axiosInstance.get(`/marks?${params}`);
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
// ✅ جلب علامات امتحان معين (مع بيانات الطالب)
export const fetchMarksByExam = createAsyncThunk(
  "marks/fetchMarksByExam",
  async (examId, thunkAPI) => {
    try {
      const LIST_POPULATE_STR =
        "populate[student]=true&populate[exam][populate][subject]=true&populate[exam][populate][section]=true";

      const first = await axiosInstance.get(
        `/marks?filters[exam][documentId][$eq]=${examId}&${LIST_POPULATE_STR}&sort=mark_obtained:desc&pagination[page]=1&pagination[pageSize]=100`
      );
      const pageCount = first.data.meta?.pagination?.pageCount || 1;

      const rest =
        pageCount > 1
          ? await Promise.all(
              Array.from({ length: pageCount - 1 }, (_, i) =>
                axiosInstance.get(
                  `/marks?filters[exam][documentId][$eq]=${examId}&${LIST_POPULATE_STR}&sort=mark_obtained:desc&pagination[page]=${i + 2}&pagination[pageSize]=100`
                )
              )
            )
          : [];

      return [...first.data.data, ...rest.flatMap((r) => r.data.data)];
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);
// ✅ جلب كل علامات طالب معين (مع بيانات الامتحان والمادة)
export const fetchMarksByStudent = createAsyncThunk(
  "marks/fetchMarksByStudent",
  async (studentId, thunkAPI) => {
    try {
      const LIST_POPULATE_STR =
        "populate[exam][populate][subject]=true&populate[exam][populate][section][populate]=class_room";

      const first = await axiosInstance.get(
        `/marks?filters[student][documentId][$eq]=${studentId}&${LIST_POPULATE_STR}&sort=exam.exam_date:desc&pagination[page]=1&pagination[pageSize]=100`
      );
      const pageCount = first.data.meta?.pagination?.pageCount || 1;

      const rest =
        pageCount > 1
          ? await Promise.all(
              Array.from({ length: pageCount - 1 }, (_, i) =>
                axiosInstance.get(
                  `/marks?filters[student][documentId][$eq]=${studentId}&${LIST_POPULATE_STR}&sort=exam.exam_date:desc&pagination[page]=${i + 2}&pagination[pageSize]=100`,
                  { timeout: 15000 }
                )
              )
            )
          : [];

      return [...first.data.data, ...rest.flatMap((r) => r.data.data)];
    } catch (error) {
      if (error.code === "ECONNABORTED") {
        return thunkAPI.rejectWithValue("انتهت مهلة الطلب");
      }
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);
// ✅ رصد علامة
export const addMark = createAsyncThunk(
  "marks/addMark",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post(`/marks?${LIST_POPULATE_STR}`, { data });
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ تعديل علامة
export const updateMark = createAsyncThunk(
  "marks/updateMark",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/marks/${documentId}?${LIST_POPULATE_STR}`,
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

// ✅ حذف علامة
export const deleteMark = createAsyncThunk(
  "marks/deleteMark",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/marks/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إحصاءات العلامات على كامل الجدول
// قبل: المعدل والناجحون والراسبون كانوا يُحسبون من الصفحة الحالية (20 علامة).
// ملاحظة: النسبة تحتاج العلامة العظمى الموجودة في علاقة الامتحان، وحسابها
// على عشرات الآلاف من العلامات في الواجهة مكلف جداً — لذلك تُحسب بدقة
// على نطاق الامتحان المحدد. بلا امتحان محدد نُعيد العدد فقط (scoped=false)
// وتُظهر البطاقات «—» بدل رقم خاطئ.
export const fetchMarkStats = createAsyncThunk(
  "marks/fetchMarkStats",
  async ({ examId } = {}, thunkAPI) => {
    try {
      const scope = examId
        ? `&filters[exam][documentId][$eq]=${examId}`
        : "";
      const total = await countAll("/marks", scope);

      if (!examId) {
        return { total, avgPct: null, passCount: null, failCount: null, scoped: false };
      }

      const { rows, complete } = await fetchAllRows("/marks", {
        filters: `&populate[exam]=true${scope}`,
      });

      const pcts = rows
        .map((m) => {
          const max = m.exam?.max_mark;
          const obtained = m.mark_obtained;
          return typeof obtained === "number" && typeof max === "number" && max > 0
            ? Math.round((obtained / max) * 100)
            : null;
        })
        .filter((p) => p !== null);

      const passCount = pcts.filter((p) => p >= 50).length;
      const failCount = pcts.filter((p) => p < 50).length;
      const avgPct = pcts.length
        ? Math.round(pcts.reduce((sum, p) => sum + p, 0) / pcts.length)
        : null;

      return { total, avgPct, passCount, failCount, scoped: true, complete };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const marksSlice = createSlice({
  name: "marks",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarkStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchMarkStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchMarkStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      .addCase(fetchMarks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMarks.fulfilled, (state, action) => {
        state.loading = false;
        state.marks = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchMarks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
            .addCase(fetchMarksByExam.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.examMarks = [];
      })
      .addCase(fetchMarksByExam.fulfilled, (state, action) => {
        state.loading = false;
        state.examMarks = action.payload || [];
      })
      .addCase(fetchMarksByExam.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
            .addCase(fetchMarksByStudent.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.studentMarks = [];
      })
      .addCase(fetchMarksByStudent.fulfilled, (state, action) => {
        state.loading = false;
        state.studentMarks = action.payload || [];
      })
      .addCase(fetchMarksByStudent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(addMark.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addMark.fulfilled, (state, action) => {
        state.loading = false;
        state.marks.unshift(action.payload);
      })
      .addCase(addMark.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل رصد العلامة";
      })
      .addCase(updateMark.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateMark.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.marks.findIndex(
          (m) => m.documentId === action.payload.documentId
        );
        if (index !== -1) state.marks[index] = action.payload;
      })
      .addCase(updateMark.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل العلامة";
      })
      .addCase(deleteMark.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteMark.fulfilled, (state, action) => {
        state.loading = false;
        state.marks = state.marks.filter(
          (m) => m.documentId !== action.meta.arg
        );
      })
      .addCase(deleteMark.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const marksReducer = marksSlice.reducer;