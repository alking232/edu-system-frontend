import "../node_modules/admin-lte/dist/css/adminlte.rtl.min.css";
import { Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./components/Layouts/MainLayout";
// صفحات المستخدمين
import Dashboard from "./components/Pages/Dashboard";
import Admins from "./components/Pages/Admins";
import Teachers from "./components/Pages/teachers/Teachers";
import Students from "./components/Pages/students/Students";
import Parents from "./components/Pages/Parents";
import Login from "./components/Pages/auth/Login";
// صفحات الإعدادات الأكاديمية
import Grades from "./components/Pages/Grades";
import Subjects from "./components/Pages/Subjects";
// صفحات الصفوف
import Classrooms from "./components/Pages/classrooms/Classrooms";
import ClassroomDetails from "./components/Pages/classrooms/ClassroomDetails";
// صفحات الامتحانات والنتائج
import Exams from "./components/Pages/exams/Exams";
import ExamDetails from "./components/Pages/exams/ExamDetails";
import Marks from "./components/Pages/marks/Marks";

// صفحات العمليات اليومية
import Attendance from "./components/Pages/attendance/Attendance";
import AttendanceReport from "./components/Pages/attendance/AttendanceReport";
import ClassRoutines from "./components/Pages/ClassRoutines";
import Profile from "./components/Pages/Profile";
import { Toaster } from "react-hot-toast";
import AddStudent from "./components/Pages/students/AddStudent";
import EditStudent from "./components/Pages/students/EditStudent";
import StudentDetails from "./components/Pages/students/StudentDetails";
import AddTeacher from "./components/Pages/teachers/AddTeacher";
import EditTeacher from "./components/Pages/teachers/EditTeacher";
import MarksReport from "./components/Pages/marks/MarksReport";
import EducationalStage from "./components/Pages/stages/EducationalStage";
import StageDetails from "./components/Pages/stages/StageDetails";
import Sections from "./components/Pages/sections/Sections";
import SectionDetails from "./components/Pages/sections/SectionDetails";
// الفواتير
import AcademicYears from "./components/Pages/academicYears/AcademicYears";
import InvoiceTypes from "./components/Pages/invoiceTypes/InvoiceTypes";
import Invoices from "./components/Pages/invoices/Invoices";
import Payments from "./components/Pages/payments/Payments";
import StudentFinancialStatement from "./components/Pages/students/StudentFinancialStatement";
import ProtectedRoute from "./components/global/ProtectedRoute";
function App() {
  return (
    <>
      <Routes>
        {/* صفحة تسجيل الدخول: خارج الحماية والتخطيط */}
        <Route path="/login" element={<Login />} />

        {/* كل الصفحات المحمية */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          {/* لوحة التحكم */}
          <Route index element={<Dashboard />} />
          <Route path="admins" element={<Admins />} />
          <Route path="parents" element={<Parents />} />
          <Route path="profile" element={<Profile />} />

          {/* الطلاب */}
          <Route path="students" element={<Students />} />
          <Route path="students/add" element={<AddStudent />} />
          <Route path="students/edit/:id" element={<EditStudent />} />
          <Route path="students/:id" element={<StudentDetails />} />
          <Route
            path="students/:studentId/financial-statement"
            element={<StudentFinancialStatement />}
          />

          {/* المعلمون */}
          <Route path="teachers" element={<Teachers />} />
          <Route path="teachers/add" element={<AddTeacher />} />
          <Route path="teachers/edit/:id" element={<EditTeacher />} />

          {/* الإعدادات الأكاديمية */}
          <Route path="academic-years" element={<AcademicYears />} />
          <Route path="stages" element={<EducationalStage />} />
          <Route path="stages/:id" element={<StageDetails />} />
          <Route path="grades" element={<Grades />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="classrooms" element={<Classrooms />} />
          <Route path="classrooms/:id" element={<ClassroomDetails />} />
          <Route path="sections" element={<Sections />} />
          <Route path="sections/:id" element={<SectionDetails />} />

          {/* الامتحانات والنتائج */}
          <Route path="exams" element={<Exams />} />
          <Route path="exams/:id" element={<ExamDetails />} />
          <Route path="marks" element={<Marks />} />
          <Route path="marks-report" element={<MarksReport />} />

          {/* العمليات اليومية */}
          <Route path="attendance" element={<Attendance />} />
          <Route path="attendance-report" element={<AttendanceReport />} />
          <Route path="class-routines" element={<ClassRoutines />} />

          {/* الفواتير */}
          <Route path="invoice-types" element={<InvoiceTypes />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="payments" element={<Payments />} />
        </Route>

        {/* أي رابط غير معروف */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Toaster
        position="top-center"
        reverseOrder={false}
        gutter={12}
        toastOptions={{
          duration: 3000,
          style: {
            background: "#fff",
            color: "#1f2937",
            borderRadius: "8px",
            padding: "12px 16px",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
            fontFamily: "Cairo, sans-serif",
          },
          success: {
            iconTheme: { primary: "#198754", secondary: "#fff" },
          },
          error: {
            iconTheme: { primary: "#dc3545", secondary: "#fff" },
            duration: 4500,
          },
        }}
      />
    </>
  );
}

export default App;
