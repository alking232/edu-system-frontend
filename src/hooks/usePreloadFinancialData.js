import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAcademicYears } from "../features/academicYears/academicYearsSlice";
import { fetchInvoiceTypes } from "../features/invoiceTypes/invoiceTypesSlice";
import { fetchStudents } from "../features/students/studentsSlice";

/**
 * Hook يحمّل كل البيانات المالية الأساسية
 * يستخدم في كل صفحات النظام المالي
 */
export function usePreloadFinancialData() {
  const dispatch = useDispatch();
  const { academicYears } = useSelector((state) => state.academicYears);
  const { invoiceTypes } = useSelector((state) => state.invoiceTypes);
  const { students } = useSelector((state) => state.students);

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
}