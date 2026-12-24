import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  fetchAcademicYears,
  addAcademicYear,
  updateAcademicYear,
  deleteAcademicYear,
} from "../../../features/academicYears/academicYearsSlice";
import { usePreloadFinancialData } from "../../../hooks/usePreloadFinancialData";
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

function AcademicYears() {
  const dispatch = useDispatch();
  const { academicYears, loading, error } = useSelector(
    (state) => state.academicYears
  );

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentYear, setCurrentYear] = useState(null);
   usePreloadFinancialData();
  const emptyForm = {
    name: "",
    start_date: "",
    end_date: "",
    is_current: false,
    is_active: true,
  };
  const [form, setForm] = useState(emptyForm);

  // ✅ جلب academicYears فقط إذا كانت فارغة (يمنع الطلبات المكررة)
  useEffect(() => {
    if (!academicYears || academicYears.length === 0) {
      dispatch(fetchAcademicYears());
    }
  }, [dispatch, academicYears]);

  const filteredYears = useMemo(() => {
    let result = academicYears || [];
    if (filterStatus === "current") result = result.filter((y) => y.is_current);
    else if (filterStatus === "active") result = result.filter((y) => y.is_active && !y.is_current);
    else if (filterStatus === "inactive") result = result.filter((y) => !y.is_active);
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((y) => (y.name || "").toLowerCase().includes(q));
    }
    return result;
  }, [academicYears, filterStatus, search]);

  const totalYears = (academicYears || []).length;
  const currentYears = (academicYears || []).filter((y) => y.is_current).length;
  const activeYears = (academicYears || []).filter((y) => y.is_active && !y.is_current).length;
  const inactiveYears = (academicYears || []).filter((y) => !y.is_active).length;

  const validate = () => {
    if (!form.name.trim()) { toast.error("⚠️ اسم السنة مطلوب"); return false; }
    if (!/^\d{4}-\d{4}$/.test(form.name.trim())) { toast.error("⚠️ الصيغة: 2024-2025"); return false; }
    if (!form.start_date) { toast.error("⚠️ تاريخ البداية مطلوب"); return false; }
    if (!form.end_date) { toast.error("⚠️ تاريخ النهاية مطلوب"); return false; }
    if (new Date(form.start_date) >= new Date(form.end_date)) { toast.error("⚠️ البداية يجب أن تكون قبل النهاية"); return false; }
    return true;
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    start_date: form.start_date,
    end_date: form.end_date,
    is_current: form.is_current,
    is_active: form.is_active,
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addAcademicYear(buildPayload()))
      .unwrap()
      .then(() => { toast.success("✅ تمت الإضافة"); setShowAddModal(false); setForm(emptyForm); dispatch(fetchAcademicYears()); })
      .catch((err) => toast.error("❌ " + err));
  };

  const handleUpdate = () => {
    if (!currentYear || !validate()) return;
    dispatch(updateAcademicYear({ documentId: currentYear.documentId, data: buildPayload() }))
      .unwrap()
      .then(() => { toast.success("✅ تم التعديل"); setShowEditModal(false); setCurrentYear(null); dispatch(fetchAcademicYears()); })
      .catch((err) => toast.error("❌ " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteAcademicYear(selectedId))
      .unwrap()
      .then(() => { toast.success("تم الحذف"); setShowDeleteModal(false); setSelectedId(null); dispatch(fetchAcademicYears()); })
      .catch((err) => toast.error("❌ " + err));
  };

  const openEdit = (year) => {
    setCurrentYear(year);
    setForm({
      name: year.name || "",
      start_date: year.start_date || "",
      end_date: year.end_date || "",
      is_current: year.is_current ?? false,
      is_active: year.is_active ?? true,
    });
    setShowEditModal(true);
  };

  if (loading && (!academicYears || academicYears.length === 0))
    return <div className="alert alert-info d-flex align-items-center gap-2"><span className="spinner-border spinner-border-sm"></span>جاري التحميل...</div>;

  if (error && (!academicYears || academicYears.length === 0))
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button className="btn btn-sm btn-danger" onClick={() => dispatch(fetchAcademicYears())}>
          <i className="bi bi-arrow-clockwise me-1"></i>إعادة المحاولة
        </button>
      </div>
    );

  return (
    <div>
      {/* Breadcrumbs — المستوى الأول في الهرمية */}
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item active">
            <i className="bi bi-calendar3 me-1"></i>
            السنوات الدراسية
          </li>
        </ol>
      </nav>

      <div className="row mb-3">
        <div className="col-12">
          <h2><i className="bi bi-calendar3 me-2"></i>إدارة السنوات الدراسية</h2>
        </div>
      </div>

      {/* الإحصائيات */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner"><h3>{totalYears}</h3><p>إجمالي السنوات</p></div>
            <div className="icon"><i className="bi bi-calendar3"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner"><h3>{currentYears}</h3><p>السنة الحالية</p></div>
            <div className="icon"><i className="bi bi-star-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner"><h3>{activeYears}</h3><p>نشطة (سابقة)</p></div>
            <div className="icon"><i className="bi bi-check-circle-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-secondary">
            <div className="inner"><h3>{inactiveYears}</h3><p>معطلة</p></div>
            <div className="icon"><i className="bi bi-slash-circle"></i></div>
          </div>
        </div>
      </div>

      {/* الجدول */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة السنوات الدراسية</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button className="btn btn-primary btn-sm" onClick={() => { setForm(emptyForm); setShowAddModal(true); }}>
              <i className="bi bi-plus-lg me-1"></i>سنة جديدة
            </button>
            <select className="form-select form-select-sm w-auto" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">كل الحالات</option>
              <option value="current">الحالية فقط</option>
              <option value="active">نشطة (سابقة)</option>
              <option value="inactive">معطلة</option>
            </select>
            <input type="text" className="form-control form-control-sm w-auto" placeholder="ابحث باسم السنة..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-bordered table-striped table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>اسم السنة</th>
                  <th>تاريخ البداية</th>
                  <th>تاريخ النهاية</th>
                  <th>الحالة</th>
                  <th>عدد أنواع الفواتير</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredYears.length === 0 ? (
                  <tr><td colSpan="7" className="text-center text-muted py-4">{search || filterStatus ? "لا توجد نتائج 🔍" : "لا توجد سنوات دراسية"}</td></tr>
                ) : (
                  filteredYears.map((year, i) => (
                    <tr key={year.documentId}>
                      <td>{i + 1}</td>
                      <td>
                        <strong className="fs-5">{year.name}</strong>
                        {year.is_current && <span className="badge bg-success ms-2"><i className="bi bi-star-fill me-1"></i>الحالية</span>}
                      </td>
                      <td><small>{formatDate(year.start_date)}</small></td>
                      <td><small>{formatDate(year.end_date)}</small></td>
                      <td>{year.is_active ? <span className="badge bg-success">نشطة</span> : <span className="badge bg-secondary">معطلة</span>}</td>
                      <td><span className="badge bg-info">{(year.invoice_types || []).length} نوع</span></td>
                      <td>
                        <Link to={`/academic-years/${year.documentId}/invoice-types`} className="btn btn-sm btn-info me-1" title="أنواع الفواتير">
                          <i className="bi bi-tags"></i>
                        </Link>
                        <button className="btn btn-sm btn-warning me-1" title="تعديل" onClick={() => openEdit(year)}>
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button className="btn btn-sm btn-danger" title="حذف" onClick={() => { setSelectedId(year.documentId); setShowDeleteModal(true); }}>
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
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">إضافة سنة دراسية جديدة</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم السنة الدراسية *</label>
                  <input type="text" className="form-control" placeholder="2024-2025" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <small className="text-muted">الصيغة: 2024-2025</small>
                </div>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <label className="form-label">تاريخ البداية *</label>
                    <input type="date" className="form-control" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                  </div>
                  <div className="col-md-6 mb-2">
                    <label className="form-label">تاريخ النهاية *</label>
                    <input type="date" className="form-control" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                  </div>
                </div>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="is_current" checked={form.is_current} onChange={(e) => setForm({ ...form, is_current: e.target.checked })} />
                      <label className="form-check-label" htmlFor="is_current"><strong>السنة الحالية</strong></label>
                    </div>
                  </div>
                  <div className="col-md-6 mb-2">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="is_active" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                      <label className="form-check-label" htmlFor="is_active"><strong>نشطة</strong></label>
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
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">تعديل السنة الدراسية</h5>
                <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم السنة الدراسية *</label>
                  <input type="text" className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <label className="form-label">تاريخ البداية *</label>
                    <input type="date" className="form-control" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                  </div>
                  <div className="col-md-6 mb-2">
                    <label className="form-label">تاريخ النهاية *</label>
                    <input type="date" className="form-control" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                  </div>
                </div>
                <div className="row">
                  <div className="col-md-6 mb-2">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="is_current_edit" checked={form.is_current} onChange={(e) => setForm({ ...form, is_current: e.target.checked })} />
                      <label className="form-check-label" htmlFor="is_current_edit"><strong>السنة الحالية</strong></label>
                    </div>
                  </div>
                  <div className="col-md-6 mb-2">
                    <div className="form-check form-switch">
                      <input className="form-check-input" type="checkbox" id="is_active_edit" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                      <label className="form-check-label" htmlFor="is_active_edit"><strong>نشطة</strong></label>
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
                <p className="alert alert-danger mb-0">هل أنت متأكد من حذف هذه السنة الدراسية؟<br /><small>⚠️ لا يمكن حذف سنة مرتبطة بأنواع فواتير.</small></p>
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

export default AcademicYears;