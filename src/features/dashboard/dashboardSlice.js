import getErrorMessage from "../../api/getErrorMessage";
﻿import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../api/axiosInstance";

const initialState = {
  stats: {
    students: 0,
    teachers: 0,
    parents: 0,
    sections: 0,
    classrooms: 0,
    stages: 0,
    exams: 0,
    marks: 0,
    todayAttendance: 0,
    todayPresent: 0,
    todayAbsent: 0,
    todayLate: 0,
    maleStudents: 0,
    femaleStudents: 0,
  },
  recentStudents: [],
  upcomingExams: [],
  loading: false,
  error: null,
};

// ✅ جلب إحصائيات Dashboard — طلبات خفيفة (pageSize=1) للحصول على total فقط
export const fetchDashboardStats = createAsyncThunk(
  "dashboard/fetchStats",
  async (_, thunkAPI) => {
    try {
      const today = new Date().toISOString().split("T")[0];

      // ✅ جميع الطلبات بالتوازي — كل طلب يجلب pageSize=1 فقط (سريع جداً)
      const [
        studentsRes,
        teachersRes,
        parentsRes,
        sectionsRes,
        classroomsRes,
        stagesRes,
        examsRes,
        marksRes,
        todayAttendanceRes,
        recentStudentsRes,
        upcomingExamsRes,
      ] = await Promise.all([
        axiosInstance.get("/students?pagination[pageSize]=1", { timeout: 10000 }),
        axiosInstance.get("/teachers?pagination[pageSize]=1", { timeout: 10000 }),
        axiosInstance.get("/parents?pagination[pageSize]=1", { timeout: 10000 }),
        axiosInstance.get("/sections?pagination[pageSize]=1", { timeout: 10000 }),
        axiosInstance.get("/class-rooms?pagination[pageSize]=1", { timeout: 10000 }),
        axiosInstance.get("/educational-stages?pagination[pageSize]=1", { timeout: 10000 }),
        axiosInstance.get("/exams?pagination[pageSize]=1&sort=exam_date:desc", { timeout: 10000 }),
        axiosInstance.get("/marks?pagination[pageSize]=1", { timeout: 10000 }),
        axiosInstance.get(
          `/attendances?filters[date][$eq]=${today}&pagination[pageSize]=100`,
          { timeout: 10000 }
        ),
        axiosInstance.get(
          "/students?pagination[pageSize]=5&sort=createdAt:desc&populate[section][populate]=class_room",
          { timeout: 10000 }
        ),
        axiosInstance.get(
          `/exams?filters[exam_date][$lte]=${today}&pagination[pageSize]=5&sort=exam_date:asc&populate[subject]=true&populate[section][populate]=class_room`,
          { timeout: 10000 }
        ),
      ]);

      // ✅ حساب إحصائيات الحضور لليوم
      const todayAttendance = todayAttendanceRes.data.data || [];
      const todayPresent = todayAttendance.filter(
        (a) => a.attend_status === "present"
      ).length;
      const todayAbsent = todayAttendance.filter(
        (a) => a.attend_status === "absent"
      ).length;
      const todayLate = todayAttendance.filter(
        (a) => a.attend_status === "late"
      ).length;

      // ✅ حساب توزيع الطلاب حسب الجنس (نحتاج طلب إضافي خفيف)
      const [maleRes, femaleRes] = await Promise.all([
        axiosInstance.get(
          "/students?filters[sex][$eq]=male&pagination[pageSize]=1",
          { timeout: 10000 }
        ),
        axiosInstance.get(
          "/students?filters[sex][$eq]=female&pagination[pageSize]=1",
          { timeout: 10000 }
        ),
      ]);

      return {
        stats: {
          students: studentsRes.data.meta?.pagination?.total || 0,
          teachers: teachersRes.data.meta?.pagination?.total || 0,
          parents: parentsRes.data.meta?.pagination?.total || 0,
          sections: sectionsRes.data.meta?.pagination?.total || 0,
          classrooms: classroomsRes.data.meta?.pagination?.total || 0,
          stages: stagesRes.data.meta?.pagination?.total || 0,
          exams: examsRes.data.meta?.pagination?.total || 0,
          marks: marksRes.data.meta?.pagination?.total || 0,
          todayAttendance: todayAttendance.length,
          todayPresent,
          todayAbsent,
          todayLate,
          maleStudents: maleRes.data.meta?.pagination?.total || 0,
          femaleStudents: femaleRes.data.meta?.pagination?.total || 0,
        },
        recentStudents: recentStudentsRes.data.data || [],
        upcomingExams: upcomingExamsRes.data.data || [],
      };
    } catch (error) {
      if (error.code === "ECONNABORTED") {
        return thunkAPI.rejectWithValue("انتهت مهلة الطلب — تحقق من اتصال السيرفر");
      }
      return thunkAPI.rejectWithValue(
        getErrorMessage(error) || error.message || "حدث خطأ"
      );
    }
  }
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload.stats;
        state.recentStudents = action.payload.recentStudents;
        state.upcomingExams = action.payload.upcomingExams;
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error?.message || "حدث خطأ";
      });
  },
});

export const dashboardReducer = dashboardSlice.reducer;