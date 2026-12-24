import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = {
  grades: [],
  loading: false,
  error: null,
};

export const fetchGrades = createAsyncThunk(
  "grades/fetchGrades",
  async (_, thunkAPI) => {
    try {
      const response = await axiosInstance.get("/grades");
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

export const deleteGrade = createAsyncThunk(
  "grades/deleteGrade",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/grades/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

export const updateGrade = createAsyncThunk(
  "grades/updateGrade",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(`/grades/${documentId}`, { data });
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

export const addGrade = createAsyncThunk(
  "grades/addGrade",
  async (data, thunkAPI) => {
    try {
      const res = await axiosInstance.post("/grades", { data });
      return res.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

const gradesSlice = createSlice({
  name: "grades",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // ---------- جلب الدرجات ----------
      .addCase(fetchGrades.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGrades.fulfilled, (state, action) => {
        state.loading = false;
        state.grades = action.payload;
      })
      .addCase(fetchGrades.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message || "حدث خطأ";
      })

      // ---------- حذف درجة ----------
      .addCase(deleteGrade.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteGrade.fulfilled, (state, action) => {
        state.loading = false;
        state.grades = state.grades.filter(
          (grade) => grade.documentId !== action.meta.arg
        );
      })
      .addCase(deleteGrade.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error || "فشل الحذف";
      })

      // ---------- تعديل درجة (مرة واحدة فقط!) ----------
      .addCase(updateGrade.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateGrade.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.grades.findIndex(
          (grade) => grade.documentId === action.payload.documentId
        );
        if (index !== -1) {
          state.grades[index] = action.payload;
        }
      })
      .addCase(updateGrade.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل الدرجة";
      })

      // ---------- إضافة درجة ----------
      .addCase(addGrade.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addGrade.fulfilled, (state, action) => {
        state.loading = false;
        state.grades.push(action.payload);
      })
      .addCase(addGrade.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل إضافة الدرجة";
      });
  },
});

export const gradesReducer = gradesSlice.reducer;