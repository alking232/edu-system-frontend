import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = { admins: [], loading: false, error: null };

// ✅ جلب المدراء
export const fetchAdmins = createAsyncThunk("admins/fetchAdmins", async (_, thunkAPI) => {
  try {
    const response = await axiosInstance.get("/school-admins?pagination[pageSize]=100");
    return response.data.data;
  } catch (error) {
    return thunkAPI.rejectWithValue(getErrorMessage(error) || error.message || "حدث خطأ");
  }
});

// ✅ إضافة مدير
export const addAdmin = createAsyncThunk("admins/addAdmin", async (data, thunkAPI) => {
  try {
    const response = await axiosInstance.post("/school-admins", { data });
    return response.data.data;
  } catch (error) {
    return thunkAPI.rejectWithValue(getErrorMessage(error) || error.message || "حدث خطأ");
  }
});

// ✅ تعديل مدير
export const updateAdmin = createAsyncThunk("admins/updateAdmin", async ({ documentId, data }, thunkAPI) => {
  try {
    const response = await axiosInstance.put(`/school-admins/${documentId}`, { data });
    return response.data.data;
  } catch (error) {
    return thunkAPI.rejectWithValue(getErrorMessage(error) || error.message || "حدث خطأ");
  }
});

// ✅ حذف مدير
export const deleteAdmin = createAsyncThunk("admins/deleteAdmin", async (documentId, thunkAPI) => {
  try {
    await axiosInstance.delete(`/school-admins/${documentId}`);
    return documentId;
  } catch (error) {
    return thunkAPI.rejectWithValue(getErrorMessage(error) || error.message || "حدث خطأ");
  }
});

const adminsSlice = createSlice({
  name: "admins",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdmins.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(fetchAdmins.fulfilled, (s, a) => { s.loading = false; s.admins = a.payload || []; })
      .addCase(fetchAdmins.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(addAdmin.fulfilled, (s, a) => { s.admins.push(a.payload); })
      .addCase(updateAdmin.fulfilled, (s, a) => {
        const i = s.admins.findIndex((x) => x.documentId === a.payload.documentId);
        if (i !== -1) s.admins[i] = a.payload;
      })
      .addCase(deleteAdmin.fulfilled, (s, a) => {
        s.admins = s.admins.filter((x) => x.documentId !== a.meta.arg);
      });
  },
});

export const adminsReducer = adminsSlice.reducer;