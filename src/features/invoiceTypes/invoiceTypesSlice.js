import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll, sumAll } from "../../lib/aggregate";

const initialState = {
  invoiceTypes: [],
  current: null,
  loading: false,
  error: null,
  // ✅ إحصاءات كامل الجدول (لا تتأثر بالبحث/الفلترة المحلية)
  stats: { total: 0, required: 0, optional: 0, totalAmount: 0, complete: true },
  statsLoading: false,
};

const LIST_POPULATE_STR =
  "populate[academic_year]=true&populate[invoices]=true";

// ✅ جلب أنواع الفواتير
export const fetchInvoiceTypes = createAsyncThunk(
  "invoiceTypes/fetchInvoiceTypes",
  async (_, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        "/invoice-types?sort=name:asc&pagination[pageSize]=100&populate[academic_year]=true"
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ جلب نوع فاتورة واحد
export const fetchInvoiceTypeById = createAsyncThunk(
  "invoiceTypes/fetchInvoiceTypeById",
  async (documentId, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/invoice-types/${documentId}?${LIST_POPULATE_STR}`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);
// ✅ جلب أنواع فواتير سنة معينة
export const fetchInvoiceTypesByYear = createAsyncThunk(
  "invoiceTypes/fetchInvoiceTypesByYear",
  async (yearId, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/invoice-types?filters[academic_year][documentId][$eq]=${yearId}&populate[academic_year]=true&populate[invoices]=true&sort=name:asc&pagination[pageSize]=100`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);
// ✅ إضافة نوع فاتورة
export const addInvoiceType = createAsyncThunk(
  "invoiceTypes/addInvoiceType",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post(
        `/invoice-types?${LIST_POPULATE_STR}`,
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

// ✅ تعديل نوع فاتورة
export const updateInvoiceType = createAsyncThunk(
  "invoiceTypes/updateInvoiceType",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/invoice-types/${documentId}?${LIST_POPULATE_STR}`,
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

// ✅ حذف نوع فاتورة
export const deleteInvoiceType = createAsyncThunk(
  "invoiceTypes/deleteInvoiceType",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/invoice-types/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إحصاءات أنواع الفواتير (لكل سنة دراسية عند تحديدها)
// قبل: تُحسب من `filteredTypes` أي القائمة المسقوفة + نتائج البحث المحلي.
export const fetchInvoiceTypeStats = createAsyncThunk(
  "invoiceTypes/fetchInvoiceTypeStats",
  async ({ yearId } = {}, thunkAPI) => {
    try {
      const scope = yearId
        ? `&filters[academic_year][documentId][$eq]=${yearId}`
        : "";

      const [total, required, amount] = await Promise.all([
        countAll("/invoice-types", scope),
        countAll("/invoice-types", `&filters[is_required][$eq]=true${scope}`),
        sumAll("/invoice-types", "default_amount", scope),
      ]);

      return {
        total,
        required,
        optional: Math.max(0, total - required),
        totalAmount: amount.value,
        complete: amount.complete,
      };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const invoiceTypesSlice = createSlice({
  name: "invoiceTypes",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoiceTypeStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchInvoiceTypeStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchInvoiceTypeStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      // ===== fetch =====
      .addCase(fetchInvoiceTypes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoiceTypes.fulfilled, (state, action) => {
        state.loading = false;
        state.invoiceTypes = action.payload || [];
      })
      .addCase(fetchInvoiceTypes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      // ===== fetch by id =====
      .addCase(fetchInvoiceTypeById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoiceTypeById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchInvoiceTypeById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      // ===== add =====
      .addCase(addInvoiceType.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addInvoiceType.fulfilled, (state, action) => {
        state.loading = false;
        state.invoiceTypes.push(action.payload);
      })
      .addCase(addInvoiceType.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشلت إضافة نوع الفاتورة";
      })
      // ===== update =====
      .addCase(updateInvoiceType.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateInvoiceType.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.invoiceTypes.findIndex(
          (t) => t.documentId === action.payload.documentId
        );
        if (index !== -1) state.invoiceTypes[index] = action.payload;
      })
      .addCase(updateInvoiceType.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل نوع الفاتورة";
      })
      // ===== delete =====
      .addCase(deleteInvoiceType.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteInvoiceType.fulfilled, (state, action) => {
        state.loading = false;
        state.invoiceTypes = state.invoiceTypes.filter(
          (t) => t.documentId !== action.meta.arg
        );
      })
      .addCase(deleteInvoiceType.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const invoiceTypesReducer = invoiceTypesSlice.reducer;