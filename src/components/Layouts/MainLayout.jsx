import { useDispatch, useSelector } from "react-redux";
import Content from "../global/Content";
import Footer from "../global/Footer";
import Navbar from "../global/Navbar";
import Sidebar from "../global/Sidebar";
import { fetchAcademicYears } from "../../features/academicYears/academicYearsSlice";
import { fetchInvoiceTypes } from "../../features/invoiceTypes/invoiceTypesSlice";
import { fetchStudents } from "../../features/students/studentsSlice";
import { useEffect } from "react";

function MainLayout() {
  const dispatch = useDispatch();
  const { academicYears } = useSelector((state) => state.academicYears);
  const { invoiceTypes } = useSelector((state) => state.invoiceTypes);
  const { students } = useSelector((state) => state.students);

  // ✅ تحميل كل البيانات الأساسية عند فتح التطبيق
  useEffect(() => {
    if (!academicYears || academicYears.length === 0) {
      dispatch(fetchAcademicYears());
    }
    if (!invoiceTypes || invoiceTypes.length === 0) {
      dispatch(fetchInvoiceTypes());
    }
    if (!students || students.length === 0) {
      dispatch(fetchStudents({ page: 1, pageSize: 1000 }));
    }
  }, [dispatch, academicYears, invoiceTypes, students]);

  return (
    <div className="app-wrapper">
      <Navbar />
      <Sidebar />
      <Content />
      <Footer />
    </div>
  );
}

export default MainLayout;