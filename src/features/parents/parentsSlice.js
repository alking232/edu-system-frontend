import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll, fetchAllRows } from "../../lib/aggregate";

const initialState = {
  parents: [],
  parent: null,
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
  // ✅ إحصاءات كامل الجدول (لا تتأثر بالصفحة الحالية)
  stats: { total: 0, withChildren: 0, linkedStudents: 0, complete: true },
  statsLoading: false,
};

const LIST_POPULATE_OBJ = {
  "populate[father_of]": "true",
  "populate[mother_of]": "true",
};

// ✅ نفس حقول الـ populate أعلاه لكن كنص — تُستخدم في add/update
// (كانت تُستدعى باسم LIST_POPULATE وهو غير معرّف → ReferenceError عند الحفظ)
const LIST_POPULATE_STR =
  "populate[father_of]=true&populate[mother_of]=true";

// ✅ جلب أولياء الأمور مع Server-side Pagination
export const fetchParents = createAsyncThunk(
  "parents/fetchParents",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
const params = new URLSearchParams({
  "pagination[page]": page,
  "pagination[pageSize]": pageSize,
  sort: "name:asc",
  ...LIST_POPULATE_OBJ,
  ...filters,
});

      const response = await axiosInstance.get(`/parents?${params}`);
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

// ✅ إضافة ولي أمر
export const addParent = createAsyncThunk(
  "parents/addParent",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post(`/parents?${LIST_POPULATE_STR}`, { data });
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ تعديل ولي أمر
export const updateParent = createAsyncThunk(
  "parents/updateParent",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/parents/${documentId}?${LIST_POPULATE_STR}`,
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

// ✅ حذف ولي أمر
export const deleteParent = createAsyncThunk(
  "parents/deleteParent",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/parents/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إحصاءات أولياء الأمور على كامل الجدول
// قبل: كانت تُحسب من `parents` أي الصفحة الحالية (20 ولي أمر).
export const fetchParentStats = createAsyncThunk(
  "parents/fetchParentStats",
  async (_, thunkAPI) => {
    try {
      const total = await countAll("/parents");

      // نحتاج العلاقات (الأطفال) لكل الأولياء — نسحبهم على صفحات آمنة
      const { rows, complete } = await fetchAllRows("/parents", {
        filters: `&${LIST_POPULATE_STR}`,
      });

      const childrenOf = (p) => [...(p.father_of || []), ...(p.mother_of || [])];
      const withChildren = rows.filter((p) => childrenOf(p).length > 0).length;

      // ✅ أبناء «مميّزون» (بلا تكرار): الطالب الذي له أب وأم معاً كان يُحسب
      // مرتين في مجموع الروابط، فكان الرقم 2000 بدل 1000 طالب فعلي.
      const linkedStudents = new Set(
        rows.flatMap((p) => childrenOf(p).map((c) => c?.documentId)).filter(Boolean)
      ).size;

      return { total, withChildren, linkedStudents, complete };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const parentsSlice = createSlice({
  name: "parents",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchParentStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchParentStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchParentStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      // ===== Server-side Pagination =====
      .addCase(fetchParents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchParents.fulfilled, (state, action) => {
        state.loading = false;
        state.parents = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchParents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      // ===== إضافة =====
      .addCase(addParent.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addParent.fulfilled, (state, action) => {
        state.loading = false;
        state.parents.unshift(action.payload);
      })
      .addCase(addParent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشلت إضافة ولي الأمر";
      })
      // ===== تعديل =====
      .addCase(updateParent.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateParent.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.parents.findIndex(
          (p) => p.documentId === action.payload.documentId
        );
        if (index !== -1) state.parents[index] = action.payload;
        if (state.parent?.documentId === action.payload.documentId) {
          state.parent = action.payload;
        }
      })
      .addCase(updateParent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل ولي الأمر";
      })
      // ===== حذف =====
      .addCase(deleteParent.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteParent.fulfilled, (state, action) => {
        state.loading = false;
        state.parents = state.parents.filter(
          (p) => p.documentId !== action.meta.arg
        );
      })
      .addCase(deleteParent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const parentsReducer = parentsSlice.reducer;