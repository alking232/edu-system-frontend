import { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { fetchStudentFinancials } from "../../../features/students/studentsSlice";

const studentName = (s) =>
  [s?.first_name, s?.middle_name, s?.last_name].filter(Boolean).join(" ");

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
};

const STATUS_OPTIONS = [
  { value: "unpaid", label: "غير مدفوعة", color: "danger" },
  { value: "partial", label: "مدفوعة جزئياً", color: "warning" },
  { value: "paid", label: "مدفوعة", color: "success" },
];

const getStatusBadge = (status) => {
  const opt = STATUS_OPTIONS.find((s) => s.value === status);
  return opt || { label: status, color: "secondary" };
};

function StudentFinancialStatement() {
  const dispatch = useDispatch();
  const { studentId } = useParams();
  const { studentFinancials, loading, error } = useSelector(
    (state) => state.students
  );

  useEffect(() => {
    if (studentId) {
      dispatch(fetchStudentFinancials(studentId));
    }
  }, [dispatch, studentId]);

  const student = studentFinancials;
  const invoices = student?.invoices || [];
  const payments = student?.payments || [];

  // ===== الحسابات المالية =====
  const financials = useMemo(() => {
    const totalInvoices = invoices.length;
    const totalAmount = invoices.reduce((sum, inv) => sum + (inv.final_amount || 0), 0);
    const totalPaid = invoices.reduce((sum, inv) => {
      const paid = (inv.invoice_payments || []).reduce((s, ip) => s + (ip.amount || 0), 0);
      return sum + paid;
    }, 0);
    const totalRemaining = totalAmount - totalPaid;
    const paidCount = invoices.filter((i) => i.invoice_status === "paid").length;
    const unpaidCount = invoices.filter((i) => i.invoice_status === "unpaid").length;
    const partialCount = invoices.filter((i) => i.invoice_status === "partial").length;
    const paymentRate = totalAmount > 0 ? Math.round((totalPaid / totalAmount) * 100) : 0;

    return {
      totalInvoices,
      totalAmount,
      totalPaid,
      totalRemaining,
      paidCount,
      unpaidCount,
      partialCount,
      paymentRate,
    };
  }, [invoices]);

  if (loading)
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري تحميل البيانات المالية...
      </div>
    );

  if (error)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button className="btn btn-sm btn-danger" onClick={() => dispatch(fetchStudentFinancials(studentId))}>
          <i className="bi bi-arrow-clockwise me-1"></i>إعادة المحاولة
        </button>
      </div>
    );

  if (!student)
    return (
      <div className="alert alert-warning">
        <i className="bi bi-exclamation-triangle-fill me-2"></i>
        لم يتم العثور على بيانات الطالب
      </div>
    );

  return (
    <div>
      {/* Breadcrumbs */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/students">الطلاب</Link></li>
          <li className="breadcrumb-item">
            <Link to={`/students/${student.documentId}`}>{studentName(student)}</Link>
          </li>
          <li className="breadcrumb-item active">كشف الحساب المالي</li>
        </ol>
      </nav>

      {/* بطاقة معلومات الطالب */}
      <div className="card mb-3 border-primary">
        <div className="card-body">
          <div className="row align-items-center">
            <div className="col-md-8">
              <h4 className="mb-1">
                <i className="bi bi-person-badge-fill me-2 text-primary"></i>
                {studentName(student)}
                {student.reg_number && (
                  <span className="badge bg-secondary ms-2">{student.reg_number}</span>
                )}
              </h4>
              <p className="mb-0 text-muted">
                <i className="bi bi-diagram-3 me-1"></i>
                {student.section?.name || "—"}
                {student.section?.class_room?.name && (
                  <span className="mx-2">|</span>
                )}
                {student.section?.class_room?.name && (
                  <span>{student.section.class_room.name}</span>
                )}
                <span className="mx-2">|</span>
                <i className="bi bi-telephone me-1"></i>
                {student.phone || "—"}
              </p>
            </div>
            <div className="col-md-4 text-md-end">
              <Link to={`/students/${student.documentId}`} className="btn btn-outline-secondary btn-sm">
                <i className="bi bi-arrow-right me-1"></i>العودة لملف الطالب
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ملخص مالي شامل */}
      <div className="row mb-3">
        <div className="col-md-3 col-6">
          <div className="card border-info">
            <div className="card-body text-center">
              <small className="text-muted d-block">إجمالي الفواتير</small>
              <h4 className="mb-0 text-info">${financials.totalAmount.toFixed(2)}</h4>
            </div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="card border-success">
            <div className="card-body text-center">
              <small className="text-muted d-block">إجمالي المدفوع</small>
              <h4 className="mb-0 text-success">${financials.totalPaid.toFixed(2)}</h4>
            </div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="card border-danger">
            <div className="card-body text-center">
              <small className="text-muted d-block">المتبقي</small>
              <h4 className="mb-0 text-danger">${financials.totalRemaining.toFixed(2)}</h4>
            </div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="card border-warning">
            <div className="card-body text-center">
              <small className="text-muted d-block">نسبة السداد</small>
              <h4 className="mb-0 text-warning">{financials.paymentRate}%</h4>
            </div>
          </div>
        </div>
      </div>

      {/* شريط تقدم السداد */}
      <div className="card mb-3">
        <div className="card-body">
          <div className="d-flex justify-content-between mb-2">
            <span className="fw-bold">نسبة السداد الإجمالية</span>
            <span className="fw-bold">{financials.paymentRate}%</span>
          </div>
          <div className="progress" style={{ height: 25 }}>
            <div
              className={`progress-bar ${financials.paymentRate >= 50 ? "bg-success" : "bg-warning"}`}
              style={{ width: `${financials.paymentRate}%` }}
            >
              {financials.paymentRate}%
            </div>
          </div>
          <div className="row mt-3 text-center">
            <div className="col-4">
              <span className="badge bg-success fs-6">{financials.paidCount}</span>
              <small className="text-muted d-block">مدفوعة</small>
            </div>
            <div className="col-4">
              <span className="badge bg-warning text-dark fs-6">{financials.partialCount}</span>
              <small className="text-muted d-block">جزئية</small>
            </div>
            <div className="col-4">
              <span className="badge bg-danger fs-6">{financials.unpaidCount}</span>
              <small className="text-muted d-block">غير مدفوعة</small>
            </div>
          </div>
        </div>
      </div>

      {/* جدول الفواتير */}
      <div className="card mb-3">
        <div className="card-header bg-primary text-white">
          <h3 className="card-title mb-0">
            <i className="bi bi-receipt me-2"></i>
            الفواتير ({invoices.length})
          </h3>
        </div>
        <div className="card-body p-0">
          {invoices.length === 0 ? (
            <div className="alert alert-info text-center m-3">
              لا توجد فواتير لهذا الطالب
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-striped mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>رقم الفاتورة</th>
                    <th>النوع</th>
                    <th>السنة الدراسية</th>
                    <th>المبلغ</th>
                    <th>المدفوع</th>
                    <th>المتبقي</th>
                    <th>الحالة</th>
                    <th>الاستحقاق</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv, i) => {
                    const status = getStatusBadge(inv.invoice_status);
                    const paid = (inv.invoice_payments || []).reduce(
                      (sum, ip) => sum + (ip.amount || 0),
                      0
                    );
                    const remaining = Math.max(0, (inv.final_amount || 0) - paid);
                    return (
                      <tr key={inv.documentId}>
                        <td>{i + 1}</td>
                        <td>
                          <Link to={`/invoices/${inv.documentId}/payments`} className="text-decoration-none fw-bold">
                            {inv.inv_number}
                          </Link>
                        </td>
                        <td>
                          <small>{inv.invoice_type?.name || "—"}</small>
                        </td>
                        <td>
                          <small>{inv.invoice_type?.academic_year?.name || "—"}</small>
                        </td>
                        <td>
                          <strong>${inv.final_amount?.toFixed(2)}</strong>
                          {inv.discount > 0 && (
                            <small className="text-success d-block">خصم: ${inv.discount.toFixed(2)}</small>
                          )}
                        </td>
                        <td>
                          <span className="text-success fw-bold">${paid.toFixed(2)}</span>
                        </td>
                        <td>
                          <span className={`fw-bold ${remaining > 0 ? "text-danger" : "text-success"}`}>
                            ${remaining.toFixed(2)}
                          </span>
                        </td>
                        <td>
                          <span className={`badge bg-${status.color}`}>{status.label}</span>
                        </td>
                        <td>
                          <small>{formatDate(inv.due_date)}</small>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="table-light">
                  <tr>
                    <td colSpan="4" className="text-end fw-bold">الإجمالي:</td>
                    <td><strong>${financials.totalAmount.toFixed(2)}</strong></td>
                    <td><strong className="text-success">${financials.totalPaid.toFixed(2)}</strong></td>
                    <td><strong className="text-danger">${financials.totalRemaining.toFixed(2)}</strong></td>
                    <td colSpan="2"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* جدول المدفوعات */}
      <div className="card">
        <div className="card-header bg-success text-white">
          <h3 className="card-title mb-0">
            <i className="bi bi-cash-stack me-2"></i>
            المدفوعات ({payments.length})
          </h3>
        </div>
        <div className="card-body p-0">
          {payments.length === 0 ? (
            <div className="alert alert-info text-center m-3">
              لا توجد مدفوعات لهذا الطالب
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-striped mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>رقم الدفعة</th>
                    <th>الفاتورة</th>
                    <th>المبلغ</th>
                    <th>طريقة الدفع</th>
                    <th>التاريخ</th>
                    <th>المرجع</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((pay, i) => {
                    const invoice = pay.invoice_payments?.[0]?.invoice;
                    const methodLabels = {
                      cash: "نقدًا",
                      bank_transfer: "حوالة بنكية",
                      check: "شيك",
                    };
                    return (
                      <tr key={pay.documentId}>
                        <td>{i + 1}</td>
                        <td>
                          <strong className="text-primary">{pay.pay_number}</strong>
                        </td>
                        <td>
                          {invoice ? (
                            <Link to={`/invoices/${invoice.documentId}/payments`} className="text-decoration-none">
                              <small className="fw-bold">{invoice.inv_number}</small>
                            </Link>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td>
                          <span className="badge bg-dark fs-6">${pay.amount?.toFixed(2)}</span>
                        </td>
                        <td>
                          <span className="badge bg-info">
                            {methodLabels[pay.payment_method] || pay.payment_method}
                          </span>
                        </td>
                        <td>
                          <small>{formatDate(pay.payment_date)}</small>
                        </td>
                        <td>
                          <small className="text-muted">
                            {pay.reference ? (pay.reference.length > 15 ? pay.reference.slice(0, 15) + "…" : pay.reference) : "—"}
                          </small>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="table-light">
                  <tr>
                    <td colSpan="3" className="text-end fw-bold">إجمالي المدفوعات:</td>
                    <td colSpan="4">
                      <strong className="text-success fs-5">${financials.totalPaid.toFixed(2)}</strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentFinancialStatement;