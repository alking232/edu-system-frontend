import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = {
  classrooms: [],
  classroom: null,
  loading: false,
  error: null,
};

// ✅ جلب الصفوف مع المرحلة فقط (بدون teacher)
export const fetchClassRooms = createAsyncThunk(
  "classrooms/fetchClassRooms",
  async (_, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        "/class-rooms?populate=educational_stage",
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ جلب صف واحد مع المرحلة ومعلم الصف والشعب (ومعلمي كل شعبة)
export const fetchSingleClassRoom = createAsyncThunk(
  "classrooms/fetchSingleClassRoom",
  async (id, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/class-rooms/${id}?populate[educational_stage]=true&populate[teacher]=true&populate[sections][populate]=teachers`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);
// ✅ حذف صف
export const deleteClassroom = createAsyncThunk(
  "classrooms/deleteClassroom",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/class-rooms/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ إضافة صف (بدون teacher)
export const addClassroom = createAsyncThunk(
  "classrooms/addClassroom",
  async (data, thunkAPI) => {
    try {
      const res = await axiosInstance.post(
        "/class-rooms?populate=educational_stage",
        { data },
      );
      return res.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ تعديل صف (بدون teacher)
export const updateClassroom = createAsyncThunk(
  "classrooms/updateClassroom",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const res = await axiosInstance.put(
        `/class-rooms/${documentId}?populate=educational_stage`,
        { data },
      );
      return res.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

const classroomsSlice = createSlice({
  name: "classrooms",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // ---------- جلب ----------
      .addCase(fetchClassRooms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchClassRooms.fulfilled, (state, action) => {
        state.loading = false;
        const data = action.payload;
        state.classrooms = Array.isArray(data) ? data : data?.data || [];
      })
      .addCase(fetchClassRooms.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message || "حدث خطأ";
      })

      // ---------- حذف ----------
      .addCase(deleteClassroom.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteClassroom.fulfilled, (state, action) => {
        state.loading = false;
        state.classrooms = state.classrooms.filter(
          (c) => c.documentId !== action.meta.arg,
        );
      })
      .addCase(deleteClassroom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      })

      // ---------- إضافة ----------
      .addCase(addClassroom.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addClassroom.fulfilled, (state, action) => {
        state.loading = false;
        state.classrooms.push(action.payload);
      })
      .addCase(addClassroom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل إضافة الصف";
      })

      // ---------- تعديل ----------
      .addCase(updateClassroom.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateClassroom.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.classrooms.findIndex(
          (c) => c.documentId === action.payload.documentId,
        );
        if (index !== -1) {
          state.classrooms[index] = action.payload;
        }
      })
      .addCase(updateClassroom.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload || action.error?.message || "فشل تعديل الصف";
      })
      .addCase(fetchSingleClassRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSingleClassRoom.fulfilled, (state, action) => {
        state.loading = false;
        state.classroom = action.payload;
      })
      .addCase(fetchSingleClassRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message || "حدث خطأ";
      });
  },
});

export const classroomsReducer = classroomsSlice.reducer;
