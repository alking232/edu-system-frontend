import { configureStore } from "@reduxjs/toolkit";
import { gradesReducer } from "../features/grades/gradesSlics.js";
import { classroomsReducer } from "../features/classrooms/classroomsSlice.js";
import { stagesReducer } from "../features/stages/stagesSlice.js";
import { teachersReducer } from "../features/teachers/teachersSlice.js";
import { sectionsReducer } from "../features/sections/sectionsSlice.js";
import { subjectsReducer } from "../features/subjects/subjectsSlice.js";
import { studentsReducer } from "../features/students/studentsSlice.js";
import { parentsReducer } from "../features/parents/parentsSlice.js";
import { adminsReducer } from "../features/admins/adminsSlice.js";
import { examsReducer } from "../features/exams/examsSlice.js";
import { marksReducer } from "../features/marks/marksSlice.js";
import { attendanceReducer } from "../features/attendance/attendanceSlice.js";
import { classRoutinesReducer } from "../features/classRoutines/classRoutinesSlice.js";
import { dashboardReducer } from "../features/dashboard/dashboardSlice.js";
import { invoicesReducer } from "../features/invoices/invoicesSlice";
import { academicYearsReducer } from "../features/academicYears/academicYearsSlice";
import { paymentsReducer } from "../features/payments/paymentsSlice";
import { invoiceTypesReducer } from '../features/invoiceTypes/invoiceTypesSlice';
export const store = configureStore({
  reducer: {
    grades: gradesReducer,
    classrooms: classroomsReducer,
    stages: stagesReducer,
    teachers: teachersReducer,
    sections: sectionsReducer,
    subjects: subjectsReducer,
    students: studentsReducer,
    parents: parentsReducer,
    admins: adminsReducer,
    exams: examsReducer,
    marks: marksReducer,
    attendance: attendanceReducer,
    classRoutines: classRoutinesReducer,
    dashboard: dashboardReducer,
    invoices: invoicesReducer,
    academicYears: academicYearsReducer,
    payments: paymentsReducer,
    invoiceTypes: invoiceTypesReducer,  

  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});
