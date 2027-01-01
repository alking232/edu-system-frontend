import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";
import { countAll, sumAll } from "../../lib/aggregate";

const initialState = {
  payments: [],
  current: null,
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
  // ✅ إحصاءات كامل الجدول (لا تتأثر بالصفحة الحالية)
  stats: { total: 0, cash: 0, bank: 0, check: 0, totalPaid: 0, complete: true },
  statsLoading: false,
};

const LIST_POPULATE_OBJ = {
  "populate[student]": "true",
  "populate[invoice_payments][populate][invoice]": "true",
};

const LIST_POPULATE_STR =
  "populate[student]=true&populate[invoice_payments][populate][invoice]=true";

// ✅ جلب المدفوعات مع Server-side Pagination
export const fetchPayments = createAsyncThunk(
  "payments/fetchPayments",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "payment_date:desc",
        ...LIST_POPULATE_OBJ,
        ...filters,
      });
      const response = await axiosInstance.get(`/payments?${params}`);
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

// ✅ جلب دفعة واحدة
export const fetchPaymentById = createAsyncThunk(
  "payments/fetchPaymentById",
  async (documentId, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/payments/${documentId}?${LIST_POPULATE_STR}`
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ جلب مدفوعات فاتورة معينة
// ✅ جلب مدفوعات فاتورة معينة
export const fetchPaymentsByInvoice = createAsyncThunk(
  "payments/fetchPaymentsByInvoice",
  async ({ invoiceId, page = 1, pageSize = 20 } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "payment_date:desc",
        "populate[student]": "true",
        "populate[invoice_payments][populate][invoice]": "true",
        "filters[invoice_payments][invoice][documentId][$eq]": invoiceId,
      });
      const response = await axiosInstance.get(`/payments?${params}`);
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

// ✅ تسجيل دفعة جديدة
export const addPayment = createAsyncThunk(
  "payments/addPayment",
  async ({ paymentData, invoiceDocumentId, amount }, thunkAPI) => {
    try {
      const paymentRes = await axiosInstance.post(
        `/payments?${LIST_POPULATE_STR}`,
        { data: paymentData }
      );
      const payment = paymentRes.data.data;

      if (invoiceDocumentId && amount > 0) {
        await axiosInstance.post("/invoice-payments", {
          data: {
            amount: parseFloat(amount),
            invoice: invoiceDocumentId,
            payment: payment.documentId,
            is_active: true,
          },
        });

        const invoiceRes = await axiosInstance.get(
          `/invoices/${invoiceDocumentId}?populate[invoice_payments]=true`
        );
        const invoice = invoiceRes.data.data;

        const paidTotal = (invoice.invoice_payments || []).reduce(
          (sum, ip) => sum + (ip.amount || 0),
          0
        );

        let newStatus = "unpaid";
        if (paidTotal >= invoice.final_amount) newStatus = "paid";
        else if (paidTotal > 0) newStatus = "partial";

        await axiosInstance.put(`/invoices/${invoiceDocumentId}`, {
          data: { invoice_status: newStatus },
        });
      }

      return payment;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ تعديل دفعة
export const updatePayment = createAsyncThunk(
  "payments/updatePayment",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const response = await axiosInstance.put(
        `/payments/${documentId}?${LIST_POPULATE_STR}`,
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

// ✅ حذف دفعة
export const deletePayment = createAsyncThunk(
  "payments/deletePayment",
  async (documentId, thunkAPI) => {
    try {
      const paymentRes = await axiosInstance.get(
        `/payments/${documentId}?populate[invoice_payments]=true`
      );
      const payment = paymentRes.data.data;

      const invoiceIds = [];
      for (const ip of payment.invoice_payments || []) {
        await axiosInstance.delete(`/invoice-payments/${ip.documentId}`);
        if (ip.invoice?.documentId) {
          invoiceIds.push(ip.invoice.documentId);
        }
      }

      await axiosInstance.delete(`/payments/${documentId}`);

      for (const invoiceId of invoiceIds) {
        try {
          const invoiceRes = await axiosInstance.get(
            `/invoices/${invoiceId}?populate[invoice_payments]=true`
          );
          const invoice = invoiceRes.data.data;
          const paidTotal = (invoice.invoice_payments || []).reduce(
            (sum, ip) => sum + (ip.amount || 0),
            0
          );
          let newStatus = "unpaid";
          if (paidTotal >= invoice.final_amount) newStatus = "paid";
          else if (paidTotal > 0) newStatus = "partial";
          await axiosInstance.put(`/invoices/${invoiceId}`, {
            data: { invoice_status: newStatus },
          });
        } catch (e) {
          console.log("تحديث الفاتورة فشل:", e.message);
        }
      }

      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

// ✅ إحصاءات الدفعات على كامل الجدول
// قبل: «إجمالي المحصّل» كان مجموع 20 دفعة فقط (الصفحة الحالية).
export const fetchPaymentStats = createAsyncThunk(
  "payments/fetchPaymentStats",
  async ({ invoiceId } = {}, thunkAPI) => {
    try {
      // عند فتح دفعات فاتورة محددة نُحصي مدفوعاتها فقط
      const scope = invoiceId
        ? `&filters[invoice_payments][invoice][documentId][$eq]=${invoiceId}`
        : "";

      const [total, cash, bank, check, amount] = await Promise.all([
        countAll("/payments", scope),
        countAll("/payments", `&filters[payment_method][$eq]=cash${scope}`),
        countAll("/payments", `&filters[payment_method][$eq]=bank_transfer${scope}`),
        countAll("/payments", `&filters[payment_method][$eq]=check${scope}`),
        sumAll("/payments", "amount", scope),
      ]);

      return { total, cash, bank, check, totalPaid: amount.value, complete: amount.complete };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const paymentsSlice = createSlice({
  name: "payments",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPaymentStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchPaymentStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchPaymentStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      // ===== fetch =====
      .addCase(fetchPayments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPayments.fulfilled, (state, action) => {
        state.loading = false;
        state.payments = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })

      // ✅ ===== fetch by invoice (المفقود!) =====
      .addCase(fetchPaymentsByInvoice.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPaymentsByInvoice.fulfilled, (state, action) => {
        state.loading = false;
        state.payments = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchPaymentsByInvoice.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })

      // ===== fetch by id =====
      .addCase(fetchPaymentById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPaymentById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchPaymentById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })

      // ===== add =====
      .addCase(addPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addPayment.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(addPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشلت إضافة الدفعة";
      })

      // ===== update =====
      .addCase(updatePayment.pending, (state) => {
        state.loading = true;
      })
      .addCase(updatePayment.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.payments.findIndex(
          (p) => p.documentId === action.payload.documentId
        );
        if (index !== -1) state.payments[index] = action.payload;
      })
      .addCase(updatePayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل التعديل";
      })

      // ===== delete =====
      .addCase(deletePayment.pending, (state) => {
        state.loading = true;
      })
      .addCase(deletePayment.fulfilled, (state, action) => {
        state.loading = false;
        state.payments = state.payments.filter(
          (p) => p.documentId !== action.meta.arg
        );
      })
      .addCase(deletePayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const paymentsReducer = paymentsSlice.reducer;