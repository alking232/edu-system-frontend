import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  fetchTeachers,
  fetchTeacherStats,
  addTeacher,
  updateTeacher,
  deleteTeacher,
} from "../../../features/teachers/teachersSlice";
import { fetchSubjects } from "../../../features/subjects/subjectsSlice";

const SEX_OPTIONS = [
  { value: "male", label: "ذكر" },
  { value: "female", label: "أنثى" },
];

const emptyForm = {
  name: "",
  sex: "",
  birthday: "",
  phone: "",
  email: "",
  address: "",
  password: "",
  subjects: [],
};

function Teachers() {
  const dispatch = useDispatch();
  const { teachers, loading, error, pagination } = useSelector(
    (state) => state.teachers
  );
  const { subjects } = useSelector((state) => state.subjects);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [filterSex, setFilterSex] = useState("");
  const [filterSubject, setFilterSubject] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentTeacher, setCurrentTeacher] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // ===== Server-side Pagination =====
  useEffect(() => {
    const filters = {};
    if (search) {
      filters["filters[name][$contains]"] = search;
    }
    if (filterSex) {
      filters["filters[sex][$eq]"] = filterSex;
    }
    // فلترة المعلمين حسب المادة (عبر علاقة manyToMany)
    if (filterSubject) {
      filters["filters[subjects][documentId][$eq]"] = filterSubject;
    }
    dispatch(fetchTeachers({ page: currentPage, pageSize, filters }));
  }, [
    dispatch,
    currentPage,
    pageSize,
    search,
    filterSex,
    filterSubject,
  ]);

  useEffect(() => {
    dispatch(fetchSubjects());
  }, [dispatch]);

  // ✅ الإحصاءات الكلية: تُطلب مرة عند فتح الصفحة ولا تتأثر بالصفحة أو البحث
  useEffect(() => {
    dispatch(fetchTeacherStats());
  }, [dispatch]);

  const { page, pageCount, total } = pagination;

  // ===== الإحصائيات: من كامل الجدول لا من الصفحة الحالية =====
  const { stats } = useSelector((s) => s.teachers);
  // حماية: القيم الافتراضية تمنع انهيار الصفحة أثناء التحميل
  const maleCount = stats?.male ?? 0;
  const femaleCount = stats?.female ?? 0;
  const withSubjects = stats?.withSubjects ?? 0;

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
    if (!form.name.trim()) {
      toast.error("⚠️ يرجى إدخال اسم المعلم");
      return false;
    }
    return true;
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    ...(form.sex && { sex: form.sex }),
    ...(form.birthday && { birthday: form.birthday }),
    ...(form.phone && { phone: form.phone }),
    ...(form.email && { email: form.email }),
    ...(form.address && { address: form.address }),
    ...(form.password && { password: form.password }),
    ...(form.subjects.length > 0 && { subjects: form.subjects }),
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addTeacher(buildPayload()))
      .unwrap()
      .then(() => {
        toast.success("تمت إضافة المعلم بنجاح ✅");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(fetchTeachers({ page: currentPage, pageSize }));
        dispatch(fetchTeacherStats());
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  const handleUpdate = () => {
    if (!currentTeacher || !validate()) return;
    dispatch(
      updateTeacher({
        documentId: currentTeacher.documentId,
        data: buildPayload(),
      })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل بيانات المعلم");
        setShowEditModal(false);
        setCurrentTeacher(null);
        dispatch(fetchTeachers({ page: currentPage, pageSize }));
        dispatch(fetchTeacherStats());
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteTeacher(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف المعلم");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(fetchTeachers({ page: currentPage, pageSize }));
        dispatch(fetchTeacherStats());
      })
      .catch((err) => toast.error("❌ فشل الحذف: " + err));
  };

  const openEdit = (t) => {
    setCurrentTeacher(t);
    setForm({
      name: t.name || "",
      sex: t.sex || "",
      birthday: t.birthday || "",
      phone: t.phone || "",
      email: t.email || "",
      address: t.address || "",
      password: "",
      subjects: (t.subjects || []).map((s) => s.documentId),
    });
    setShowEditModal(true);
  };

  const toggleSubject = (subjectId) => {
    setForm((prev) => {
      const exists = prev.subjects.includes(subjectId);
      return {
        ...prev,
        subjects: exists
          ? prev.subjects.filter((id) => id !== subjectId)
          : [...prev.subjects, subjectId],
      };
    });
  };

  const renderForm = () => (
    <>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">الاسم الكامل *</label>
          <input
            type="text"
            className="form-control"
            value={form.name}
            placeholder="مثال: محمد أحمد"
            onChange={(e) => setForm({ ...form, name: e.target.value })}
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
          <label className="form-label">رقم الهاتف</label>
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
          <label className="form-label">كلمة المرور</label>
          <input
            type="text"
            className="form-control"
            placeholder="اتركها فارغة لعدم التغيير"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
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
      <div className="mb-2">
        <label className="form-label">المواد التي يدرّسها</label>
        <div className="d-flex flex-wrap gap-2 border rounded p-2" style={{ maxHeight: 140, overflowY: "auto" }}>
          {(subjects || []).map((s) => {
            const selected = form.subjects.includes(s.documentId);
            return (
              <button
                key={s.documentId}
                type="button"
                className={`btn btn-sm ${selected ? "btn-primary" : "btn-outline-secondary"}`}
                onClick={() => toggleSubject(s.documentId)}
              >
                {s.name}
              </button>
            );
          })}
          {(!subjects || subjects.length === 0) && (
            <small className="text-muted">لا توجد مواد مسجلة</small>
          )}
        </div>
        <small className="text-muted">
          {form.subjects.length} مادة مختارة
        </small>
      </div>
    </>
  );

  if (loading && teachers.length === 0)
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري التحميل...
      </div>
    );

  if (error && teachers.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button
          className="btn btn-sm btn-danger"
          onClick={() =>
            dispatch(fetchTeachers({ page: currentPage, pageSize }))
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
            <i className="bi bi-person-badge-fill me-2"></i>
            إدارة المعلمين
          </h2>
        </div>
      </div>

      {/* ===== الإحصائيات ===== */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{stats?.total ?? 0}</h3>
              <p>إجمالي المعلمين</p>
            </div>
            <div className="icon"><i className="bi bi-person-badge-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{maleCount}</h3>
              <p>ذكور</p>
            </div>
            <div className="icon"><i className="bi bi-gender-male"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{femaleCount}</h3>
              <p>إناث</p>
            </div>
            <div className="icon"><i className="bi bi-gender-female"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{withSubjects}</h3>
              <p>لديهم مواد</p>
            </div>
            <div className="icon"><i className="bi bi-book-fill"></i></div>
          </div>
        </div>
      </div>

      {/* ===== الجدول ===== */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة المعلمين</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setForm(emptyForm);
                setShowAddModal(true);
              }}
            >
              <i className="bi bi-plus-lg me-1"></i>
              إضافة معلم
            </button>
            <select
              className="form-select form-select-sm w-auto"
              value={filterSex}
              onChange={(e) => {
                setFilterSex(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">كل المعلمين</option>
              {SEX_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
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
                  <th>المعلم</th>
                  <th>الجنس</th>
                  <th>الهاتف</th>
                  <th>المواد</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {teachers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center text-muted py-4">
                      {search || filterSex || filterSubject
                        ? "لا توجد نتائج مطابقة 🔍"
                        : "لا توجد بيانات"}
                    </td>
                  </tr>
                ) : (
                  teachers.map((t, i) => (
                    <tr key={t.documentId}>
                      <td>{(page - 1) * pageSize + i + 1}</td>
                      <td>
                        <strong>{t.name}</strong>
                        {t.email && (
                          <small className="text-muted d-block">{t.email}</small>
                        )}
                      </td>
                      <td>
                        {t.sex === "male" ? (
                          <span className="badge bg-primary">ذكر</span>
                        ) : t.sex === "female" ? (
                          <span className="badge bg-warning text-dark">أنثى</span>
                        ) : (
                          <span className="badge bg-secondary">—</span>
                        )}
                      </td>
                      <td>
                        {t.phone ? (
                          <a href={`tel:${t.phone}`} className="text-success">
                            <i className="bi bi-telephone-fill me-1"></i>
                            {t.phone}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {t.subjects && t.subjects.length > 0 ? (
                          t.subjects.map((s) => (
                            <span
                              key={s.documentId}
                              className="badge bg-info me-1 mb-1"
                            >
                              {s.name}
                            </span>
                          ))
                        ) : (
                          <span className="badge bg-warning text-dark">
                            بدون مواد
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-warning me-1"
                          title="تعديل"
                          onClick={() => openEdit(t)}
                        >
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          title="حذف"
                          onClick={() => {
                            setSelectedId(t.documentId);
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
                إجمالي <strong>{total}</strong> معلم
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
                    <h5 className="modal-title">إضافة معلم جديد</h5>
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
                    <h5 className="modal-title">تعديل بيانات المعلم</h5>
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
                    <h5 className="modal-title">تأكيد حذف المعلم</h5>
                    <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                  </div>
                  <div className="modal-body">
                    <p className="alert alert-danger mb-0">
                      هل أنت متأكد من حذف هذا المعلم؟ سيُفصل عن الشعب والمواد المرتبطة.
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

export default Teachers;