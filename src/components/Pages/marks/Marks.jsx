import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  fetchMarks,
  fetchMarkStats,
  addMark,
  updateMark,
  deleteMark,
} from "../../../features/marks/marksSlice";
import { fetchExams } from "../../../features/exams/examsSlice";
import { fetchStudentsBySection } from "../../../features/students/studentsSlice";

const emptyForm = { exam: "", student: "", mark_obtained: "", comment: "" };
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const studentName = (s) =>
  [s?.first_name, s?.middle_name, s?.last_name].filter(Boolean).join(" ");

function Marks() {
  const dispatch = useDispatch();
  const { marks, loading, error, pagination } = useSelector(
    (state) => state.marks
  );
  const {
    exams,
    loading: examsLoading,
    error: examsError,
  } = useSelector((state) => state.exams);
  const { sectionStudents, loading: studentsLoading } = useSelector(
    (state) => state.students
  );

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [filterExam, setFilterExam] = useState("");
  const [filterResult, setFilterResult] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentMark, setCurrentMark] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // ===== Server-side Pagination =====
  useEffect(() => {
    const filters = {};
    if (filterExam) {
      filters["filters[exam][documentId][$eq]"] = filterExam;
    }
    if (search) {
      filters["filters[student][first_name][$contains]"] = search;
    }
    dispatch(fetchMarks({ page: currentPage, pageSize, filters }));
  }, [dispatch, currentPage, pageSize, search, filterExam]);

  useEffect(() => {
    dispatch(fetchExams());
  }, [dispatch]);

  // ✅ إحصاءات كاملة (أو على نطاق الامتحان المحدد)
  useEffect(() => {
    dispatch(fetchMarkStats({ examId: filterExam }));
  }, [dispatch, filterExam]);

  useEffect(() => {
    if (examsError) toast.error("❌ فشل جلب الامتحانات: " + examsError);
  }, [examsError]);

  const { page, pageCount, total } = pagination;

  // قائمة الامتحانات من examsSlice + fallback من العلامات
  const examOptions = useMemo(() => {
    if (Array.isArray(exams) && exams.length > 0) return exams;
    const map = new Map();
    (Array.isArray(marks) ? marks : []).forEach((m) => {
      if (m.exam?.documentId && !map.has(m.exam.documentId)) {
        map.set(m.exam.documentId, m.exam);
      }
    });
    return [...map.values()];
  }, [exams, marks]);

  const examById = (id) => examOptions.find((e) => e.documentId === id);

  // ✅ عنوان الامتحان في القوائم: العنوان + المادة + الشعبة (والصف إن وُجد)
  // كان الفلتر يعرض `title` فقط، فلا يُعرف أي شعبة أو مادة يخصّ الامتحان.
  const examLabel = (e) => {
    const subject = e.subject?.name;
    const room = e.section?.class_room?.name;
    const section = e.section?.name;
    const place = [room, section].filter(Boolean).join(" — ");
    return [
      e.title,
      subject ? `مادة: ${subject}` : null,
      place ? `شعبة: ${place}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
  };
  const formExam = examById(form.exam);
  const formSectionId = formExam?.section?.documentId || "";

  useEffect(() => {
    if (formSectionId) dispatch(fetchStudentsBySection(formSectionId));
  }, [dispatch, formSectionId]);

  const eligibleStudents = sectionStudents || [];

  // حساب النسبة والنتيجة محلياً للصفحة الحالية
  const enriched = useMemo(
    () =>
      (Array.isArray(marks) ? marks : []).map((m) => {
        const max = m.exam?.max_mark;
        const obtained = m.mark_obtained;
        const pct =
          typeof obtained === "number" && typeof max === "number" && max > 0
            ? Math.round((obtained / max) * 100)
            : null;
        return { ...m, pct, passed: pct !== null ? pct >= 50 : null };
      }),
    [marks]
  );

  // فلترة محلية للنتيجة (pass/fail) لأن النسبة تُحسب محلياً
  const filtered = enriched.filter((m) => {
    if (!filterResult) return true;
    return filterResult === "pass" ? m.passed === true : m.passed === false;
  });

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

  // ===== الإحصائيات: من كامل الجدول لا من الصفحة الحالية =====
  // النسبة/النجاح تحتاج العلامة العظمى من علاقة الامتحان، فتُحسب على نطاق
  // الامتحان المحدد بدقة. بلا امتحان محدد تُظهر البطاقات «—» بدل رقم خاطئ.
  const { stats: markStats } = useSelector((s) => s.marks);
  const avgPct = markStats?.avgPct ?? null;
  const passCount = markStats?.passCount ?? null;
  const failCount = markStats?.failCount ?? null;

  const validate = () => {
    if (!form.exam || !form.student || form.mark_obtained === "") {
      toast.error("⚠️ الامتحان والطالب والعلامة حقول مطلوبة");
      return false;
    }
    const value = Number(form.mark_obtained);
    if (Number.isNaN(value) || value < 0) {
      toast.error("⚠️ العلامة يجب أن تكون رقماً موجباً");
      return false;
    }
    const max = formExam?.max_mark;
    if (typeof max === "number" && value > max) {
      toast.error(`⚠️ العلامة تتجاوز العلامة العظمى للامتحان (${max})`);
      return false;
    }
    return true;
  };

  const buildPayload = () => ({
    student: form.student,
    exam: form.exam,
    mark_obtained: Number(form.mark_obtained),
    ...(form.comment && { comment: form.comment }),
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addMark(buildPayload()))
      .unwrap()
      .then(() => {
        toast.success("تم رصد العلامة بنجاح ✅");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(fetchMarks({ page: currentPage, pageSize }));
        dispatch(fetchMarkStats({ examId: filterExam }));
      })
      .catch((err) => toast.error("❌ فشل الرصد: " + err));
  };

  const handleUpdate = () => {
    if (!currentMark || !validate()) return;
    dispatch(
      updateMark({ documentId: currentMark.documentId, data: buildPayload() })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل العلامة");
        setShowEditModal(false);
        setCurrentMark(null);
        dispatch(fetchMarks({ page: currentPage, pageSize }));
        dispatch(fetchMarkStats({ examId: filterExam }));
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteMark(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف العلامة");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(fetchMarks({ page: currentPage, pageSize }));
        dispatch(fetchMarkStats({ examId: filterExam }));
      })
      .catch((err) => toast.error("❌ فشل الحذف: " + err));
  };

  const openEdit = (m) => {
    setCurrentMark(m);
    setForm({
      exam: m.exam?.documentId || "",
      student: m.student?.documentId || "",
      mark_obtained: m.mark_obtained ?? "",
      comment: m.comment || "",
    });
    setShowEditModal(true);
  };

  const openAddModal = () => {
    setForm(emptyForm);
    setShowAddModal(true);
    if (examOptions.length === 0 && !examsLoading) {
      dispatch(fetchExams());
    }
  };

  const renderForm = () => (
    <>
      <div className="mb-2">
        <label className="form-label">الامتحان *</label>
        <select
          className="form-select"
          value={form.exam}
          onChange={(e) =>
            setForm({ ...form, exam: e.target.value, student: "" })
          }
        >
          <option value="">
            {examsLoading
              ? "-- جاري تحميل الامتحانات... --"
              : examOptions.length === 0
              ? "-- لا توجد امتحانات --"
              : "-- اختر الامتحان --"}
          </option>
          {examOptions.map((e) => (
            <option key={e.documentId} value={e.documentId}>
              {examLabel(e)}
            </option>
          ))}
        </select>
        {examOptions.length === 0 && !examsLoading && (
          <button
            type="button"
            className="btn btn-sm btn-outline-danger mt-2"
            onClick={() => dispatch(fetchExams())}
          >
            <i className="bi bi-arrow-clockwise me-1"></i>
            إعادة جلب الامتحانات
          </button>
        )}
      </div>

      {formExam && (
        <div className="alert alert-info py-2 small">
          <i className="bi bi-info-circle me-1"></i>
          الشعبة: <strong>{formExam.section?.name || "—"}</strong> · العلامة
          العظمى: <strong>{formExam.max_mark ?? "—"}</strong>
          {studentsLoading ? (
            <span className="ms-2">
              <span className="spinner-border spinner-border-sm me-1"></span>
              جاري تحميل طلاب الشعبة...
            </span>
          ) : (
            <span className="ms-2">
              · عدد طلاب الشعبة: <strong>{eligibleStudents.length}</strong>
            </span>
          )}
        </div>
      )}

      <div className="mb-2">
        <label className="form-label">الطالب *</label>
        <select
          className="form-select"
          value={form.student}
          onChange={(e) => setForm({ ...form, student: e.target.value })}
          disabled={!form.exam || !formSectionId || studentsLoading}
        >
          <option value="">
            {!form.exam
              ? "-- اختر الامتحان أولاً --"
              : !formSectionId
              ? "-- لا توجد شعبة لهذا الامتحان --"
              : studentsLoading
              ? "-- جاري التحميل --"
              : "-- اختر الطالب --"}
          </option>
          {eligibleStudents.map((s) => (
            <option key={s.documentId} value={s.documentId}>
              {studentName(s)}
              {s.reg_number ? ` (${s.reg_number})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">العلامة Obtained *</label>
          <input
            type="number"
            min="0"
            max={formExam?.max_mark ?? undefined}
            className="form-control"
            value={form.mark_obtained}
            onChange={(e) => setForm({ ...form, mark_obtained: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">النسبة المحسوبة</label>
          <input
            type="text"
            className="form-control"
            disabled
            value={
              form.mark_obtained !== "" && formExam?.max_mark
                ? `${Math.round(
                    (Number(form.mark_obtained) / formExam.max_mark) * 100
                  )}%`
                : "—"
            }
          />
        </div>
      </div>

      <div className="mb-2">
        <label className="form-label">ملاحظة المعلم</label>
        <textarea
          className="form-control"
          rows="2"
          value={form.comment}
          onChange={(e) => setForm({ ...form, comment: e.target.value })}
        />
      </div>
    </>
  );

  if (loading && marks.length === 0)
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري التحميل...
      </div>
    );

  if (error && marks.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button
          className="btn btn-sm btn-danger"
          onClick={() => dispatch(fetchMarks({ page: currentPage, pageSize }))}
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
            <i className="bi bi-pencil-square me-2"></i>
            رصد العلامات والنتائج
          </h2>
        </div>
      </div>

      {/* ===== الإحصائيات ===== */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{markStats?.total ?? 0}</h3>
              <p>إجمالي العلامات</p>
            </div>
            <div className="icon"><i className="bi bi-journal-text"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{avgPct !== null ? `${avgPct}%` : "—"}</h3>
              <p>{filterExam ? "معدل هذا الامتحان" : "المعدل (حدد امتحاناً)"}</p>
            </div>
            <div className="icon"><i className="bi bi-graph-up"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{passCount !== null ? passCount : "—"}</h3>
              <p>{filterExam ? "ناجحون في هذا الامتحان" : "ناجحون (حدد امتحاناً)"}</p>
            </div>
            <div className="icon"><i className="bi bi-check-circle"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-danger">
            <div className="inner">
              <h3>{failCount !== null ? failCount : "—"}</h3>
              <p>{filterExam ? "راسبون في هذا الامتحان" : "راسبون (حدد امتحاناً)"}</p>
            </div>
            <div className="icon"><i className="bi bi-x-circle"></i></div>
          </div>
        </div>
      </div>

      {/* البطاقات تتبع «كل الامتحانات» أو الامتحان المحدد في الفلتر — لا الصفحة */}
      <p className="text-muted small mb-3">
        <i className="bi bi-info-circle me-1"></i>
        «إجمالي العلامات» يشمل كل السجلات. أما المعدل والناجحون والراسبون فتُحسب
        لكل امتحان على حدة لأنها تحتاج العلامة العظمى للامتحان؛ اختر امتحاناً من
        الفلتر لتظهر الأرقام.
      </p>

      {/* ===== الجدول ===== */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">سجل العلامات</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button className="btn btn-primary btn-sm" onClick={openAddModal}>
              <i className="bi bi-plus-lg me-1"></i>
              رصد علامة
            </button>
            <select
              className="form-select form-select-sm w-auto"
              value={filterExam}
              onChange={(e) => {
                setFilterExam(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">
                {examsLoading ? "كل الامتحانات (جاري التحميل...)" : "كل الامتحانات"}
              </option>
              {examOptions.map((e) => (
                <option key={e.documentId} value={e.documentId}>
                  {examLabel(e)}
                </option>
              ))}
            </select>
            <select
              className="form-select form-select-sm w-auto"
              value={filterResult}
              onChange={(e) => setFilterResult(e.target.value)}
            >
              <option value="">كل النتائج</option>
              <option value="pass">ناجحون</option>
              <option value="fail">راسبون</option>
            </select>
            <input
              type="text"
              className="form-control form-control-sm w-auto"
              placeholder="ابحث بالاسم..."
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
                  <th>الطالب</th>
                  <th>الامتحان</th>
                  <th>العلامة</th>
                  <th style={{ minWidth: 130 }}>النسبة</th>
                  <th>النتيجة</th>
                  <th>ملاحظة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center text-muted py-4">
                      {search || filterExam || filterResult
                        ? "لا توجد نتائج مطابقة 🔍"
                        : "لا توجد علامات مرصودة بعد"}
                    </td>
                  </tr>
                ) : (
                  filtered.map((m, i) => (
                    <tr key={m.documentId}>
                      <td>{(page - 1) * pageSize + i + 1}</td>
                      <td>
                        <strong>{studentName(m.student) || "—"}</strong>
                        {m.student?.reg_number && (
                          <small className="text-muted d-block">
                            {m.student.reg_number}
                          </small>
                        )}
                      </td>
                      <td>
                        <span className="badge bg-primary">{m.exam?.title || "—"}</span>
                        <small className="text-muted d-block">
                          {m.exam?.subject?.name || ""}
                          {m.exam?.section?.name ? ` · ${m.exam.section.name}` : ""}
                        </small>
                      </td>
                      <td>
                        <strong>{m.mark_obtained ?? "—"}</strong>
                        <span className="text-muted"> / {m.exam?.max_mark ?? "—"}</span>
                      </td>
                      <td>
                        {m.pct !== null ? (
                          <>
                            <div className="progress" style={{ height: 8 }}>
                              <div
                                className={`progress-bar ${m.passed ? "bg-success" : "bg-danger"}`}
                                style={{ width: `${Math.min(m.pct, 100)}%` }}
                              ></div>
                            </div>
                            <small className="fw-bold">{m.pct}%</small>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {m.passed === true ? (
                          <span className="badge bg-success">ناجح</span>
                        ) : m.passed === false ? (
                          <span className="badge bg-danger">راسب</span>
                        ) : (
                          <span className="badge bg-secondary">غير محدد</span>
                        )}
                      </td>
                      <td>
                        <small title={m.comment || ""}>
                          {m.comment
                            ? m.comment.length > 30
                              ? m.comment.slice(0, 30) + "…"
                              : m.comment
                            : "—"}
                        </small>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-warning me-1"
                          title="تعديل"
                          onClick={() => openEdit(m)}
                        >
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          title="حذف"
                          onClick={() => {
                            setSelectedId(m.documentId);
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
                إجمالي <strong>{total}</strong> علامة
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
                    <h5 className="modal-title">رصد علامة جديدة</h5>
                    <button type="button" className="btn-close" onClick={() => setShowAddModal(false)}></button>
                  </div>
                  <div className="modal-body">{renderForm()}</div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                      إلغاء
                    </button>
                    <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={loading}>
                      {loading ? "جاري الحفظ..." : "حفظ العلامة"}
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
                    <h5 className="modal-title">تعديل العلامة</h5>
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
                    <h5 className="modal-title">تأكيد حذف العلامة</h5>
                    <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                  </div>
                  <div className="modal-body">
                    <p className="alert alert-danger mb-0">
                      هل أنت متأكد من حذف هذه العلامة؟ لا يمكن التراجع عن هذا الإجراء.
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

export default Marks;