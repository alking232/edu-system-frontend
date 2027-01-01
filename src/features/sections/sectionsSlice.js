import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll, sumAll } from "../../lib/aggregate";

const initialState = {
  sections: [],
  section: null,
  loading: false,
  error: null,
  // ✅ إحصاءات كامل الجدول (القائمة نفسها مسقوفة عند 100)
  stats: { total: 0, totalCapacity: 0, complete: true },
  statsLoading: false,
};

// ✅ populate موحد للقائمة والإضافة والتعديل (الصف + المرحلة + المعلمون)
const LIST_POPULATE =
  "populate[class_room][populate]=educational_stage&populate[teachers]=true";

// ✅ جلب شعبة واحدة مع الصف والمرحلة ومعلمي الشعبة
export const fetchSingleSection = createAsyncThunk(
  "sections/fetchSingleSection",
  async (id, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/sections/${id}?populate[class_room][populate]=educational_stage&populate[teachers]=true`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ جلب الشعب مع الصف والمرحلة والمعلمين داخله
export const fetchSections = createAsyncThunk(
  "sections/fetchSections",
  async (_, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/sections?${LIST_POPULATE}&pagination[pageSize]=100`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إضافة شعبة
export const addSection = createAsyncThunk(
  "sections/addSection",
  async (data, thunkAPI) => {
    try {
      const res = await axiosInstance.post(`/sections?${LIST_POPULATE}`, { data });
      return res.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ تعديل شعبة
export const updateSection = createAsyncThunk(
  "sections/updateSection",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const res = await axiosInstance.put(
        `/sections/${documentId}?${LIST_POPULATE}`,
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

// ✅ حذف شعبة
export const deleteSection = createAsyncThunk(
  "sections/deleteSection",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/sections/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إحصاءات الشعب على كامل الجدول (عدد + سعة استيعابية)
// قبل: `sections.length` و`reduce(capacity)` على قائمة مسقوفة عند 100 صف.
export const fetchSectionStats = createAsyncThunk(
  "sections/fetchSectionStats",
  async (_, thunkAPI) => {
    try {
      const [total, capacity] = await Promise.all([
        countAll("/sections"),
        sumAll("/sections", "capacity"),
      ]);

      return {
        total,
        totalCapacity: capacity.value,
        complete: capacity.complete,
      };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const sectionsSlice = createSlice({
  name: "sections",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSectionStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchSectionStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchSectionStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      // ---------- جلب شعبة واحدة ----------
      .addCase(fetchSingleSection.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSingleSection.fulfilled, (state, action) => {
        state.loading = false;
        state.section = action.payload;
      })
      .addCase(fetchSingleSection.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      // ---------- جلب القائمة ----------
      .addCase(fetchSections.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSections.fulfilled, (state, action) => {
        state.loading = false;
        const data = action.payload;
        state.sections = Array.isArray(data) ? data : data?.data || [];
      })
      .addCase(fetchSections.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message || "حدث خطأ";
      })
      // ---------- إضافة ----------
      .addCase(addSection.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addSection.fulfilled, (state, action) => {
        state.loading = false;
        state.sections.push(action.payload);
      })
      .addCase(addSection.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل إضافة الشعبة";
      })
      // ---------- تعديل ----------
      .addCase(updateSection.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateSection.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.sections.findIndex(
          (s) => s.documentId === action.payload.documentId
        );
        if (index !== -1) {
          state.sections[index] = action.payload;
        }
      })
      .addCase(updateSection.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل الشعبة";
      })
      // ---------- حذف ----------
      .addCase(deleteSection.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteSection.fulfilled, (state, action) => {
        state.loading = false;
        state.sections = state.sections.filter(
          (s) => s.documentId !== action.meta.arg
        );
      })
      .addCase(deleteSection.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const sectionsReducer = sectionsSlice.reducer;