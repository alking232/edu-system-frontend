import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  fetchInvoices,
  fetchInvoicesByType,
  fetchInvoiceStats,
  addInvoice,
  updateInvoice,
  deleteInvoice,
} from "../../../features/invoices/invoicesSlice";
import { fetchStudents } from "../../../features/students/studentsSlice";
import { fetchInvoiceTypes } from "../../../features/invoiceTypes/invoiceTypesSlice";
import { usePreloadFinancialData } from "../../../hooks/usePreloadFinancialData";
const STATUS_OPTIONS = [
  { value: "unpaid", label: "غير مدفوعة", color: "danger" },
  { value: "partial", label: "مدفوعة جزئياً", color: "warning" },
  { value: "paid", label: "مدفوعة", color: "success" },
];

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

function Invoices() {
  const dispatch = useDispatch();
  const { typeId } = useParams();
  const { invoices, loading, error, pagination } = useSelector(
    (state) => state.invoices
  );

  const { students } = useSelector((state) => state.students);
  const { invoiceTypes } = useSelector((state) => state.invoiceTypes);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterStudent, setFilterStudent] = useState("");
  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentInvoice, setCurrentInvoice] = useState(null);
 usePreloadFinancialData();
  const emptyForm = {
    inv_number: "",
    amount: "",
    discount: 0,
    final_amount: "",
    issue_date: "",
    due_date: "",
    invoice_status: "unpaid",
    student: "",
    invoice_type: typeId || "",
    notes: "",
    is_active: true,
  };
  const [form, setForm] = useState(emptyForm);

  // النوع الحالي (الأب)
  const currentType = useMemo(
    () => (invoiceTypes || []).find((t) => t.documentId === typeId),
    [invoiceTypes, typeId]
  );

  // ===== تحميل الطلاب =====
  useEffect(() => {
    dispatch(fetchStudents({ page: 1, pageSize: 1000 }));
  }, [dispatch]);

  // ✅ جلب invoiceTypes فقط إذا كانت فارغة (يمنع الطلبات المكررة)
  useEffect(() => {
    if (!invoiceTypes || invoiceTypes.length === 0) {
      dispatch(fetchInvoiceTypes());
    }
  }, [dispatch, invoiceTypes]);

  // ===== تحميل الفواتير =====
  useEffect(() => {
    const filters = {};
    if (filterStatus) {
      filters["filters[invoice_status][$eq]"] = filterStatus;
    }
    if (filterStudent) {
      filters["filters[student][documentId][$eq]"] = filterStudent;
    }
    if (search) {
      filters["filters[inv_number][$contains]"] = search;
    }

    if (typeId) {
      dispatch(fetchInvoicesByType({ typeId, page: currentPage, pageSize, filters }));
    } else {
      dispatch(fetchInvoices({ page: currentPage, pageSize, filters }));
    }
  }, [dispatch, currentPage, pageSize, filterStatus, filterStudent, search, typeId]);

  // ✅ إحصاءات كامل الجدول: لا تتأثر بالصفحة أو البحث (تُحدَّث عند تغيير نوع الفاتورة)
  useEffect(() => {
    dispatch(fetchInvoiceStats({ typeId }));
  }, [dispatch, typeId]);

  const { page, pageCount, total } = pagination;

  // ===== حساب final_amount ديناميكياً =====
  const calculatedFinalAmount = useMemo(() => {
    const amount = parseFloat(form.amount) || 0;
    const discount = parseFloat(form.discount) || 0;
    return Math.max(0, amount - discount).toFixed(2);
  }, [form.amount, form.discount]);

  // ===== الإحصائيات: من كامل الجدول لا من الصفحة الحالية =====
  const { stats } = useSelector((s) => s.invoices);
  const totalAmount = stats.totalAmount; // مجموع كل الفواتير
  const paidCount = stats.paid;
  const unpaidCount = stats.unpaid;
  const partialCount = stats.partial;

  // ===== بناء رقم الفاتورة تلقائياً =====
  const generateNumber = () => {
    const year = new Date().getFullYear();
    const count = total + 1;
    return `INV-${year}-${String(count).padStart(4, "0")}`;
  };

  const validate = () => {
    if (!form.inv_number.trim()) { toast.error("⚠️ رقم الفاتورة مطلوب"); return false; }
    if (!form.student) { toast.error("⚠️ يرجى اختيار الطالب"); return false; }
    if (!form.invoice_type) { toast.error("⚠️ يرجى اختيار نوع الفاتورة"); return false; }
    if (!form.amount || parseFloat(form.amount) <= 0) { toast.error("⚠️ المبلغ يجب أن يكون أكبر من صفر"); return false; }
    if (!form.issue_date) { toast.error("⚠️ تاريخ الإصدار مطلوب"); return false; }
    if (!form.due_date) { toast.error("⚠️ تاريخ الاستحقاق مطلوب"); return false; }
    return true;
  };

  const buildPayload = () => ({
    inv_number: form.inv_number.trim(),
    amount: parseFloat(form.amount),
    discount: parseFloat(form.discount) || 0,
    final_amount: parseFloat(calculatedFinalAmount),
    issue_date: form.issue_date,
    due_date: form.due_date,
    invoice_status: form.invoice_status,
    student: form.student,
    invoice_type: form.invoice_type,
    notes: form.notes || "",
    is_active: true,
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addInvoice(buildPayload()))
      .unwrap()
      .then(() => {
        toast.success("✅ تمت إضافة الفاتورة");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(typeId ? fetchInvoicesByType({ typeId, page: currentPage, pageSize }) : fetchInvoices({ page: currentPage, pageSize }));
        dispatch(fetchInvoiceStats({ typeId }));
      })
      .catch((err) => toast.error("❌ " + err));
  };

  const handleUpdate = () => {
    if (!currentInvoice || !validate()) return;
    dispatch(updateInvoice({ documentId: currentInvoice.documentId, data: buildPayload() }))
      .unwrap()
      .then(() => {
        toast.success("✅ تم تعديل الفاتورة");
        setShowEditModal(false);
        setCurrentInvoice(null);
        dispatch(typeId ? fetchInvoicesByType({ typeId, page: currentPage, pageSize }) : fetchInvoices({ page: currentPage, pageSize }));
        dispatch(fetchInvoiceStats({ typeId }));
      })
      .catch((err) => toast.error("❌ " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteInvoice(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف الفاتورة");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(typeId ? fetchInvoicesByType({ typeId, page: currentPage, pageSize }) : fetchInvoices({ page: currentPage, pageSize }));
        dispatch(fetchInvoiceStats({ typeId }));
      })
      .catch((err) => toast.error("❌ " + err));
  };

  const openEdit = (inv) => {
    setCurrentInvoice(inv);
    setForm({
      inv_number: inv.inv_number || "",
      amount: inv.amount?.toString() || "",
      discount: inv.discount?.toString() || "0",
      final_amount: inv.final_amount?.toString() || "",
      issue_date: inv.issue_date || "",
      due_date: inv.due_date || "",
      invoice_status: inv.invoice_status || "unpaid",
      student: inv.student?.documentId || "",
      invoice_type: inv.invoice_type?.documentId || typeId || "",
      notes: inv.notes || "",
      is_active: inv.is_active ?? true,
    });
    setShowEditModal(true);
  };

  const getStatusBadge = (status) => {
    const opt = STATUS_OPTIONS.find((s) => s.value === status);
    return opt || { label: status, color: "secondary" };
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

  if (loading && invoices.length === 0)
    return <div className="alert alert-info d-flex align-items-center gap-2"><span className="spinner-border spinner-border-sm"></span>جاري التحميل...</div>;

  if (error && invoices.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button className="btn btn-sm btn-danger" onClick={() => dispatch(typeId ? fetchInvoicesByType({ typeId, page: currentPage, pageSize }) : fetchInvoices({ page: currentPage, pageSize }))}>
          <i className="bi bi-arrow-clockwise me-1"></i>إعادة المحاولة
        </button>
      </div>
    );

  return (
    <div>
      {/* Breadcrumbs */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link to="/academic-years">السنوات الدراسية</Link></li>
          {currentType && (
            <>
              <li className="breadcrumb-item">
                <Link to={`/academic-years/${currentType.academic_year?.documentId}/invoice-types`}>
                  أنواع الفواتير
                </Link>
              </li>
              <li className="breadcrumb-item active">الفواتير</li>
            </>
          )}
          {!currentType && <li className="breadcrumb-item active">الفواتير</li>}
        </ol>
      </nav>

      {/* بطاقة معلومات الأب */}
      {currentType && (
        <div className="card mb-3 border-primary">
          <div className="card-body">
            <div className="row align-items-center">
              <div className="col-md-8">
                <h4 className="mb-1">
                  <i className="bi bi-tags me-2 text-primary"></i>
                  {currentType.name}
                  <span className="badge bg-secondary ms-2">{currentType.code}</span>
                </h4>
                <p className="mb-0 text-muted">
                  <i className="bi bi-calendar3 me-1"></i>
                  {currentType.academic_year?.name || "—"}
                  {currentType.academic_year?.is_current && <span className="badge bg-success ms-1">الحالية</span>}
                  <span className="mx-2">|</span>
                  <i className="bi bi-cash-stack me-1"></i>
                  المبلغ الافتراضي: ${currentType.default_amount?.toFixed(2)}
                  <span className="mx-2">|</span>
                  {currentType.is_required ? (
                    <span className="badge bg-success">إلزامي</span>
                  ) : (
                    <span className="badge bg-warning text-dark">اختياري</span>
                  )}
                </p>
              </div>
              <div className="col-md-4 text-md-end">
                <Link
                  to={`/academic-years/${currentType.academic_year?.documentId}/invoice-types`}
                  className="btn btn-outline-secondary btn-sm"
                >
                  <i className="bi bi-arrow-right me-1"></i>العودة لأنواع الفواتير
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="row mb-3">
        <div className="col-12">
          <h2><i className="bi bi-receipt me-2"></i>الفواتير {currentType ? `— ${currentType.name}` : ""}</h2>
        </div>
      </div>

      {/* الإحصائيات */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner"><h3>{total}</h3><p>إجمالي الفواتير</p></div>
            <div className="icon"><i className="bi bi-receipt"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner"><h3>${totalAmount.toFixed(2)}</h3><p>إجمالي المبالغ</p></div>
            <div className="icon"><i className="bi bi-cash-stack"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner"><h3>{paidCount}</h3><p>مدفوعة</p></div>
            <div className="icon"><i className="bi bi-check-circle-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-danger">
            <div className="inner"><h3>{unpaidCount}</h3><p>غير مدفوعة</p></div>
            <div className="icon"><i className="bi bi-x-circle-fill"></i></div>
          </div>
        </div>
      </div>

      {/* بطاقة مدفوعة جزئياً */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner"><h3>{partialCount}</h3><p>مدفوعة جزئياً</p></div>
            <div className="icon"><i className="bi bi-hourglass-split"></i></div>
          </div>
        </div>
      </div>

      {/* الجدول */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة الفواتير</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button className="btn btn-primary btn-sm" onClick={() => { setForm({ ...emptyForm, inv_number: generateNumber() }); setShowAddModal(true); }}>
              <i className="bi bi-plus-lg me-1"></i>فاتورة جديدة
            </button>
            <select className="form-select form-select-sm w-auto" value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}>
              <option value="">كل الحالات</option>
              {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select className="form-select form-select-sm w-auto" value={filterStudent} onChange={(e) => { setFilterStudent(e.target.value); setCurrentPage(1); }}>
              <option value="">كل الطلاب</option>
              {(students || []).map((s) => <option key={s.documentId} value={s.documentId}>{studentName(s)}</option>)}
            </select>
            <input type="text" className="form-control form-control-sm w-auto" placeholder="ابحث برقم الفاتورة..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} />
          </div>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-bordered table-striped table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>رقم الفاتورة</th>
                  <th>الطالب</th>
                  <th>المبلغ</th>
                  <th>المدفوع</th>
                  <th>المتبقي</th>
                  <th>الحالة</th>
                  <th>الاستحقاق</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr><td colSpan="9" className="text-center text-muted py-4">{search || filterStatus || filterStudent ? "لا توجد نتائج 🔍" : "لا توجد فواتير"}</td></tr>
                ) : (
                  invoices.map((inv, i) => {
                    const status = getStatusBadge(inv.invoice_status);
                    const paid = (inv.invoice_payments || []).reduce((sum, ip) => sum + (ip.amount || 0), 0);
                    const remaining = Math.max(0, (inv.final_amount || 0) - paid);
                    return (
                      <tr key={inv.documentId}>
                        <td>{(page - 1) * pageSize + i + 1}</td>
                        <td><strong className="text-primary">{inv.inv_number}</strong></td>
                        <td>
                          <Link to={`/students/${inv.student?.documentId}`} className="text-decoration-none fw-bold">{studentName(inv.student)}</Link>
                          {inv.student?.reg_number && <small className="text-muted d-block">{inv.student.reg_number}</small>}
                        </td>
                        <td>
                          <strong>${inv.final_amount?.toFixed(2)}</strong>
                          {inv.discount > 0 && <small className="text-success d-block">خصم: ${inv.discount.toFixed(2)}</small>}
                        </td>
                        <td><span className="text-success fw-bold">${paid.toFixed(2)}</span></td>
                        <td><span className={`fw-bold ${remaining > 0 ? "text-danger" : "text-success"}`}>${remaining.toFixed(2)}</span></td>
                        <td><span className={`badge bg-${status.color}`}>{status.label}</span></td>
                        <td><small>{formatDate(inv.due_date)}</small></td>
                        <td>
                          <Link to={`/invoices/${inv.documentId}/payments`} className="btn btn-sm btn-info me-1" title="المدفوعات">
                            <i className="bi bi-cash-stack"></i>
                          </Link>
                          <button className="btn btn-sm btn-warning me-1" title="تعديل" onClick={() => openEdit(inv)}>
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button className="btn btn-sm btn-danger" title="حذف" onClick={() => { setSelectedId(inv.documentId); setShowDeleteModal(true); }}>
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
                <small className="text-muted">صفحة <strong>{page}</strong> من <strong>{pageCount}</strong> · إجمالي <strong>{total}</strong> فاتورة</small>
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
                <h5 className="modal-title">إضافة فاتورة جديدة</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <div className="modal-body">
                <InvoiceForm form={form} setForm={setForm} students={students} invoiceTypes={invoiceTypes} calculatedFinalAmount={calculatedFinalAmount} />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>إلغاء</button>
                <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={loading}>{loading ? "جاري..." : "حفظ"}</button>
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
                <h5 className="modal-title">تعديل الفاتورة</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <div className="modal-body">
                <InvoiceForm form={form} setForm={setForm} students={students} invoiceTypes={invoiceTypes} calculatedFinalAmount={calculatedFinalAmount} />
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
                <h5 className="modal-title">تأكيد حذف الفاتورة</h5>
                <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body">
                <p className="alert alert-danger mb-0">هل أنت متأكد من حذف هذه الفاتورة؟<br /><small>⚠️ سيُحذف معها كل المدفوعات المرتبطة.</small></p>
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

// ===== مكون نموذج الفاتورة =====
function InvoiceForm({ form, setForm, students, invoiceTypes, calculatedFinalAmount }) {
  return (
    <>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">رقم الفاتورة *</label>
          <input type="text" className="form-control" value={form.inv_number} onChange={(e) => setForm({ ...form, inv_number: e.target.value })} />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">الحالة</label>
          <select className="form-select" value={form.invoice_status} onChange={(e) => setForm({ ...form, invoice_status: e.target.value })}>
            {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">الطالب *</label>
          <select className="form-select" value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })}>
            <option value="">-- اختر طالباً --</option>
            {(students || []).map((s) => <option key={s.documentId} value={s.documentId}>{studentName(s)}{s.reg_number ? ` (${s.reg_number})` : ""}</option>)}
          </select>
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">نوع الفاتورة *</label>
          <select className="form-select" value={form.invoice_type} onChange={(e) => setForm({ ...form, invoice_type: e.target.value })}>
            <option value="">-- اختر النوع --</option>
            {(invoiceTypes || []).map((t) => <option key={t.documentId} value={t.documentId}>{t.name} — ${t.default_amount}{t.academic_year?.name ? ` (${t.academic_year.name})` : ""}</option>)}
          </select>
        </div>
      </div>
      <div className="row">
        <div className="col-md-4 mb-2">
          <label className="form-label">المبلغ الأصلي *</label>
          <input type="number" className="form-control" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </div>
        <div className="col-md-4 mb-2">
          <label className="form-label">الخصم</label>
          <input type="number" className="form-control" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} />
        </div>
        <div className="col-md-4 mb-2">
          <label className="form-label">المبلغ النهائي</label>
          <input type="number" className="form-control bg-light" value={calculatedFinalAmount} readOnly />
          <small className="text-muted">يُحسب تلقائياً</small>
        </div>
      </div>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">تاريخ الإصدار *</label>
          <input type="date" className="form-control" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">تاريخ الاستحقاق *</label>
          <input type="date" className="form-control" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
        </div>
      </div>
      <div className="mb-2">
        <label className="form-label">ملاحظات</label>
        <textarea className="form-control" rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </div>
    </>
  );
}

export default Invoices;