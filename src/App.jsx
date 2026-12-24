import "../node_modules/admin-lte/dist/css/adminlte.rtl.min.css";
import { Route, Routes } from "react-router-dom";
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
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        ></Route>
        <Route path="/" element={<MainLayout />}>
          {/* لوحة التحكم */}
          <Route index element={<Dashboard />} />
          {/* صفحة تسجيل الدخول */}
          <Route path="/login" element={<Login />} />
          {/* إدارة المدراء */}
          <Route path="admins" element={<Admins />} />

          {/* الطلاب*/}
          <Route path="students" element={<Students />} />
          <Route path="/students/add" element={<AddStudent />} />
          <Route path="/students/edit/:id" element={<EditStudent />} />
          <Route path="/students/:id" element={<StudentDetails />} />

          {/* المعلمون*/}
          <Route path="/teachers" element={<Teachers />} />
          <Route path="/teachers/add" element={<AddTeacher />} />
          <Route path="/teachers/edit/:id" element={<EditTeacher />} />

          <Route path="parents" element={<Parents />} />

          {/* الإعدادات الأكاديمية */}
          <Route path="grades" element={<Grades />} />
          <Route path="subjects" element={<Subjects />} />
          {/* الصفوف */}
          <Route path="classrooms" element={<Classrooms />} />
          <Route path="/classrooms/:id" element={<ClassroomDetails />} />

          {/* الامتحانات والنتائج */}
          <Route path="exams" element={<Exams />} />
          <Route path="marks" element={<Marks />} />
          <Route path="exams/:id" element={<ExamDetails />} />
          <Route path="marks-report" element={<MarksReport />} />
          {/* العمليات اليومية */}
          <Route path="attendance" element={<Attendance />} />
          <Route path="class-routines" element={<ClassRoutines />} />
          <Route path="stages" element={<EducationalStage />} />
          <Route path="stages/:id" element={<StageDetails />} />
          <Route path="sections" element={<Sections />} />
          <Route path="sections/:id" element={<SectionDetails />} />
          <Route path="attendance-report" element={<AttendanceReport />} />
          {/* الحساب */}
          <Route path="profile" element={<Profile />} />

          {/* السنوات الدراسية */}
          <Route path="academic-years" element={<AcademicYears />} />

          {/* ===== النظام المالي ===== */}

          {/* routes مباشرة — يمكن الوصول من الـ Sidebar */}
          <Route path="invoice-types" element={<InvoiceTypes />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="payments" element={<Payments />} />

          {/* routes متداخلة — للتنقل الهرمي */}
          <Route
            path="academic-years/:yearId/invoice-types"
            element={<InvoiceTypes />}
          />
          <Route path="invoice-types/:typeId/invoices" element={<Invoices />} />
          <Route path="invoices/:invoiceId/payments" element={<Payments />} />

          {/* كشف حساب الطالب */}
          <Route
            path="students/:studentId/financial-statement"
            element={<StudentFinancialStatement />}
          />
        </Route>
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
            fontFamily: "Cairo, sans-serif", // مناسب للعربية
          },
          success: {
            iconTheme: { primary: "#198754", secondary: "#fff" },
            duration: 3000,
          },
          error: {
            iconTheme: { primary: "#dc3545", secondary: "#fff" },
            duration: 4500,
          },
          warning: {
            iconTheme: { primary: "#ffc107", secondary: "#000" },
            duration: 3500,
          },
        }}
      />
    </>
  );
}

export default App;
