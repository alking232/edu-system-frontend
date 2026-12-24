import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  fetchClassRoutines,
  addClassRoutine,
  updateClassRoutine,
  deleteClassRoutine,
} from "../../features/classRoutines/classRoutinesSlice";
import { fetchSections } from "../../features/sections/sectionsSlice";
import { fetchSubjects } from "../../features/subjects/subjectsSlice";
import { fetchTeachers } from "../../features/teachers/teachersSlice";

// ✅ قيم الأيام بالإنجليزية الصغيرة (مطابقة لبيانات Strapi الفعلية)
const DAY_OPTIONS = [
  { value: "sunday", label: "الأحد", color: "bg-primary" },
  { value: "monday", label: "الاثنين", color: "bg-success" },
  { value: "tuesday", label: "الثلاثاء", color: "bg-info" },
  { value: "wednesday", label: "الأربعاء", color: "bg-warning text-dark" },
  { value: "thursday", label: "الخميس", color: "bg-danger" },
  { value: "friday", label: "الجمعة", color: "bg-secondary" },
  { value: "saturday", label: "السبت", color: "bg-dark" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const dayByValue = (v) =>
  DAY_OPTIONS.find((d) => d.value === v) || {
    label: v || "غير محدد",
    color: "bg-secondary",
  };

const emptyForm = {
  day: "",
  period_number: "",
  section: "",
  subject: "",
  teacher: "",
};

function ClassRoutines() {
  const dispatch = useDispatch();
  const { classRoutines, loading, error, pagination } = useSelector(
    (state) => state.classRoutines
  );
  const { sections } = useSelector((state) => state.sections);
  const { subjects } = useSelector((state) => state.subjects);
  const { teachers } = useSelector((state) => state.teachers);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filterSection, setFilterSection] = useState("");
  const [filterDay, setFilterDay] = useState("");
  const [filterSubject, setFilterSubject] = useState("");
  const [filterTeacher, setFilterTeacher] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentRoutine, setCurrentRoutine] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // ===== Server-side Pagination =====
  useEffect(() => {
    const filters = {};
    if (filterSection) {
      filters["filters[section][documentId][$eq]"] = filterSection;
    }
    if (filterDay) {
      filters["filters[day][$eq]"] = filterDay;
    }
    if (filterSubject) {
      filters["filters[subject][documentId][$eq]"] = filterSubject;
    }
    if (filterTeacher) {
      filters["filters[teacher][documentId][$eq]"] = filterTeacher;
    }
    dispatch(fetchClassRoutines({ page: currentPage, pageSize, filters }));
  }, [
    dispatch,
    currentPage,
    pageSize,
    filterSection,
    filterDay,
    filterSubject,
    filterTeacher,
  ]);

  useEffect(() => {
    dispatch(fetchSections());
    dispatch(fetchSubjects());
    dispatch(fetchTeachers());
  }, [dispatch]);

  const { page, pageCount, total } = pagination;

  // ===== Day options: القيم الثابتة + أي قيم فعلية من البيانات =====
  const dayOptions = useMemo(() => {
    const extras = [...new Set(classRoutines.map((r) => r.day).filter(Boolean))]
      .filter((v) => !DAY_OPTIONS.some((d) => d.value === v))
      .map((v) => ({ value: v, label: v, color: "bg-secondary" }));
    return [...DAY_OPTIONS, ...extras];
  }, [classRoutines]);

  // ===== الإحصائيات =====
  const uniqueSections = new Set(
    classRoutines.map((r) => r.section?.documentId).filter(Boolean)
  ).size;
  const uniqueSubjects = new Set(
    classRoutines.map((r) => r.subject?.documentId).filter(Boolean)
  ).size;
  const uniqueTeachers = new Set(
    classRoutines.map((r) => r.teacher?.documentId).filter(Boolean)
  ).size;
  const uniqueDays = new Set(
    classRoutines.map((r) => r.day).filter(Boolean)
  ).size;

  const validate = () => {
    if (!form.day || !form.period_number || !form.section || !form.subject || !form.teacher) {
      toast.error("⚠️ جميع الحقول مطلوبة");
      return false;
    }
    const period = Number(form.period_number);
    if (Number.isNaN(period) || period < 1) {
      toast.error("⚠️ رقم الحصة يجب أن يكون رقماً موجباً");
      return false;
    }
    return true;
  };

  const buildPayload = () => ({
    day: form.day,
    period_number: Number(form.period_number),
    section: form.section,
    subject: form.subject,
    teacher: form.teacher,
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addClassRoutine(buildPayload()))
      .unwrap()
      .then(() => {
        toast.success("تمت إضافة الحصة بنجاح ✅");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(fetchClassRoutines({ page: currentPage, pageSize }));
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  const handleUpdate = () => {
    if (!currentRoutine || !validate()) return;
    dispatch(
      updateClassRoutine({
        documentId: currentRoutine.documentId,
        data: buildPayload(),
      })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل الحصة");
        setShowEditModal(false);
        setCurrentRoutine(null);
        dispatch(fetchClassRoutines({ page: currentPage, pageSize }));
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteClassRoutine(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف الحصة");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(fetchClassRoutines({ page: currentPage, pageSize }));
      })
      .catch((err) => toast.error("❌ فشل الحذف: " + err));
  };

  const openEdit = (r) => {
    setCurrentRoutine(r);
    setForm({
      day: r.day || "",
      period_number: r.period_number ?? "",
      section: r.section?.documentId || "",
      subject: r.subject?.documentId || "",
      teacher: r.teacher?.documentId || "",
    });
    setShowEditModal(true);
  };

  const renderForm = () => (
    <>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">اليوم *</label>
          <select
            className="form-select"
            value={form.day}
            onChange={(e) => setForm({ ...form, day: e.target.value })}
          >
            <option value="">-- اختر اليوم --</option>
            {dayOptions.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">رقم الحصة *</label>
          <input
            type="number"
            min="1"
            className="form-control"
            value={form.period_number}
            placeholder="مثال: 1"
            onChange={(e) => setForm({ ...form, period_number: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">الشعبة *</label>
          <select
            className="form-select"
            value={form.section}
            onChange={(e) => setForm({ ...form, section: e.target.value })}
          >
            <option value="">-- اختر الشعبة --</option>
            {(sections || []).map((s) => (
              <option key={s.documentId} value={s.documentId}>
                {s.name}
                {s.class_room?.name ? ` — ${s.class_room.name}` : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">المادة *</label>
          <select
            className="form-select"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          >
            <option value="">-- اختر المادة --</option>
            {(subjects || []).map((s) => (
              <option key={s.documentId} value={s.documentId}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-12 mb-2">
          <label className="form-label">المعلم *</label>
          <select
            className="form-select"
            value={form.teacher}
            onChange={(e) => setForm({ ...form, teacher: e.target.value })}
          >
            <option value="">-- اختر المعلم --</option>
            {(teachers || []).map((t) => (
              <option key={t.documentId} value={t.documentId}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  );

  // أرقام الصفحات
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

  if (loading && classRoutines.length === 0)
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري التحميل...
      </div>
    );

  if (error && classRoutines.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button
          className="btn btn-sm btn-danger"
          onClick={() =>
            dispatch(fetchClassRoutines({ page: currentPage, pageSize }))
          }
        >
          <i className="bi bi-arrow-clockwise me-1"></i>
          إعادة المحاولة
        </button>
      </div>
    );

  return (
    <div>
      <div className="row mb-3">
        <div className="col-12">
          <h2>
            <i className="bi bi-calendar-week me-2"></i>
            الجدول الدراسي
          </h2>
        </div>
      </div>

      {/* ===== الإحصائيات ===== */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{total}</h3>
              <p>إجمالي الحصص</p>
            </div>
            <div className="icon"><i className="bi bi-clock-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{uniqueSections}</h3>
              <p>شعب مشمولة</p>
            </div>
            <div className="icon"><i className="bi bi-diagram-3-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{uniqueSubjects}</h3>
              <p>مواد مُدرَّسة</p>
            </div>
            <div className="icon"><i className="bi bi-book-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{uniqueTeachers}</h3>
              <p>معلمون</p>
            </div>
            <div className="icon"><i className="bi bi-person-badge-fill"></i></div>
          </div>
        </div>
      </div>

      {/* ===== الجدول ===== */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة الحصص الدراسية</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setForm(emptyForm);
                setShowAddModal(true);
              }}
            >
              <i className="bi bi-plus-lg me-1"></i>
              إضافة حصة
            </button>
           <select
  className="form-select form-select-sm w-auto"
  value={filterSection}
  onChange={(e) => {
    setFilterSection(e.target.value);
    setCurrentPage(1);
  }}
>
  <option value="">كل الشعب</option>
  {(sections || []).map((s) => (
    <option key={s.documentId} value={s.documentId}>
      {s.name}
      {s.class_room?.name ? ` / ${s.class_room.name}` : ""}
    </option>
  ))}
</select>
            <select
              className="form-select form-select-sm w-auto"
              value={filterDay}
              onChange={(e) => {
                setFilterDay(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">كل الأيام</option>
              {dayOptions.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
            <select
              className="form-select form-select-sm w-auto"
              value={filterSubject}
              onChange={(e) => {
                setFilterSubject(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">كل المواد</option>
              {(subjects || []).map((s) => (
                <option key={s.documentId} value={s.documentId}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              className="form-select form-select-sm w-auto"
              value={filterTeacher}
              onChange={(e) => {
                setFilterTeacher(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">كل المعلمين</option>
              {(teachers || []).map((t) => (
                <option key={t.documentId} value={t.documentId}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-bordered table-striped table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>اليوم</th>
                  <th>الحصة</th>
                  <th>الشعبة</th>
                  <th>المادة</th>
                  <th>المعلم</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {classRoutines.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      {filterSection || filterDay || filterSubject || filterTeacher
                        ? "لا توجد نتائج مطابقة 🔍"
                        : "لا توجد حصص مسجلة"}
                    </td>
                  </tr>
                ) : (
                  classRoutines.map((r, i) => {
                    const day = dayByValue(r.day);
                    return (
                      <tr key={r.documentId}>
                        <td>{(page - 1) * pageSize + i + 1}</td>
                        <td>
                          <span className={`badge ${day.color}`}>
                            <i className="bi bi-calendar-day me-1"></i>
                            {day.label}
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-dark fs-6">
                            {r.period_number}
                          </span>
                        </td>
                        <td>
                          {r.section?.name || "—"}
                          {r.section?.class_room?.name && (
                            <small className="text-muted d-block">
                              {r.section.class_room.name}
                            </small>
                          )}
                        </td>
                        <td>
                          <span className="badge bg-primary">
                            {r.subject?.name || "—"}
                          </span>
                        </td>
                        <td>
                          {r.teacher?.name ? (
                            <span className="badge bg-success">
                              {r.teacher.name}
                            </span>
                          ) : (
                            <span className="badge bg-warning text-dark">
                              بدون معلم
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-warning me-1"
                            title="تعديل"
                            onClick={() => openEdit(r)}
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            title="حذف"
                            onClick={() => {
                              setSelectedId(r.documentId);
                              setShowDeleteModal(true);
                            }}
                          >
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

          {/* ===== Server-side Pagination ===== */}
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3 pt-3 border-top">
            <div className="d-flex align-items-center gap-2">
              <small className="text-muted">
                صفحة <strong>{page}</strong> من <strong>{pageCount}</strong> ·
                إجمالي <strong>{total}</strong> حصة
              </small>
              <select
                className="form-select form-select-sm w-auto"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} لكل صفحة
                  </option>
                ))}
              </select>
            </div>

            <nav aria-label="Pagination">
              <ul className="pagination pagination-sm mb-0">
                <li className={`page-item ${page === 1 ? "disabled" : ""}`}>
                  <button
                    className="page-link"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </li>
                {pageNumbers.map((p, idx) =>
                  p === "..." ? (
                    <li key={`dots-${idx}`} className="page-item disabled">
                      <span className="page-link">…</span>
                    </li>
                  ) : (
                    <li
                      key={p}
                      className={`page-item ${p === page ? "active" : ""}`}
                    >
                      <button
                        className="page-link"
                        onClick={() => setCurrentPage(p)}
                      >
                        {p}
                      </button>
                    </li>
                  )
                )}
                <li className={`page-item ${page === pageCount ? "disabled" : ""}`}>
                  <button
                    className="page-link"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(pageCount, p + 1))
                    }
                    disabled={page === pageCount}
                  >
                    <i className="bi bi-chevron-left"></i>
                  </button>
                </li>
              </ul>
            </nav>
          </div>

          {/* ===== مودال الإضافة ===== */}
          {showAddModal && (
            <div
              className="modal fade show d-block"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={() => setShowAddModal(false)}
            >
              <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">إضافة حصة جديدة</h5>
                    <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
                  </div>
                  <div className="modal-body">{renderForm()}</div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                      إلغاء
                    </button>
                    <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={loading}>
                      {loading ? "جاري الحفظ..." : "حفظ"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== مودال التعديل ===== */}
          {showEditModal && (
            <div
              className="modal fade show d-block"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={() => setShowEditModal(false)}
            >
              <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">تعديل الحصة</h5>
                    <button type="button" className="btn-close" onClick={() => setShowEditModal(false)}></button>
                  </div>
                  <div className="modal-body">{renderForm()}</div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                      إلغاء
                    </button>
                    <button type="button" className="btn btn-primary" onClick={handleUpdate} disabled={loading}>
                      {loading ? "جاري الحفظ..." : "حفظ التعديل"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== مودال الحذف ===== */}
          {showDeleteModal && (
            <div
              className="modal fade show d-block"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={() => setShowDeleteModal(false)}
            >
              <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">تأكيد حذف الحصة</h5>
                    <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                  </div>
                  <div className="modal-body">
                    <p className="alert alert-danger mb-0">
                      هل أنت متأكد من حذف هذه الحصة؟ لا يمكن التراجع عن هذا الإجراء.
                    </p>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>
                      إلغاء
                    </button>
                    <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={loading}>
                      {loading ? "جاري الحذف..." : "نعم، احذف"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ClassRoutines;