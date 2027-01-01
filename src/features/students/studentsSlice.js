import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = {
  students: [],
  current: null,
  studentFinancials: null,
  loading: false,
  error: null,
  pagination: { page: 1, pageSize: 20, total: 0, pageCount: 0 },
  // ✅ إحصاءات كامل الجدول (لا تتأثر بالصفحة الحالية ولا بالفلاتر)
  stats: { total: 0, active: 0, male: 0, female: 0 },
  statsLoading: false,
};

// ✅ قائمة الـ populate كـ object (ليس string)
const LIST_POPULATE_OBJ = {
  "populate[father]": "true",
  "populate[section][populate][class_room][populate]": "educational_stage",
};

// ✅ جلب الطلاب مع Server-side Pagination
export const fetchStudents = createAsyncThunk(
  "students/fetchStudents",
  async ({ page = 1, pageSize = 20, filters = {} } = {}, thunkAPI) => {
    try {
      const params = new URLSearchParams({
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "reg_number:asc",
        ...LIST_POPULATE_OBJ,
        ...filters,
      });

      const response = await axiosInstance.get(`/students?${params}`);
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

// ✅ جلب طلاب شعبة محددة (يستخدم string مباشرة — هذا صحيح)
export const fetchStudentsBySection = createAsyncThunk(
  "students/fetchStudentsBySection",
  async (sectionId, thunkAPI) => {
    try {
      const LIST_POPULATE_STR =
        "populate[father]=true&populate[section][populate][class_room][populate]=educational_stage";

      const first = await axiosInstance.get(
        `/students?filters[section][documentId][$eq]=${sectionId}&${LIST_POPULATE_STR}&sort=reg_number:asc&pagination[page]=1&pagination[pageSize]=100`,
      );
      const pageCount = first.data.meta?.pagination?.pageCount || 1;

      const rest =
        pageCount > 1
          ? await Promise.all(
              Array.from({ length: pageCount - 1 }, (_, i) =>
                axiosInstance.get(
                  `/students?filters[section][documentId][$eq]=${sectionId}&${LIST_POPULATE_STR}&sort=reg_number:asc&pagination[page]=${i + 2}&pagination[pageSize]=100`,
                ),
              ),
            )
          : [];

      return [...first.data.data, ...rest.flatMap((r) => r.data.data)];
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ إحصاءات الطلاب على كامل الجدول
// المشكلة القديمة: البطاقات كانت تُحسب من `students` أي الصفحة الحالية فقط
// (20 طالباً) فتُظهر «نشطون 20 / ذكور 9 / إناث 11» بدل الأعداد الكلية.
// الحل: طلب عدّ خفيف لكل مجموعة (pageSize=1) وقراءة meta.pagination.total.
export const fetchStudentStats = createAsyncThunk(
  "students/fetchStudentStats",
  async (_, thunkAPI) => {
    try {
      const countWhere = async (filter = "") => {
        const response = await axiosInstance.get(
          `/students?pagination[page]=1&pagination[pageSize]=1${filter}`,
        );
        return response.data?.meta?.pagination?.total ?? 0;
      };

      const [total, active, male, female] = await Promise.all([
        countWhere(),
        countWhere("&filters[student_status][$eq]=active"),
        countWhere("&filters[sex][$eq]=male"),
        countWhere("&filters[sex][$eq]=female"),
      ]);

      return { total, active, male, female };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

// ✅ جلب طالب واحد
export const fetchStudentById = createAsyncThunk(
  "students/fetchStudentById",
  async (id, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/students/${id}?populate[section][populate][class_room][populate]=educational_stage&populate[section][populate][teachers]=true&populate[father]=true`,
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);
// ✅ جلب بيانات طالب واحد مع فواتيره ومدفوعاته
export const fetchStudentFinancials = createAsyncThunk(
  "students/fetchStudentFinancials",
  async (studentId, thunkAPI) => {
    try {
      const response = await axiosInstance.get(
        `/students/${studentId}?populate[section][populate]=class_room&populate[invoices][populate][invoice_type][populate][academic_year]=true&populate[invoices][populate][invoice_payments]=true&populate[payments][populate][invoice_payments][populate][invoice]=true`,
      );
      return response.data.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);
// ✅ إضافة
export const addStudent = createAsyncThunk(
  "students/addStudent",
  async (data, thunkAPI) => {
    try {
      const LIST_POPULATE_STR =
        "populate[father]=true&populate[section][populate][class_room][populate]=educational_stage";
      const response = await axiosInstance.post(
        `/students?${LIST_POPULATE_STR}`,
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

// ✅ تعديل
export const updateStudent = createAsyncThunk(
  "students/updateStudent",
  async ({ documentId, data }, thunkAPI) => {
    try {
      const LIST_POPULATE_STR =
        "populate[father]=true&populate[section][populate][class_room][populate]=educational_stage";
      const response = await axiosInstance.put(
        `/students/${documentId}?${LIST_POPULATE_STR}`,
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

// ✅ حذف
export const deleteStudent = createAsyncThunk(
  "students/deleteStudent",
  async (documentId, thunkAPI) => {
    try {
      await axiosInstance.delete(`/students/${documentId}`);
      return documentId;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ",
      );
    }
  },
);

const studentsSlice = createSlice({
  name: "students",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudentsBySection.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.sectionStudents = [];
      })
      .addCase(fetchStudentsBySection.fulfilled, (state, action) => {
        state.loading = false;
        state.sectionStudents = action.payload || [];
      })
      .addCase(fetchStudentsBySection.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(fetchStudents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStudents.fulfilled, (state, action) => {
        state.loading = false;
        state.students = action.payload.data || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchStudents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(fetchStudentStats.pending, (state) => {
        state.statsLoading = true;
      })
      .addCase(fetchStudentStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchStudentStats.rejected, (state) => {
        // نُبقي آخر إحصاء صحيح بدل تصفير البطاقات
        state.statsLoading = false;
      })
      .addCase(fetchStudentById.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.student = null;
      })
      .addCase(fetchStudentById.fulfilled, (state, action) => {
        state.loading = false;
        state.student = action.payload;
      })
      .addCase(fetchStudentById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      })
      .addCase(fetchStudentFinancials.pending, (state) => {
        state.loading = true;
        state.studentFinancials = null;
      })
      .addCase(fetchStudentFinancials.fulfilled, (state, action) => {
        state.loading = false;
        state.studentFinancials = action.payload;
      })
      .addCase(fetchStudentFinancials.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "حدث خطأ";
      })
      .addCase(addStudent.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addStudent.fulfilled, (state, action) => {
        state.loading = false;
        state.students.unshift(action.payload);
      })
      .addCase(addStudent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشلت إضافة الطالب";
      })
      .addCase(updateStudent.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateStudent.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.students.findIndex(
          (s) => s.documentId === action.payload.documentId,
        );
        if (index !== -1) state.students[index] = action.payload;
        if (state.student?.documentId === action.payload.documentId) {
          state.student = action.payload;
        }
      })
      .addCase(updateStudent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل تعديل الطالب";
      })
      .addCase(deleteStudent.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteStudent.fulfilled, (state, action) => {
        state.loading = false;
        state.students = state.students.filter(
          (s) => s.documentId !== action.meta.arg,
        );
      })
      .addCase(deleteStudent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "فشل الحذف";
      });
  },
});

export const studentsReducer = studentsSlice.reducer;
