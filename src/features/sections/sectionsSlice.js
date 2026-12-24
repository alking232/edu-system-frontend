import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = {
  sections: [],
  section: null,
  loading: false,
  error: null,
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
        error.response?.data?.error?.message || error.message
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
        error.response?.data?.error?.message || error.message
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
        error.response?.data?.error?.message || error.message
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
        error.response?.data?.error?.message || error.message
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
        error.response?.data?.error?.message || error.message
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