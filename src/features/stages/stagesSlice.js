import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll } from "../../lib/aggregate";

const initialState = {
  stages: [],
  stage: null,
  loading: false,
  error: null,
  // ✅ إحصاءات كامل الجدول (قائمة المراحل تُجلب بلا pageSize = سقف 25 افتراضي)
  stats: { total: 0, totalClasses: 0 },
  statsLoading: false,
};

// ✅ جلب مرحلة واحدة مع الصفوف والشعب التابعة لكل صف
export const fetchSingleStage = createAsyncThunk(
  "stages/fetchSingleStage",
  async (id, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/educational-stages/${id}?populate[class_rooms][populate]=sections`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ جلب المراحل مع عدد صفوف كل مرحلة
export const fetchStages = createAsyncThunk(
  "stages/fetchStages",
  async (_, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        "/educational-stages?populate=class_rooms"
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ حذف مرحلة
export const deleteStage = createAsyncThunk(
  "stages/deleteStage",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/educational-stages/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ تعديل مرحلة
export const updateStage = createAsyncThunk(
  "stages/updateStage",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/educational-stages/${documentId}?populate=class_rooms`,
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

// ✅ إضافة مرحلة
export const addStage = createAsyncThunk(
  "stages/addStage",
  async (data, thunkAPI) => {
    try {
      const res = await axiosInstance.post(
        "/educational-stages?populate=class_rooms",
        { data }
      );
      return res.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إحصاءات المراحل: عدد المراحل + عدد الصفوف الدراسية الكلي
// قبل: `stages.length` و`reduce(class_rooms.length)` على قائمة مسقوفة.
// عدد الصفوف يُقرأ مباشرة من /class-rooms (عدّ خفيف ودقيق).
export const fetchStageStats = createAsyncThunk(
  "stages/fetchStageStats",
  async (_, thunkAPI) => {
    try {
      const [total, totalClasses] = await Promise.all([
        countAll("/educational-stages"),
        countAll("/class-rooms"),
      ]);

      return { total, totalClasses };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const stagesSlice = createSlice({
  name: "stages",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStageStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchStageStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchStageStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      // ---------- جلب ----------
      // ---------- جلب مرحلة واحدة ----------
      .addCase(fetchSingleStage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSingleStage.fulfilled, (state, action) => {
        state.loading = false;
        state.stage = action.payload;
      })
      .addCase(fetchSingleStage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(fetchStages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStages.fulfilled, (state, action) => {
        state.loading = false;
        state.stages = action.payload;
      })
      .addCase(fetchStages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message || "حدث خطأ";
      })

      // ---------- حذف ----------
      .addCase(deleteStage.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteStage.fulfilled, (state, action) => {
        state.loading = false;
        state.stages = state.stages.filter(
          (stage) => stage.documentId !== action.meta.arg
        );
      })
      .addCase(deleteStage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      })

      // ---------- تعديل ----------
      .addCase(updateStage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateStage.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.stages.findIndex(
          (stage) => stage.documentId === action.payload.documentId
        );
        if (index !== -1) {
          state.stages[index] = action.payload;
        }
      })
      .addCase(updateStage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل المرحلة";
      })

      // ---------- إضافة ----------
      .addCase(addStage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addStage.fulfilled, (state, action) => {
        state.loading = false;
        state.stages.push(action.payload);
      })
      .addCase(addStage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل إضافة المرحلة";
      });
  },
});

export const stagesReducer = stagesSlice.reducer;