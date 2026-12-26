import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  fetchStudents,
  fetchStudentStats,
  addStudent,
  updateStudent,
  deleteStudent,
} from "../../../features/students/studentsSlice";
import { fetchSections } from "../../../features/sections/sectionsSlice";

const emptyForm = {
  first_name: "",
  middle_name: "",
  last_name: "",
  reg_number: "",
  sex: "",
  birthday: "",
  phone: "",
  email: "",
  address: "",
  section: "",
  student_status: "",
  father: "",
};

const SEX_OPTIONS = [
  { value: "male", label: "ذكر" },
  { value: "female", label: "أنثى" },
];

const STATUS_OPTIONS = [
  { value: "active", label: "نشط" },
  { value: "graduated", label: "متخرج" },
  { value: "transferred", label: "منقول" },
  { value: "suspended", label: "موقوف" },
];

const studentName = (s) =>
  [s?.first_name, s?.middle_name, s?.last_name].filter(Boolean).join(" ");

function Students() {
  const dispatch = useDispatch();
  const { students, loading, error, pagination, stats, statsLoading } =
    useSelector((state) => state.students);
  const { sections } = useSelector((state) => state.sections);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentStudent, setCurrentStudent] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // ===== جلب الصفحة الحالية من Strapi =====
  useEffect(() => {
    const filters = {};
    if (search) {
      filters["filters[first_name][$contains]"] = search;
    }
    if (filterSection) {
      filters["filters[section][documentId][$eq]"] = filterSection;
    }
    if (filterStatus) {
      filters["filters[student_status][$eq]"] = filterStatus;
    }
    dispatch(fetchStudents({ page: currentPage, pageSize, filters }));
  }, [dispatch, currentPage, pageSize, search, filterSection, filterStatus]);

  useEffect(() => {
    dispatch(fetchSections());
  }, [dispatch]);

  // ✅ الإحصاءات الكلية: تُطلب مرة عند فتح الصفحة — لا تتأثر بالبحث أو الفلاتر أو الصفحة
  useEffect(() => {
    dispatch(fetchStudentStats());
  }, [dispatch]);

  const { page, pageCount, total } = pagination;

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
    if (!form.first_name.trim() || !form.last_name.trim()) {
      toast.error("⚠️ الاسم الأول واسم العائلة مطلوبان");
      return false;
    }
    if (!form.section) {
      toast.error("⚠️ يرجى اختيار الشعبة");
      return false;
    }
    return true;
  };

  const buildPayload = () => ({
    first_name: form.first_name.trim(),
    middle_name: form.middle_name.trim(),
    last_name: form.last_name.trim(),
    ...(form.reg_number && { reg_number: form.reg_number }),
    ...(form.sex && { sex: form.sex }),
    ...(form.birthday && { birthday: form.birthday }),
    ...(form.phone && { phone: form.phone }),
    ...(form.email && { email: form.email }),
    ...(form.address && { address: form.address }),
    section: form.section,
    ...(form.student_status && { student_status: form.student_status }),
    ...(form.father && { father: form.father }),
  });

  // ✅ إضافة
  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addStudent(buildPayload()))
      .unwrap()
      .then(() => {
        toast.success("تمت إضافة الطالب بنجاح ✅");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(fetchStudents({ page: currentPage, pageSize }));
        dispatch(fetchStudentStats()); // ← تحديث البطاقات بعد التغيير
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  // ✅ تعديل
  const handleUpdate = () => {
    if (!currentStudent || !validate()) return;
    dispatch(
      updateStudent({ documentId: currentStudent.documentId, data: buildPayload() })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل بيانات الطالب");
        setShowEditModal(false);
        setCurrentStudent(null);
        dispatch(fetchStudents({ page: currentPage, pageSize }));
        dispatch(fetchStudentStats()); // ← تحديث البطاقات بعد التغيير
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  // ✅ حذف
  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteStudent(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف الطالب");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(fetchStudents({ page: currentPage, pageSize }));
        dispatch(fetchStudentStats()); // ← تحديث البطاقات بعد التغيير
      })
      .catch((err) => toast.error("❌ فشل الحذف: " + err));
  };

  const openEdit = (s) => {
    setCurrentStudent(s);
    setForm({
      first_name: s.first_name || "",
      middle_name: s.middle_name || "",
      last_name: s.last_name || "",
      reg_number: s.reg_number || "",
      sex: s.sex || "",
      birthday: s.birthday || "",
      phone: s.phone || "",
      email: s.email || "",
      address: s.address || "",
      section: s.section?.documentId || "",
      student_status: s.student_status || "",
      father: s.father?.documentId || "",
    });
    setShowEditModal(true);
  };

  const renderForm = () => (
    <>
      <div className="row">
        <div className="col-md-4 mb-2">
          <label className="form-label">الاسم الأول *</label>
          <input
            type="text"
            className="form-control"
            value={form.first_name}
            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
          />
        </div>
        <div className="col-md-4 mb-2">
          <label className="form-label">الاسم الأوسط</label>
          <input
            type="text"
            className="form-control"
            value={form.middle_name}
            onChange={(e) => setForm({ ...form, middle_name: e.target.value })}
          />
        </div>
        <div className="col-md-4 mb-2">
          <label className="form-label">اسم العائلة *</label>
          <input
            type="text"
            className="form-control"
            value={form.last_name}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">الرقم المدرسي</label>
          <input
            type="text"
            className="form-control"
            value={form.reg_number}
            onChange={(e) => setForm({ ...form, reg_number: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">الجنس</label>
          <select
            className="form-select"
            value={form.sex}
            onChange={(e) => setForm({ ...form, sex: e.target.value })}
          >
            <option value="">-- اختر --</option>
            {SEX_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">تاريخ الميلاد</label>
          <input
            type="date"
            className="form-control"
            value={form.birthday}
            onChange={(e) => setForm({ ...form, birthday: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">الهاتف</label>
          <input
            type="text"
            className="form-control"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">البريد الإلكتروني</label>
          <input
            type="email"
            className="form-control"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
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
          <label className="form-label">الحالة</label>
          <select
            className="form-select"
            value={form.student_status}
            onChange={(e) => setForm({ ...form, student_status: e.target.value })}
          >
            <option value="">-- اختر --</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mb-2">
        <label className="form-label">العنوان</label>
        <textarea
          className="form-control"
          rows="2"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
        />
      </div>
    </>
  );

  if (loading && students.length === 0)
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري التحميل...
      </div>
    );

  if (error && students.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button
          className="btn btn-sm btn-danger"
          onClick={() => dispatch(fetchStudents({ page: currentPage, pageSize }))}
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
            <i className="bi bi-people-fill me-2"></i>
            إدارة الطلاب
          </h2>
        </div>
      </div>

      {/* ===== الإحصاءات: كامل الجدول، لا تتأثر بالصفحة أو بالبحث ===== */}
      <div
        className="row mb-3"
        aria-busy={statsLoading}
        style={{ opacity: statsLoading ? 0.6 : 1 }}
      >
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{stats.total}</h3>
              <p>إجمالي الطلاب</p>
            </div>
            <div className="icon"><i className="bi bi-people-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{stats.active}</h3>
              <p>نشطون</p>
            </div>
            <div className="icon"><i className="bi bi-check-circle-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{stats.male}</h3>
              <p>ذكور</p>
            </div>
            <div className="icon"><i className="bi bi-gender-male"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{stats.female}</h3>
              <p>إناث</p>
            </div>
            <div className="icon"><i className="bi bi-gender-female"></i></div>
          </div>
        </div>
      </div>

      {/* ===== الجدول ===== */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة الطلاب</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <Link to="/students/add" className="btn btn-primary btn-sm">
              <i className="bi bi-plus-lg me-1"></i>
              إضافة طالب
            </Link>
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
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">كل الحالات</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              className="form-control form-control-sm w-auto"
              placeholder="ابحث بالاسم الأول..."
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
                  <th>الاسم</th>
                  <th>الرقم المدرسي</th>
                  <th>الجنس</th>
                  <th>الشعبة</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      {search || filterSection || filterStatus
                        ? "لا توجد نتائج مطابقة 🔍"
                        : "لا توجد بيانات"}
                    </td>
                  </tr>
                ) : (
                  students.map((s, i) => (
                    <tr key={s.documentId}>
                      <td>{(page - 1) * pageSize + i + 1}</td>
                      <td>
                        <Link to={`/students/${s.documentId}`} className="text-decoration-none">
                          <strong>
                            {studentName(s)}
                          </strong>
                        </Link>
                      </td>
                      <td>
                        <span className="badge bg-dark">{s.reg_number || "—"}</span>
                      </td>
                      <td>
                        {s.sex === "male" ? (
                          <span className="badge bg-primary">ذكر</span>
                        ) : s.sex === "female" ? (
                          <span className="badge bg-warning text-dark">أنثى</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {s.section?.name || "—"}
                        {s.section?.class_room?.name && (
                          <small className="text-muted d-block">
                            {s.section.class_room.name}
                          </small>
                        )}
                      </td>
                      <td>
                        {s.student_status === "active" ? (
                          <span className="badge bg-success">نشط</span>
                        ) : s.student_status === "graduated" ? (
                          <span className="badge bg-info">متخرج</span>
                        ) : s.student_status === "transferred" ? (
                          <span className="badge bg-warning text-dark">منقول</span>
                        ) : s.student_status === "suspended" ? (
                          <span className="badge bg-danger">موقوف</span>
                        ) : (
                          <span className="badge bg-secondary">—</span>
                        )}
                      </td>
                      <td>
                        <Link
                          to={`/students/${s.documentId}`}
                          className="btn btn-sm btn-info me-1"
                          title="تفاصيل"
                        >
                          <i className="bi bi-eye"></i>
                        </Link>
                        <button
                          className="btn btn-sm btn-warning me-1"
                          title="تعديل"
                          onClick={() => openEdit(s)}
                        >
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          title="حذف"
                          onClick={() => {
                            setSelectedId(s.documentId);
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
                إجمالي <strong>{total}</strong> طالب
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
                    <h5 className="modal-title">إضافة طالب جديد</h5>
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
                    <h5 className="modal-title">تعديل بيانات الطالب</h5>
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
                    <h5 className="modal-title">تأكيد حذف الطالب</h5>
                    <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                  </div>
                  <div className="modal-body">
                    <p className="alert alert-danger mb-0">
                      هل أنت متأكد من حذف هذا الطالب؟ لا يمكن التراجع عن هذا الإجراء.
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

export default Students;