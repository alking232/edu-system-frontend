import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  fetchInvoiceTypes,
  fetchInvoiceTypesByYear,
  fetchInvoiceTypeStats,
  addInvoiceType,
  updateInvoiceType,
  deleteInvoiceType,
} from "../../../features/invoiceTypes/invoiceTypesSlice";
import { fetchAcademicYears } from "../../../features/academicYears/academicYearsSlice";
import { usePreloadFinancialData } from "../../../hooks/usePreloadFinancialData";
function InvoiceTypes() {
  const dispatch = useDispatch();
  const { yearId } = useParams();
  const { invoiceTypes, loading, error } = useSelector((state) => state.invoiceTypes);
  const { academicYears } = useSelector((state) => state.academicYears);

  const [filterRequired, setFilterRequired] = useState("");
  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentType, setCurrentType] = useState(null);
  usePreloadFinancialData();
  const emptyForm = {
    name: "",
    code: "",
    default_amount: "",
    description: "",
    is_required: true,
    is_active: true,
    academic_year: yearId || "",
  };
  const [form, setForm] = useState(emptyForm);

  // السنة الحالية (الأب)
  const currentYear = useMemo(
    () => (academicYears || []).find((y) => y.documentId === yearId),
    [academicYears, yearId]
  );

  // ✅ جلب academicYears فقط إذا كانت فارغة
  useEffect(() => {
    if (!academicYears || academicYears.length === 0) {
      dispatch(fetchAcademicYears());
    }
  }, [dispatch, academicYears]);

  // ===== تحميل أنواع الفواتير =====
  useEffect(() => {
    if (yearId) {
      dispatch(fetchInvoiceTypesByYear(yearId));
    } else {
      dispatch(fetchInvoiceTypes());
    }
    dispatch(fetchInvoiceTypeStats({ yearId }));
  }, [dispatch, yearId]);

  const filteredTypes = useMemo(() => {
    let result = invoiceTypes || [];
    if (filterRequired !== "") {
      const req = filterRequired === "true";
      result = result.filter((t) => t.is_required === req);
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) => (t.name || "").toLowerCase().includes(q) || (t.code || "").toLowerCase().includes(q)
      );
    }
    return result;
  }, [invoiceTypes, filterRequired, search]);

  // ===== الإحصائيات: من كامل الجدول لا من القائمة المسقوفة/المفلترة =====
  const { stats } = useSelector((s) => s.invoiceTypes);
  const totalTypes = stats.total;
  const totalAmount = stats.totalAmount;
  const requiredCount = stats.required;
  const optionalCount = stats.optional;

  const validate = () => {
    if (!form.name.trim()) { toast.error("⚠️ الاسم مطلوب"); return false; }
    if (!form.code.trim()) { toast.error("⚠️ الرمز مطلوب"); return false; }
    if (!form.default_amount || parseFloat(form.default_amount) <= 0) { toast.error("⚠️ المبلغ يجب أن يكون > 0"); return false; }
    if (!form.academic_year) { toast.error("⚠️ اختر السنة الدراسية"); return false; }
    return true;
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    code: form.code.trim(),
    default_amount: parseFloat(form.default_amount),
    description: form.description || "",
    is_required: form.is_required,
    is_active: form.is_active,
    academic_year: form.academic_year,
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addInvoiceType(buildPayload()))
      .unwrap()
      .then(() => { toast.success("✅ تمت الإضافة"); setShowAddModal(false); setForm(emptyForm); dispatch(yearId ? fetchInvoiceTypesByYear(yearId) : fetchInvoiceTypes()); dispatch(fetchInvoiceTypeStats({ yearId })); })
      .catch((err) => toast.error("❌ " + err));
  };

  const handleUpdate = () => {
    if (!currentType || !validate()) return;
    dispatch(updateInvoiceType({ documentId: currentType.documentId, data: buildPayload() }))
      .unwrap()
      .then(() => { toast.success("✅ تم التعديل"); setShowEditModal(false); setCurrentType(null); dispatch(yearId ? fetchInvoiceTypesByYear(yearId) : fetchInvoiceTypes()); dispatch(fetchInvoiceTypeStats({ yearId })); })
      .catch((err) => toast.error("❌ " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteInvoiceType(selectedId))
      .unwrap()
      .then(() => { toast.success("تم الحذف"); setShowDeleteModal(false); setSelectedId(null); dispatch(yearId ? fetchInvoiceTypesByYear(yearId) : fetchInvoiceTypes()); dispatch(fetchInvoiceTypeStats({ yearId })); })
      .catch((err) => toast.error("❌ " + err));
  };

  const openEdit = (type) => {
    setCurrentType(type);
    setForm({
      name: type.name || "",
      code: type.code || "",
      default_amount: type.default_amount?.toString() || "",
      description: type.description || "",
      is_required: type.is_required ?? true,
      is_active: type.is_active ?? true,
      academic_year: type.academic_year?.documentId || yearId || "",
    });
    setShowEditModal(true);
  };

  if (loading && invoiceTypes.length === 0)
    return <div className="alert alert-info d-flex align-items-center gap-2"><span className="spinner-border spinner-border-sm"></span>جاري التحميل...</div>;

  if (error && invoiceTypes.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button className="btn btn-sm btn-danger" onClick={() => dispatch(yearId ? fetchInvoiceTypesByYear(yearId) : fetchInvoiceTypes())}>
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
          <li className="breadcrumb-item active">أنواع الفواتير</li>
        </ol>
      </nav>

      {/* بطاقة معلومات الأب */}
      {currentYear && (
        <div className="card mb-3 border-primary">
          <div className="card-body">
            <div className="row align-items-center">
              <div className="col-md-8">
                <h4 className="mb-1">
                  <i className="bi bi-calendar3 me-2 text-primary"></i>
                  {currentYear.name}
                  {currentYear.is_current && <span className="badge bg-success ms-2">الحالية</span>}
                </h4>
                <p className="mb-0 text-muted">
                  <i className="bi bi-calendar-range me-1"></i>
                  {new Date(currentYear.start_date).toLocaleDateString("ar")} — {new Date(currentYear.end_date).toLocaleDateString("ar")}
                </p>
              </div>
              <div className="col-md-4 text-md-end">
                <Link to="/academic-years" className="btn btn-outline-secondary btn-sm">
                  <i className="bi bi-arrow-right me-1"></i>العودة للسنوات
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="row mb-3">
        <div className="col-12">
          <h2><i className="bi bi-tags me-2"></i>أنواع الفواتير {currentYear ? `— ${currentYear.name}` : ""}</h2>
        </div>
      </div>

      {/* الإحصائيات المخصصة */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner"><h3>{totalTypes}</h3><p>إجمالي الأنواع</p></div>
            <div className="icon"><i className="bi bi-tags"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner"><h3>${totalAmount.toFixed(2)}</h3><p>مجموع المبالغ</p></div>
            <div className="icon"><i className="bi bi-cash-stack"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner"><h3>{requiredCount}</h3><p>إلزامية</p></div>
            <div className="icon"><i className="bi bi-check-circle-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner"><h3>{optionalCount}</h3><p>اختيارية</p></div>
            <div className="icon"><i className="bi bi-question-circle-fill"></i></div>
          </div>
        </div>
      </div>

      {/* الجدول */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة أنواع الفواتير</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button className="btn btn-primary btn-sm" onClick={() => { setForm(emptyForm); setShowAddModal(true); }}>
              <i className="bi bi-plus-lg me-1"></i>نوع جديد
            </button>
            <select className="form-select form-select-sm w-auto" value={filterRequired} onChange={(e) => setFilterRequired(e.target.value)}>
              <option value="">كل الأنواع</option>
              <option value="true">إلزامية فقط</option>
              <option value="false">اختيارية فقط</option>
            </select>
            <input type="text" className="form-control form-control-sm w-auto" placeholder="ابحث..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-bordered table-striped table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>الاسم</th>
                  <th>الرمز</th>
                  <th>المبلغ</th>
                  <th>النوع</th>
                  <th>الحالة</th>
                  <th>عدد الفواتير</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredTypes.length === 0 ? (
                  <tr><td colSpan="8" className="text-center text-muted py-4">{search || filterRequired !== "" ? "لا توجد نتائج 🔍" : "لا توجد أنواع فواتير"}</td></tr>
                ) : (
                  filteredTypes.map((type, i) => (
                    <tr key={type.documentId}>
                      <td>{i + 1}</td>
                      <td>
                        <strong>{type.name}</strong>
                        {type.description && <small className="text-muted d-block">{type.description.length > 40 ? type.description.slice(0, 40) + "…" : type.description}</small>}
                      </td>
                      <td><span className="badge bg-secondary">{type.code}</span></td>
                      <td><strong className="text-primary">${type.default_amount?.toFixed(2)}</strong></td>
                      <td>{type.is_required ? <span className="badge bg-success">إلزامي</span> : <span className="badge bg-warning text-dark">اختياري</span>}</td>
                      <td>{type.is_active ? <span className="badge bg-success">نشط</span> : <span className="badge bg-secondary">معطل</span>}</td>
                      <td><span className="badge bg-info">{(type.invoices || []).length} فاتورة</span></td>
                      <td>
                        <Link to={`/invoice-types/${type.documentId}/invoices`} className="btn btn-sm btn-info me-1" title="الفواتير">
                          <i className="bi bi-receipt"></i>
                        </Link>
                        <button className="btn btn-sm btn-warning me-1" title="تعديل" onClick={() => openEdit(type)}>
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button className="btn btn-sm btn-danger" title="حذف" onClick={() => { setSelectedId(type.documentId); setShowDeleteModal(true); }}>
                          <i className="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* مودال الإضافة */}
      {showAddModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }} onClick={() => setShowAddModal(false)}>
          <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">إضافة نوع فاتورة جديد</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <label className="form-label">اسم نوع الفاتورة *</label>
                    <input type="text" className="form-control" placeholder="مثال: رسوم الفصل الأول" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="col-md-6 mb-2">
                    <label className="form-label">الرمز *</label>
                    <input type="text" className="form-control" placeholder="SEM1-FEE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
                  </div>
                </div>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <label className="form-label">المبلغ الافتراضي *</label>
                    <div className="input-group">
                      <span className="input-group-text">$</span>
                      <input type="number" className="form-control" value={form.default_amount} onChange={(e) => setForm({ ...form, default_amount: e.target.value })} />
                    </div>
                  </div>
                  <div className="col-md-6 mb-2">
                    <label className="form-label">السنة الدراسية *</label>
                    <select className="form-select" value={form.academic_year} onChange={(e) => setForm({ ...form, academic_year: e.target.value })}>
                      <option value="">-- اختر السنة --</option>
                      {(academicYears || []).map((y) => (
                        <option key={y.documentId} value={y.documentId}>{y.name}{y.is_current ? " (الحالية)" : ""}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mb-2">
                  <label className="form-label">الوصف</label>
                  <textarea className="form-control" rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="is_required" checked={form.is_required} onChange={(e) => setForm({ ...form, is_required: e.target.checked })} />
                      <label className="form-check-label" htmlFor="is_required"><strong>إلزامي</strong></label>
                    </div>
                  </div>
                  <div className="col-md-6 mb-2">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="is_active" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                      <label className="form-check-label" htmlFor="is_active"><strong>نشط</strong></label>
                    </div>
                  </div>
                </div>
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
                <h5 className="modal-title">تعديل نوع الفاتورة</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <label className="form-label">اسم نوع الفاتورة *</label>
                    <input type="text" className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="col-md-6 mb-2">
                    <label className="form-label">الرمز *</label>
                    <input type="text" className="form-control" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
                  </div>
                </div>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <label className="form-label">المبلغ الافتراضي *</label>
                    <div className="input-group">
                      <span className="input-group-text">$</span>
                      <input type="number" className="form-control" value={form.default_amount} onChange={(e) => setForm({ ...form, default_amount: e.target.value })} />
                    </div>
                  </div>
                  <div className="col-md-6 mb-2">
                    <label className="form-label">السنة الدراسية *</label>
                    <select className="form-select" value={form.academic_year} onChange={(e) => setForm({ ...form, academic_year: e.target.value })}>
                      <option value="">-- اختر السنة --</option>
                      {(academicYears || []).map((y) => (
                        <option key={y.documentId} value={y.documentId}>{y.name}{y.is_current ? " (الحالية)" : ""}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mb-2">
                  <label className="form-label">الوصف</label>
                  <textarea className="form-control" rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="is_required_edit" checked={form.is_required} onChange={(e) => setForm({ ...form, is_required: e.target.checked })} />
                      <label className="form-check-label" htmlFor="is_required_edit"><strong>إلزامي</strong></label>
                    </div>
                  </div>
                  <div className="col-md-6 mb-2">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="is_active_edit" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                      <label className="form-check-label" htmlFor="is_active_edit"><strong>نشط</strong></label>
                    </div>
                  </div>
                </div>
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
                <h5 className="modal-title">تأكيد الحذف</h5>
                <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body">
                <p className="alert alert-danger mb-0">هل أنت متأكد من حذف نوع الفاتورة <strong>{currentType?.name}</strong>؟<br /><small>⚠️ لا يمكن حذف نوع مرتبط بفواتير.</small></p>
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

export default InvoiceTypes;