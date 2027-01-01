import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll, sumAll } from "../../lib/aggregate";

const initialState = {
  invoices: [],
  current: null,
  studentInvoices: [],
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
  // ✅ إحصاءات كامل الجدول (لا تتأثر بالصفحة الحالية)
  stats: { total: 0, paid: 0, unpaid: 0, partial: 0, totalAmount: 0, complete: true },
  statsLoading: false,
};

const LIST_POPULATE_OBJ = {
  "populate[student]": "true",
  "populate[invoice_type][populate][academic_year]": "true",
  "populate[invoice_payments]": "true",
};

const LIST_POPULATE_STR =
  "populate[student]=true&populate[invoice_type][populate][academic_year]=true&populate[invoice_payments]=true";

// ✅ جلب الفواتير مع Server-side Pagination + فلاتر
export const fetchInvoices = createAsyncThunk(
  "invoices/fetchInvoices",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "createdAt:desc",
        ...LIST_POPULATE_OBJ,
        ...filters,
      });
      const response = await axiosInstance.get(`/invoices?${params}`);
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

// ✅ جلب فاتورة واحدة
export const fetchInvoiceById = createAsyncThunk(
  "invoices/fetchInvoiceById",
  async (documentId, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/invoices/${documentId}?${LIST_POPULATE_STR}`,
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ جلب فواتير طالب معين
export const fetchStudentInvoices = createAsyncThunk(
  "invoices/fetchStudentInvoices",
  async (studentId, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/invoices?filters[student][documentId][$eq]=${studentId}&populate[invoice_type]=true&populate[invoice_payments]=true&sort=due_date:asc&pagination[pageSize]=100`,
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ جلب فواتير نوع معين
export const fetchInvoicesByType = createAsyncThunk(
  "invoices/fetchInvoicesByType",
  async ({ typeId, page = 1, pageSize = 20 } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "createdAt:desc",
        "populate[student]": "true",
        "populate[invoice_type][populate][academic_year]": "true",
        "populate[invoice_payments]": "true",
        "filters[invoice_type][documentId][$eq]": typeId,
      });
      const response = await axiosInstance.get(`/invoices?${params}`);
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

// ✅ إضافة فاتورة
export const addInvoice = createAsyncThunk(
  "invoices/addInvoice",
  async (data, thunkAPI) => {
    try {
      const response = await axiosInstance.post(
        `/invoices?${LIST_POPULATE_STR}`,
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

// ✅ تعديل فاتورة
export const updateInvoice = createAsyncThunk(
  "invoices/updateInvoice",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/invoices/${documentId}?${LIST_POPULATE_STR}`,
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

// ✅ حذف فاتورة
export const deleteInvoice = createAsyncThunk(
  "invoices/deleteInvoice",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/invoices/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ إحصاءات الفواتير على كامل الجدول
// قبل: كانت تُحسب من `invoices` أي الصفحة الحالية (20 فاتورة) فتُظهر مبالغ وأعداداً ناقصة.
export const fetchInvoiceStats = createAsyncThunk(
  "invoices/fetchInvoiceStats",
  async ({ typeId } = {}, thunkAPI) => {
    try {
      // نطاق البطاقات = نوع الفاتورة الحالي (كما في عنوان الصفحة) لا البحث/الفلاتر
      const scope = typeId
        ? `&filters[invoice_type][documentId][$eq]=${typeId}`
        : "";

      const [total, paid, unpaid, partial, amount] = await Promise.all([
        countAll("/invoices", scope),
        countAll("/invoices", `&filters[invoice_status][$eq]=paid${scope}`),
        countAll("/invoices", `&filters[invoice_status][$eq]=unpaid${scope}`),
        countAll("/invoices", `&filters[invoice_status][$eq]=partial${scope}`),
        sumAll("/invoices", "final_amount", scope),
      ]);

      return { total, paid, unpaid, partial, totalAmount: amount.value, complete: amount.complete };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const invoicesSlice = createSlice({
  name: "invoices",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoiceStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchInvoiceStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchInvoiceStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      // ===== fetch =====
      .addCase(fetchInvoices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        state.loading = false;
        state.invoices = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchInvoices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })

      // ✅ ===== fetch by type (المفقود!) =====
      .addCase(fetchInvoicesByType.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoicesByType.fulfilled, (state, action) => {
        state.loading = false;
        state.invoices = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchInvoicesByType.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })

      // ===== fetch by id =====
      .addCase(fetchInvoiceById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoiceById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchInvoiceById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })

      // ===== fetch student invoices =====
      .addCase(fetchStudentInvoices.pending, (state) => {
        state.loading = true;
        state.studentInvoices = [];
      })
      .addCase(fetchStudentInvoices.fulfilled, (state, action) => {
        state.loading = false;
        state.studentInvoices = action.payload || [];
      })
      .addCase(fetchStudentInvoices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "حدث خطأ";
      })

      // ===== add =====
      .addCase(addInvoice.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addInvoice.fulfilled, (state, action) => {
        state.loading = false;
        state.invoices.unshift(action.payload);
      })
      .addCase(addInvoice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشلت إضافة الفاتورة";
      })

      // ===== update =====
      .addCase(updateInvoice.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateInvoice.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.invoices.findIndex(
          (i) => i.documentId === action.payload.documentId,
        );
        if (index !== -1) state.invoices[index] = action.payload;
      })
      .addCase(updateInvoice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل الفاتورة";
      })

      // ===== delete =====
      .addCase(deleteInvoice.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteInvoice.fulfilled, (state, action) => {
        state.loading = false;
        state.invoices = state.invoices.filter(
          (i) => i.documentId !== action.meta.arg,
        );
      })
      .addCase(deleteInvoice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const invoicesReducer = invoicesSlice.reducer;