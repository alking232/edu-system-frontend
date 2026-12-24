import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  fetchExams,
  addExam,
  updateExam,
  deleteExam,
} from "../../../features/exams/examsSlice";
import { fetchSubjects } from "../../../features/subjects/subjectsSlice";
import { fetchSections } from "../../../features/sections/sectionsSlice";
import { Link } from "react-router-dom";
const EXAM_TYPES = [
  { value: "quiz", label: "اختبار قصير" },
  { value: "monthly", label: "شهري" },
  { value: "midterm", label: "منتصف الفصل" },
  { value: "final", label: "نهائي" },
];
const typeLabel = (v) =>
  EXAM_TYPES.find((t) => t.value === v)?.label || v || "غير محدد";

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

const emptyForm = {
  title: "",
  exam_type: "",
  exam_date: "",
  duration_minutes: "",
  max_mark: "",
  subject: "",
  section: "",
  description: "",
};

function Exams() {
  const dispatch = useDispatch();
  const { exams, loading, error, pagination } = useSelector((state) => state.exams);
  const { subjects } = useSelector((state) => state.subjects);
  const { sections } = useSelector((state) => state.sections);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterSubject, setFilterSubject] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentExam, setCurrentExam] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // ===== Server-side Pagination =====
  useEffect(() => {
    const filters = {};
    if (search) {
      filters["filters[title][$contains]"] = search;
    }
    if (filterSection) {
      filters["filters[section][documentId][$eq]"] = filterSection;
    }
    if (filterSubject) {
      filters["filters[subject][documentId][$eq]"] = filterSubject;
    }
    dispatch(fetchExams({ page: currentPage, pageSize, filters }));
  }, [dispatch, currentPage, pageSize, search, filterSection, filterSubject]);

  useEffect(() => {
    dispatch(fetchSubjects());
    dispatch(fetchSections());
  }, [dispatch]);

  const { page, pageCount, total } = pagination;

  const typeOptions = [
    ...EXAM_TYPES,
    ...[...new Set(exams.map((e) => e.exam_type).filter(Boolean))]
      .filter((v) => !EXAM_TYPES.some((t) => t.value === v))
      .map((v) => ({ value: v, label: v })),
  ];

  const upcomingCount = exams.filter(
    (e) => e.exam_date && e.exam_date >= new Date().toISOString().slice(0, 10)
  ).length;
  const subjectsCount = new Set(
    exams.map((e) => e.subject?.documentId).filter(Boolean)
  ).size;
  const sectionsCount = new Set(
    exams.map((e) => e.section?.documentId).filter(Boolean)
  ).size;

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

  const validate = () => {
    if (!form.title.trim() || !form.subject || !form.section) {
      toast.error("⚠️ العنوان والمادة والشعبة حقول مطلوبة");
      return false;
    }
    return true;
  };

  const buildPayload = () => ({
    title: form.title.trim(),
    subject: form.subject,
    section: form.section,
    ...(form.exam_type && { exam_type: form.exam_type }),
    ...(form.exam_date && { exam_date: form.exam_date }),
    ...(form.duration_minutes !== "" && {
      duration_minutes: Number(form.duration_minutes),
    }),
    ...(form.max_mark !== "" && { max_mark: Number(form.max_mark) }),
    ...(form.description && { description: form.description }),
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addExam(buildPayload()))
      .unwrap()
      .then(() => {
        toast.success("تمت إضافة الامتحان بنجاح ✅");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(fetchExams({ page: currentPage, pageSize }));
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  const handleUpdate = () => {
    if (!currentExam || !validate()) return;
    dispatch(
      updateExam({ documentId: currentExam.documentId, data: buildPayload() })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل الامتحان بنجاح");
        setShowEditModal(false);
        setCurrentExam(null);
        dispatch(fetchExams({ page: currentPage, pageSize }));
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteExam(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف الامتحان");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(fetchExams({ page: currentPage, pageSize }));
      })
      .catch((err) => toast.error("❌ فشل الحذف: " + err));
  };

  const openEdit = (exam) => {
    setCurrentExam(exam);
    setForm({
      title: exam.title || "",
      exam_type: exam.exam_type || "",
      exam_date: exam.exam_date || "",
      duration_minutes: exam.duration_minutes ?? "",
      max_mark: exam.max_mark ?? "",
      subject: exam.subject?.documentId || "",
      section: exam.section?.documentId || "",
      description: exam.description || "",
    });
    setShowEditModal(true);
  };

  const renderForm = () => (
    <>
      <div className="mb-2">
        <label className="form-label">عنوان الامتحان *</label>
        <input
          type="text"
          className="form-control"
          value={form.title}
          placeholder="مثال: امتحان منتصف الفصل — التربية الإسلامية"
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </div>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">نوع الامتحان</label>
          <select
            className="form-select"
            value={form.exam_type}
            onChange={(e) => setForm({ ...form, exam_type: e.target.value })}
          >
            <option value="">-- اختر النوع --</option>
            {typeOptions.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">تاريخ الامتحان</label>
          <input
            type="date"
            className="form-control"
            value={form.exam_date}
            onChange={(e) => setForm({ ...form, exam_date: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">المدة (دقيقة)</label>
          <input
            type="number"
            min="0"
            className="form-control"
            value={form.duration_minutes}
            onChange={(e) =>
              setForm({ ...form, duration_minutes: e.target.value })
            }
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">العلامة العظمى</label>
          <input
            type="number"
            min="0"
            className="form-control"
            value={form.max_mark}
            onChange={(e) => setForm({ ...form, max_mark: e.target.value })}
          />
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
      </div>
      <div className="mb-2">
        <label className="form-label">الوصف</label>
        <textarea
          className="form-control"
          rows="2"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>
    </>
  );

  if (loading && exams.length === 0)
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري التحميل...
      </div>
    );

  if (error && exams.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button
          className="btn btn-sm btn-danger"
          onClick={() => dispatch(fetchExams({ page: currentPage, pageSize }))}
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
            <i className="bi bi-journal-check me-2"></i>
            إدارة الامتحانات
          </h2>
        </div>
      </div>

      {/* ===== الإحصائيات ===== */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{total}</h3>
              <p>إجمالي الامتحانات</p>
            </div>
            <div className="icon"><i className="bi bi-journal-text"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{upcomingCount}</h3>
              <p>امتحانات قادمة</p>
            </div>
            <div className="icon"><i className="bi bi-calendar-event"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{subjectsCount}</h3>
              <p>مواد ممتحنة</p>
            </div>
            <div className="icon"><i className="bi bi-book"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{sectionsCount}</h3>
              <p>شعب مشمولة</p>
            </div>
            <div className="icon"><i className="bi bi-diagram-3"></i></div>
          </div>
        </div>
      </div>

      {/* ===== الجدول ===== */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة الامتحانات</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setForm(emptyForm);
                setShowAddModal(true);
              }}
            >
              <i className="bi bi-plus-lg me-1"></i>
              إضافة امتحان
            </button>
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
                </option>
              ))}
            </select>
            <input
              type="text"
              className="form-control form-control-sm w-auto"
              placeholder="ابحث بالعنوان..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-bordered table-striped table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>العنوان</th>
                  <th>النوع</th>
                  <th>المادة</th>
                  <th>الشعبة</th>
                  <th>التاريخ</th>
                  <th>المدة</th>
                  <th>العلامة العظمى</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {exams.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="text-center text-muted py-4">
                      {search || filterSection || filterSubject
                        ? "لا توجد نتائج مطابقة 🔍"
                        : "لا توجد امتحانات مسجلة"}
                    </td>
                  </tr>
                ) : (
                  exams.map((ex, i) => (
                    <tr key={ex.documentId}>
                      <td>{(page - 1) * pageSize + i + 1}</td>
                      <td><span className="badge bg-primary">{ex.title}</span></td>
                      <td><span className="badge bg-info">{typeLabel(ex.exam_type)}</span></td>
                      <td>{ex.subject?.name || "—"}</td>
                      <td>
                        {ex.section?.name || "—"}
                        {ex.section?.class_room?.name && (
                          <small className="text-muted d-block">
                            {ex.section.class_room.name}
                          </small>
                        )}
                      </td>
                      <td>{formatDate(ex.exam_date)}</td>
                      <td>{ex.duration_minutes ? `${ex.duration_minutes} دقيقة` : "—"}</td>
                      <td><span className="badge bg-dark">{ex.max_mark ?? "—"}</span></td>
                      <td>
                        <button
                          className="btn btn-sm btn-warning me-1"
                          title="تعديل"
                          onClick={() => openEdit(ex)}
                        >
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          title="حذف"
                          onClick={() => {
                            setSelectedId(ex.documentId);
                            setShowDeleteModal(true);
                          }}
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </td>
                      <td>
  <Link
    to={`/exams/${ex.documentId}`}
    className="btn btn-sm btn-info me-1"
    title="تفاصيل الامتحان وعلامات الطلاب"
  >
    <i className="bi bi-eye me-1"></i>
    التفاصيل
  </Link>
  <button
    className="btn btn-sm btn-warning me-1"
    title="تعديل"
    onClick={() => openEdit(ex)}
  >
    <i className="bi bi-pencil"></i>
  </button>
  <button
    className="btn btn-sm btn-danger"
    title="حذف"
    onClick={() => {
      setSelectedId(ex.documentId);
      setShowDeleteModal(true);
    }}
  >
    <i className="bi bi-trash"></i>
  </button>
</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* ===== Server-side Pagination ===== */}
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3 pt-3 border-top">
            <div className="d-flex align-items-center gap-2">
              <small className="text-muted">
                صفحة <strong>{page}</strong> من <strong>{pageCount}</strong> ·
                إجمالي <strong>{total}</strong> امتحان
              </small>
              <select
                className="form-select form-select-sm w-auto"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                {[10, 20, 50, 100].map((n) => (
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

          {/* ===== المودالات ===== */}
          {showAddModal && (
            <div
              className="modal fade show d-block"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={() => setShowAddModal(false)}
            >
              <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">إضافة امتحان جديد</h5>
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

          {showEditModal && (
            <div
              className="modal fade show d-block"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={() => setShowEditModal(false)}
            >
              <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">تعديل الامتحان</h5>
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

          {showDeleteModal && (
            <div
              className="modal fade show d-block"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={() => setShowDeleteModal(false)}
            >
              <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">تأكيد حذف الامتحان</h5>
                    <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                  </div>
                  <div className="modal-body">
                    <p className="alert alert-danger mb-0">
                      هل أنت متأكد من حذف هذا الامتحان؟ لا يمكن التراجع عن هذا الإجراء.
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

export default Exams;