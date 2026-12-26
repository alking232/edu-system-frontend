import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  fetchPayments,
  fetchPaymentsByInvoice,
  fetchPaymentStats,
  addPayment,
  updatePayment,
  deletePayment,
} from "../../../features/payments/paymentsSlice";
import { fetchInvoiceById } from "../../../features/invoices/invoicesSlice";
import { fetchStudents } from "../../../features/students/studentsSlice";
import { fetchInvoiceTypes } from "../../../features/invoiceTypes/invoiceTypesSlice"; // ✅ إضافة
import { usePreloadFinancialData } from "../../../hooks/usePreloadFinancialData";

const PAYMENT_METHODS = [
  { value: "cash", label: "نقدًا", color: "success", icon: "bi-cash-coin" },
  { value: "bank_transfer", label: "حوالة بنكية", color: "primary", icon: "bi-bank" },
  { value: "check", label: "شيك", color: "warning", icon: "bi-card-checklist" },
];

const getMethod = (v) =>
  PAYMENT_METHODS.find((m) => m.value === v) || {
    label: v,
    color: "secondary",
    icon: "bi-question-circle",
  };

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

function Payments() {
  const dispatch = useDispatch();
  const { invoiceId } = useParams();
  const { payments, loading, error, pagination } = useSelector(
    (state) => state.payments
  );
  const { current: currentInvoice } = useSelector((state) => state.invoices);
  const { students } = useSelector((state) => state.students);
  // ✅ إضافة invoiceTypes من Redux
  const { invoiceTypes } = useSelector((state) => state.invoiceTypes);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filterMethod, setFilterMethod] = useState("");
  const [filterStudent, setFilterStudent] = useState("");
  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentPayment, setCurrentPayment] = useState(null);
  usePreloadFinancialData();
  const emptyForm = {
    pay_number: "",
    amount: "",
    payment_date: new Date().toISOString().split("T")[0],
    payment_method: "cash",
    reference: "",
    notes: "",
    student: currentInvoice?.student?.documentId || "",
    invoice: invoiceId || "",
  };
  const [form, setForm] = useState(emptyForm);

  // ===== تحميل الطلاب والفاتورة =====
  useEffect(() => {
    dispatch(fetchStudents({ page: 1, pageSize: 1000 }));
    if (invoiceId) {
      dispatch(fetchInvoiceById(invoiceId));
    }
  }, [dispatch, invoiceId]);

  // ✅ جلب invoiceTypes فقط إذا كانت فارغة (لـ Breadcrumbs)
  useEffect(() => {
    if (!invoiceTypes || invoiceTypes.length === 0) {
      dispatch(fetchInvoiceTypes());
    }
  }, [dispatch, invoiceTypes]);

  // ===== تحميل المدفوعات =====
  useEffect(() => {
    const filters = {};
    if (filterMethod) filters["filters[payment_method][$eq]"] = filterMethod;
    if (filterStudent) filters["filters[student][documentId][$eq]"] = filterStudent;
    if (search) filters["filters[pay_number][$contains]"] = search;

    if (invoiceId) {
      dispatch(fetchPaymentsByInvoice({ invoiceId, page: currentPage, pageSize, filters }));
    } else {
      dispatch(fetchPayments({ page: currentPage, pageSize, filters }));
    }
  }, [dispatch, currentPage, pageSize, filterMethod, filterStudent, search, invoiceId]);

  // ✅ إحصاءات كامل الجدول: لا تتأثر بالصفحة أو البحث (تُحدَّث عند تغيير الفاتورة)
  useEffect(() => {
    dispatch(fetchPaymentStats({ invoiceId }));
  }, [dispatch, invoiceId]);

  const { page, pageCount, total } = pagination;

  // ===== حساب المدفوع والمتبقي للفاتورة =====
  const invoicePaid = useMemo(() => {
    if (!currentInvoice) return 0;
    return (currentInvoice.invoice_payments || []).reduce(
      (sum, ip) => sum + (ip.amount || 0),
      0
    );
  }, [currentInvoice]);

  const invoiceRemaining = useMemo(() => {
    if (!currentInvoice) return 0;
    return Math.max(0, (currentInvoice.final_amount || 0) - invoicePaid);
  }, [currentInvoice, invoicePaid]);

  // ===== الإحصائيات: من كامل الجدول لا من الصفحة الحالية =====
  const { stats } = useSelector((s) => s.payments);
  const totalPaid = stats.totalPaid; // مجموع كل الدفعات
  const cashCount = stats.cash;
  const bankCount = stats.bank;
  const checkCount = stats.check;

  // ===== التحقق =====
  const validate = () => {
    if (!form.pay_number.trim()) { toast.error("⚠️ رقم الدفعة مطلوب"); return false; }
    if (!form.student) { toast.error("⚠️ يرجى اختيار الطالب"); return false; }
    if (!form.amount || parseFloat(form.amount) <= 0) { toast.error("⚠️ المبلغ يجب أن يكون أكبر من صفر"); return false; }
    if (!form.payment_date) { toast.error("⚠️ تاريخ الدفع مطلوب"); return false; }
    return true;
  };

  const buildPayload = () => ({
    pay_number: form.pay_number.trim(),
    amount: parseFloat(form.amount),
    payment_date: form.payment_date,
    payment_method: form.payment_method,
    reference: form.reference || "",
    notes: form.notes || "",
    student: form.student,
    is_active: true,
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addPayment({ paymentData: buildPayload(), invoiceDocumentId: invoiceId, amount: parseFloat(form.amount) }))
      .unwrap()
      .then(() => {
        toast.success("✅ تم تسجيل الدفعة");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(invoiceId ? fetchPaymentsByInvoice({ invoiceId, page: currentPage, pageSize }) : fetchPayments({ page: currentPage, pageSize }));
        dispatch(fetchPaymentStats({ invoiceId }));
        if (invoiceId) dispatch(fetchInvoiceById(invoiceId));
      })
      .catch((err) => toast.error("❌ " + err));
  };

  const handleUpdate = () => {
    if (!currentPayment || !validate()) return;
    dispatch(updatePayment({ documentId: currentPayment.documentId, data: buildPayload() }))
      .unwrap()
      .then(() => {
        toast.success("✅ تم تعديل الدفعة");
        setShowEditModal(false);
        setCurrentPayment(null);
        dispatch(invoiceId ? fetchPaymentsByInvoice({ invoiceId, page: currentPage, pageSize }) : fetchPayments({ page: currentPage, pageSize }));
        dispatch(fetchPaymentStats({ invoiceId }));
      })
      .catch((err) => toast.error("❌ " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deletePayment(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف الدفعة وتحديث حالة الفاتورة");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(invoiceId ? fetchPaymentsByInvoice({ invoiceId, page: currentPage, pageSize }) : fetchPayments({ page: currentPage, pageSize }));
        dispatch(fetchPaymentStats({ invoiceId }));
        if (invoiceId) dispatch(fetchInvoiceById(invoiceId));
      })
      .catch((err) => toast.error("❌ " + err));
  };

  const openEdit = (p) => {
    setCurrentPayment(p);
    setForm({
      pay_number: p.pay_number || "",
      amount: p.amount?.toString() || "",
      payment_date: p.payment_date || "",
      payment_method: p.payment_method || "cash",
      reference: p.reference || "",
      notes: p.notes || "",
      student: p.student?.documentId || "",
      invoice: invoiceId || "",
    });
    setShowEditModal(true);
  };

  // ===== أرقام الصفحات =====
  const pageNumbers = [];
  const delta = 2;
  const left = Math.max(1, page - delta);
  const right = Math.min(pageCount, page + delta);
  if (left > 1) {
    pageNumbers.push(1);
    if (left > 2) pageNumbers.push("...");
  }
  for (let i = left; i <= right; i++) pageNumbers.push(i);
  if (right < pageCount) {
    if (right < pageCount - 1) pageNumbers.push("...");
    pageNumbers.push(pageCount);
  }

  if (loading && payments.length === 0)
    return <div className="alert alert-info d-flex align-items-center gap-2"><span className="spinner-border spinner-border-sm"></span>جاري التحميل...</div>;

  if (error && payments.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button className="btn btn-sm btn-danger" onClick={() => dispatch(invoiceId ? fetchPaymentsByInvoice({ invoiceId, page: currentPage, pageSize }) : fetchPayments({ page: currentPage, pageSize }))}>
          <i className="bi bi-arrow-clockwise me-1"></i>إعادة المحاولة
        </button>
      </div>
    );

  return (
    <div>
      {/* Breadcrumbs */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link to="/academic-years">السنوات الدراسية</Link>
          </li>
          {currentInvoice?.invoice_type && (
            <>
              <li className="breadcrumb-item">
                <Link to={`/academic-years/${currentInvoice.invoice_type.academic_year?.documentId}/invoice-types`}>
                  أنواع الفواتير
                </Link>
              </li>
              <li className="breadcrumb-item">
                <Link to={`/invoice-types/${currentInvoice.invoice_type.documentId}/invoices`}>
                  الفواتير
                </Link>
              </li>
            </>
          )}
          <li className="breadcrumb-item active">المدفوعات</li>
        </ol>
      </nav>

      {/* بطاقة معلومات الفاتورة الأب */}
      {currentInvoice && (
        <div className="card mb-3 border-primary">
          <div className="card-body">
            <div className="row align-items-center">
              <div className="col-md-8">
                <h4 className="mb-1">
                  <i className="bi bi-receipt me-2 text-primary"></i>
                  فاتورة: {currentInvoice.inv_number}
                  <span className={`badge bg-${currentInvoice.invoice_status === "paid" ? "success" : currentInvoice.invoice_status === "partial" ? "warning" : "danger"} ms-2`}>
                    {currentInvoice.invoice_status === "paid" ? "مدفوعة" : currentInvoice.invoice_status === "partial" ? "جزئية" : "غير مدفوعة"}
                  </span>
                </h4>
                <p className="mb-0 text-muted">
                  <i className="bi bi-person me-1"></i>
                  {studentName(currentInvoice.student)}
                  {currentInvoice.student?.reg_number && ` (${currentInvoice.student.reg_number})`}
                  <span className="mx-2">|</span>
                  <i className="bi bi-tags me-1"></i>
                  {currentInvoice.invoice_type?.name || "—"}
                  <span className="mx-2">|</span>
                  <i className="bi bi-calendar-event me-1"></i>
                  الاستحقاق: {formatDate(currentInvoice.due_date)}
                </p>
              </div>
              <div className="col-md-4 text-md-end">
                <Link to={`/invoice-types/${currentInvoice.invoice_type?.documentId}/invoices`} className="btn btn-outline-secondary btn-sm">
                  <i className="bi bi-arrow-right me-1"></i>العودة للفواتير
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ملخص مالي للفاتورة */}
      {currentInvoice && (
        <div className="row mb-3">
          <div className="col-md-3 col-6">
            <div className="card border-info">
              <div className="card-body text-center">
                <small className="text-muted d-block">المبلغ الكلي</small>
                <h4 className="mb-0 text-info">${currentInvoice.final_amount?.toFixed(2)}</h4>
              </div>
            </div>
          </div>
          <div className="col-md-3 col-6">
            <div className="card border-success">
              <div className="card-body text-center">
                <small className="text-muted d-block">المدفوع</small>
                <h4 className="mb-0 text-success">${invoicePaid.toFixed(2)}</h4>
              </div>
            </div>
          </div>
          <div className="col-md-3 col-6">
            <div className="card border-danger">
              <div className="card-body text-center">
                <small className="text-muted d-block">المتبقي</small>
                <h4 className="mb-0 text-danger">${invoiceRemaining.toFixed(2)}</h4>
              </div>
            </div>
          </div>
          <div className="col-md-3 col-6">
            <div className="card border-warning">
              <div className="card-body text-center">
                <small className="text-muted d-block">نسبة السداد</small>
                <h4 className="mb-0 text-warning">
                  {currentInvoice.final_amount > 0 ? Math.round((invoicePaid / currentInvoice.final_amount) * 100) : 0}%
                </h4>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="row mb-3">
        <div className="col-12">
          <h2><i className="bi bi-cash-stack me-2"></i>المدفوعات {currentInvoice ? `— ${currentInvoice.inv_number}` : ""}</h2>
        </div>
      </div>

      {/* الإحصائيات */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner"><h3>{total}</h3><p>إجمالي الدفعات</p></div>
            <div className="icon"><i className="bi bi-cash-stack"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner"><h3>${totalPaid.toFixed(2)}</h3><p>إجمالي المحصّل</p></div>
            <div className="icon"><i className="bi bi-currency-dollar"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner"><h3>{cashCount}</h3><p>دفعات نقدية</p></div>
            <div className="icon"><i className="bi bi-cash-coin"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner"><h3>{bankCount + checkCount}</h3><p>حوالات وشيكات</p></div>
            <div className="icon"><i className="bi bi-bank"></i></div>
          </div>
        </div>
      </div>

      {/* الجدول */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">سجل المدفوعات</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button className="btn btn-primary btn-sm" onClick={() => {
              const year = new Date().getFullYear();
              const count = total + 1;
              setForm({ ...emptyForm, pay_number: `PAY-${year}-${String(count).padStart(4, "0")}` });
              setShowAddModal(true);
            }}>
              <i className="bi bi-plus-lg me-1"></i>دفعة جديدة
            </button>
            <select className="form-select form-select-sm w-auto" value={filterMethod} onChange={(e) => { setFilterMethod(e.target.value); setCurrentPage(1); }}>
              <option value="">كل الطرق</option>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
            <select className="form-select form-select-sm w-auto" value={filterStudent} onChange={(e) => { setFilterStudent(e.target.value); setCurrentPage(1); }}>
              <option value="">كل الطلاب</option>
              {(students || []).map((s) => <option key={s.documentId} value={s.documentId}>{studentName(s)}</option>)}
            </select>
            <input type="text" className="form-control form-control-sm w-auto" placeholder="ابحث برقم الدفعة..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} />
          </div>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-bordered table-striped table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>رقم الدفعة</th>
                  <th>الطالب</th>
                  <th>المبلغ</th>
                  <th>طريقة الدفع</th>
                  <th>تاريخ الدفع</th>
                  <th>المرجع</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr><td colSpan="8" className="text-center text-muted py-4">{search || filterMethod || filterStudent ? "لا توجد نتائج 🔍" : "لا توجد مدفوعات"}</td></tr>
                ) : (
                  payments.map((p, i) => {
                    const method = getMethod(p.payment_method);
                    return (
                      <tr key={p.documentId}>
                        <td>{(page - 1) * pageSize + i + 1}</td>
                        <td><strong className="text-primary">{p.pay_number}</strong></td>
                        <td>
                          <Link to={`/students/${p.student?.documentId}`} className="text-decoration-none fw-bold">{studentName(p.student)}</Link>
                          {p.student?.reg_number && <small className="text-muted d-block">{p.student.reg_number}</small>}
                        </td>
                        <td><span className="badge bg-dark fs-6">${p.amount?.toFixed(2)}</span></td>
                        <td><span className={`badge bg-${method.color}`}><i className={`bi ${method.icon} me-1`}></i>{method.label}</span></td>
                        <td><small>{formatDate(p.payment_date)}</small></td>
                        <td><small className="text-muted">{p.reference ? (p.reference.length > 15 ? p.reference.slice(0, 15) + "…" : p.reference) : "—"}</small></td>
                        <td>
                          <button className="btn btn-sm btn-warning me-1" title="تعديل" onClick={() => openEdit(p)}>
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button className="btn btn-sm btn-danger" title="حذف" onClick={() => { setSelectedId(p.documentId); setShowDeleteModal(true); }}>
                            <i className="bi bi-trash"></i>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pageCount > 1 && (
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3 pt-3 border-top">
              <div className="d-flex align-items-center gap-2">
                <small className="text-muted">صفحة <strong>{page}</strong> من <strong>{pageCount}</strong> · إجمالي <strong>{total}</strong> دفعة</small>
                <select className="form-select form-select-sm w-auto" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}>
                  {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} لكل صفحة</option>)}
                </select>
              </div>
              <nav>
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item ${page === 1 ? "disabled" : ""}`}>
                    <button className="page-link" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}><i className="bi bi-chevron-right"></i></button>
                  </li>
                  {pageNumbers.map((p, idx) => p === "..." ? (
                    <li key={`dots-${idx}`} className="page-item disabled"><span className="page-link">…</span></li>
                  ) : (
                    <li key={p} className={`page-item ${p === page ? "active" : ""}`}>
                      <button className="page-link" onClick={() => setCurrentPage(p)}>{p}</button>
                    </li>
                  ))}
                  <li className={`page-item ${page === pageCount ? "disabled" : ""}`}>
                    <button className="page-link" onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}><i className="bi bi-chevron-left"></i></button>
                  </li>
                </ul>
              </nav>
            </div>
          )}
        </div>
      </div>

      {/* مودال الإضافة */}
      {showAddModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }} onClick={() => setShowAddModal(false)}>
          <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">تسجيل دفعة جديدة</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <div className="modal-body">
                <PaymentForm form={form} setForm={setForm} students={students} invoiceRemaining={invoiceRemaining} isEdit={false} />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>إلغاء</button>
                <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={loading}>{loading ? "جاري..." : "تسجيل الدفعة"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* مودال التعديل */}
      {showEditModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }} onClick={() => setShowEditModal(false)}>
          <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">تعديل الدفعة</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <div className="modal-body">
                <PaymentForm form={form} setForm={setForm} students={students} invoiceRemaining={invoiceRemaining} isEdit={true} />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>إلغاء</button>
                <button type="button" className="btn btn-primary" onClick={handleUpdate} disabled={loading}>{loading ? "جاري..." : "حفظ التعديل"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* مودال الحذف */}
      {showDeleteModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }} onClick={() => setShowDeleteModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">تأكيد حذف الدفعة</h5>
                <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body">
                <p className="alert alert-danger mb-0">هل أنت متأكد من حذف هذه الدفعة؟<br /><small>⚠️ سيتم حذف الربط مع الفاتورة وتحديث حالة الفاتورة تلقائياً.</small></p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>إلغاء</button>
                <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={loading}>{loading ? "جاري..." : "نعم، احذف"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== مكون نموذج الدفعة =====
function PaymentForm({ form, setForm, students, invoiceRemaining, isEdit = false }) {
  return (
    <>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">رقم الدفعة *</label>
          <input type="text" className="form-control" value={form.pay_number} onChange={(e) => setForm({ ...form, pay_number: e.target.value })} />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">الطالب *</label>
          <select className="form-select" value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} disabled={isEdit}>
            <option value="">-- اختر طالباً --</option>
            {(students || []).map((s) => <option key={s.documentId} value={s.documentId}>{studentName(s)}{s.reg_number ? ` (${s.reg_number})` : ""}</option>)}
          </select>
        </div>
      </div>
      <div className="row">
        <div className="col-md-4 mb-2">
          <label className="form-label">المبلغ *</label>
          <div className="input-group">
            <span className="input-group-text">$</span>
            <input type="number" className="form-control" value={form.amount} max={invoiceRemaining || undefined} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          {invoiceRemaining > 0 && !isEdit && (
            <button type="button" className="btn btn-sm btn-outline-success mt-1 w-100" onClick={() => setForm({ ...form, amount: invoiceRemaining.toFixed(2) })}>
              <i className="bi bi-check-all me-1"></i>سدّد المتبقي كاملاً (${invoiceRemaining.toFixed(2)})
            </button>
          )}
        </div>
        <div className="col-md-4 mb-2">
          <label className="form-label">تاريخ الدفع *</label>
          <input type="date" className="form-control" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
        </div>
        <div className="col-md-4 mb-2">
          <label className="form-label">طريقة الدفع</label>
          <select className="form-select" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
            {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
      </div>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">رقم المرجع</label>
          <input type="text" className="form-control" placeholder="رقم الشيك أو المعاملة البنكية" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">ملاحظات</label>
          <input type="text" className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>
      </div>
    </>
  );
}

export default Payments;