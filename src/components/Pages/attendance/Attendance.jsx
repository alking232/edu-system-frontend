import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  fetchAttendances,
  fetchAttendanceStats,
  addAttendance,
  updateAttendance,
  deleteAttendance,
} from "../../../features/attendance/attendanceSlice";
import { fetchSections } from "../../../features/sections/sectionsSlice";

const BASE_STATUSES = [
  { value: "present", label: "حاضر", cls: "bg-success", icon: "bi-check-circle-fill" },
  { value: "absent", label: "غائب", cls: "bg-danger", icon: "bi-x-circle-fill" },
  { value: "late", label: "متأخر", cls: "bg-warning text-dark", icon: "bi-clock-fill" },
  { value: "excused", label: "بعذر", cls: "bg-info", icon: "bi-file-earmark-check-fill" },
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

const emptyForm = {
  date: new Date().toISOString().slice(0, 10),
  student: "",
  section: "",
  attend_status: "",
  notes: "",
};

function Attendance() {
  const dispatch = useDispatch();
  const { attendances, loading, error, pagination } = useSelector(
    (state) => state.attendance
  );
  const { sections } = useSelector((state) => state.sections);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentRecord, setCurrentRecord] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // ===== Server-side Pagination =====
  useEffect(() => {
    const filters = {};
    if (search) {
      filters["filters[student][first_name][$contains]"] = search;
    }
    if (filterSection) {
      filters["filters[section][documentId][$eq]"] = filterSection;
    }
    if (filterStatus) {
      filters["filters[attend_status][$eq]"] = filterStatus;
    }
    if (filterDateFrom) {
      filters["filters[date][$gte]"] = filterDateFrom;
    }
    if (filterDateTo) {
      filters["filters[date][$lte]"] = filterDateTo;
    }
    dispatch(fetchAttendances({ page: currentPage, pageSize, filters }));
  }, [dispatch, currentPage, pageSize, search, filterSection, filterStatus, filterDateFrom, filterDateTo]);

  useEffect(() => {
    dispatch(fetchSections());
  }, [dispatch]);

  // ✅ الإحصاءات الكلية: تتبع فلتر التاريخ والشعبة فقط، لا الصفحة ولا البحث ولا الحالة
  useEffect(() => {
    dispatch(
      fetchAttendanceStats({
        dateFrom: filterDateFrom,
        dateTo: filterDateTo,
        section: filterSection,
      })
    );
  }, [dispatch, filterDateFrom, filterDateTo, filterSection]);

  const { page, pageCount, total } = pagination;

  const statusOptions = [
    ...BASE_STATUSES,
    ...[...new Set(attendances.map((a) => a.attend_status).filter(Boolean))]
      .filter((v) => !BASE_STATUSES.some((s) => s.value === v))
      .map((v) => ({ value: v, label: v, cls: "bg-secondary", icon: "bi-question-circle" })),
  ];

  const statusByValue = (v) =>
    statusOptions.find((s) => s.value === v) || {
      label: v || "غير محدد",
      cls: "bg-secondary",
      icon: "bi-question-circle",
    };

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
  const { stats } = useSelector((s) => s.attendance);
  const presentCount = stats?.present ?? 0;
  const absentCount = stats?.absent ?? 0;
  const lateCount = stats?.late ?? 0;
  const excusedCount = stats?.excused ?? 0;
  const attendanceRate = stats?.rate ?? 0;

  const validate = () => {
    if (!form.student || !form.section || !form.attend_status || !form.date) {
      toast.error("⚠️ الطالب والشعبة والحالة والتاريخ حقول مطلوبة");
      return false;
    }
    return true;
  };

  const buildPayload = () => ({
    date: form.date,
    student: form.student,
    section: form.section,
    attend_status: form.attend_status,
    ...(form.notes && { notes: form.notes }),
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addAttendance(buildPayload()))
      .unwrap()
      .then(() => {
        toast.success("تم إضافة سجل الحضور بنجاح ✅");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(fetchAttendances({ page: currentPage, pageSize }));
        dispatch(fetchAttendanceStats({ dateFrom: filterDateFrom, dateTo: filterDateTo, section: filterSection }));
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  const handleUpdate = () => {
    if (!currentRecord || !validate()) return;
    dispatch(
      updateAttendance({
        documentId: currentRecord.documentId,
        data: buildPayload(),
      })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل سجل الحضور");
        setShowEditModal(false);
        setCurrentRecord(null);
        dispatch(fetchAttendances({ page: currentPage, pageSize }));
        dispatch(fetchAttendanceStats({ dateFrom: filterDateFrom, dateTo: filterDateTo, section: filterSection }));
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteAttendance(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف سجل الحضور");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(fetchAttendances({ page: currentPage, pageSize }));
        dispatch(fetchAttendanceStats({ dateFrom: filterDateFrom, dateTo: filterDateTo, section: filterSection }));
      })
      .catch((err) => toast.error("❌ فشل الحذف: " + err));
  };

  const openEdit = (record) => {
    setCurrentRecord(record);
    setForm({
      date: record.date || new Date().toISOString().slice(0, 10),
      student: record.student?.documentId || "",
      section: record.section?.documentId || "",
      attend_status: record.attend_status || "",
      notes: record.notes || "",
    });
    setShowEditModal(true);
  };

  const renderForm = () => (
    <>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">التاريخ *</label>
          <input
            type="date"
            className="form-control"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">الحالة *</label>
          <select
            className="form-select"
            value={form.attend_status}
            onChange={(e) => setForm({ ...form, attend_status: e.target.value })}
          >
            <option value="">-- اختر الحالة --</option>
            {statusOptions.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">الشعبة *</label>
          <select
            className="form-select"
            value={form.section}
            onChange={(e) => setForm({ ...form, section: e.target.value, student: "" })}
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
          <label className="form-label">الطالب *</label>
          <select
            className="form-select"
            value={form.student}
            onChange={(e) => setForm({ ...form, student: e.target.value })}
            disabled={!form.section}
          >
            <option value="">
              {form.section ? "-- اختر الطالب --" : "-- اختر الشعبة أولاً --"}
            </option>
            {(sections || [])
              .find((s) => s.documentId === form.section)
              ?.students?.map((st) => (
                <option key={st.documentId} value={st.documentId}>
                  {studentName(st)}
                  {st.reg_number ? ` (${st.reg_number})` : ""}
                </option>
              ))}
          </select>
        </div>
      </div>
      <div className="mb-2">
        <label className="form-label">ملاحظات</label>
        <textarea
          className="form-control"
          rows="2"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>
    </>
  );

  if (loading && attendances.length === 0)
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري التحميل...
      </div>
    );

  if (error && attendances.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button
          className="btn btn-sm btn-danger"
          onClick={() => dispatch(fetchAttendances({ page: currentPage, pageSize }))}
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
            <i className="bi bi-calendar-check me-2"></i>
            الحضور والغياب
          </h2>
        </div>
      </div>

      {/* ===== الإحصائيات ===== */}
      <div className="row mb-3">
        <div className="col-lg-2 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{stats?.total ?? 0}</h3>
              <p>إجمالي السجلات</p>
            </div>
            <div className="icon"><i className="bi bi-clipboard-data"></i></div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{presentCount}</h3>
              <p>حاضرون</p>
            </div>
            <div className="icon"><i className="bi bi-check-circle-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-danger">
            <div className="inner">
              <h3>{absentCount}</h3>
              <p>غائبون</p>
            </div>
            <div className="icon"><i className="bi bi-x-circle-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{lateCount}</h3>
              <p>متأخرون</p>
            </div>
            <div className="icon"><i className="bi bi-clock-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{excusedCount}</h3>
              <p>بعذر</p>
            </div>
            <div className="icon"><i className="bi bi-file-earmark-check-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          {/* text-white ضروري: لون النص يرِث من body (داكن) فيصبح غير مقروء على bg-dark */}
          <div className="small-box bg-dark text-white">
            <div className="inner">
              <h3>{attendanceRate}%</h3>
              <p>نسبة الحضور</p>
            </div>
            <div className="icon"><i className="bi bi-graph-up"></i></div>
          </div>
        </div>
      </div>

      {/* ===== الجدول ===== */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">سجل الحضور</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setForm(emptyForm);
                setShowAddModal(true);
              }}
            >
              <i className="bi bi-plus-lg me-1"></i>
              تسجيل حضور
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
                </option>
              ))}
            </select>
            <select
              className="form-select form-select-sm w-auto"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">كل الحالات</option>
              {statusOptions.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              className="form-control form-control-sm w-auto"
              value={filterDateFrom}
              onChange={(e) => {
                setFilterDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              title="من تاريخ"
            />
            <input
              type="date"
              className="form-control form-control-sm w-auto"
              value={filterDateTo}
              onChange={(e) => {
                setFilterDateTo(e.target.value);
                setCurrentPage(1);
              }}
              title="إلى تاريخ"
            />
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
                  <th>التاريخ</th>
                  <th>الطالب</th>
                  <th>الشعبة</th>
                  <th>الحالة</th>
                  <th>ملاحظات</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {attendances.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      {search || filterSection || filterStatus || filterDateFrom || filterDateTo
                        ? "لا توجد نتائج مطابقة 🔍"
                        : "لا توجد سجلات حضور"}
                    </td>
                  </tr>
                ) : (
                  attendances.map((a, i) => {
                    const status = statusByValue(a.attend_status);
                    return (
                      <tr key={a.documentId}>
                        <td>{(page - 1) * pageSize + i + 1}</td>
                        <td>{formatDate(a.date)}</td>
                        <td>
                          <strong>{studentName(a.student) || "—"}</strong>
                          {a.student?.reg_number && (
                            <small className="text-muted d-block">
                              {a.student.reg_number}
                            </small>
                          )}
                        </td>
                        <td>
                          {a.section?.name || "—"}
                          {a.section?.class_room?.name && (
                            <small className="text-muted d-block">
                              {a.section.class_room.name}
                            </small>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${status.cls}`}>
                            <i className={`bi ${status.icon} me-1`}></i>
                            {status.label}
                          </span>
                        </td>
                        <td>
                          <small title={a.notes || ""}>
                            {a.notes
                              ? a.notes.length > 30
                                ? a.notes.slice(0, 30) + "…"
                                : a.notes
                              : "—"}
                          </small>
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-warning me-1"
                            title="تعديل"
                            onClick={() => openEdit(a)}
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            title="حذف"
                            onClick={() => {
                              setSelectedId(a.documentId);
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
                إجمالي <strong>{total}</strong> سجل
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
                    <h5 className="modal-title">تسجيل حضور جديد</h5>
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
                    <h5 className="modal-title">تعديل سجل الحضور</h5>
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
                    <h5 className="modal-title">تأكيد حذف سجل الحضور</h5>
                    <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                  </div>
                  <div className="modal-body">
                    <p className="alert alert-danger mb-0">
                      هل أنت متأكد من حذف هذا السجل؟ لا يمكن التراجع عن هذا الإجراء.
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

export default Attendance;