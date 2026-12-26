import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  fetchParents,
  fetchParentStats,
  addParent,
  updateParent,
  deleteParent,
} from "../../features/parents/parentsSlice";

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:1338/api"
).replace(/\/api$/, "");

const mediaUrl = (media) => {
  if (!media) return null;
  const item = Array.isArray(media) ? media[0] : media;
  const url = item?.url;
  if (!url) return null;
  return url.startsWith("http") ? url : `${API_ORIGIN}${url}`;
};

const BASE_RELATIONS = ["أب", "أم", "وصي"];

const emptyForm = {
  name: "",
  relation_with_student: "",
  phone: "",
  email: "",
  profession: "",
  address: "",
  password: "",
};

function Parents() {
  const dispatch = useDispatch();
  const { parents, loading, error, pagination } = useSelector(
    (state) => state.parents
  );

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [filterRelation, setFilterRelation] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [currentParent, setCurrentParent] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [failedAvatar, setFailedAvatar] = useState(null);

  // ===== Server-side Pagination =====
  useEffect(() => {
    const filters = {};
    if (search) {
      filters["filters[name][$contains]"] = search;
    }
    if (filterRelation) {
      filters["filters[relation_with_student][$eq]"] = filterRelation;
    }
    dispatch(fetchParents({ page: currentPage, pageSize, filters }));
  }, [dispatch, currentPage, pageSize, search, filterRelation]);

  // ✅ إحصاءات كامل الجدول: لا تتأثر بالصفحة أو البحث
  useEffect(() => {
    dispatch(fetchParentStats());
  }, [dispatch]);

  const { page, pageCount, total } = pagination;

  const relationOptions = [
    ...BASE_RELATIONS,
    ...[...new Set(parents.map((p) => p.relation_with_student).filter(Boolean))]
      .filter((v) => !BASE_RELATIONS.includes(v)),
  ];

  const childrenOf = (p) => [
    ...(p.father_of || []),
    ...(p.mother_of || []),
  ];

  // ===== الإحصائيات: من كامل الجدول لا من الصفحة الحالية =====
  const { stats } = useSelector((s) => s.parents);
  const withChildren = stats?.withChildren ?? 0;
  const linkedStudents = stats?.linkedStudents ?? 0;

  const validate = () => {
    if (!form.name.trim()) {
      toast.error("⚠️ يرجى إدخال اسم ولي الأمر");
      return false;
    }
    return true;
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    ...(form.relation_with_student && {
      relation_with_student: form.relation_with_student,
    }),
    ...(form.phone && { phone: form.phone }),
    ...(form.email && { email: form.email }),
    ...(form.profession && { profession: form.profession }),
    ...(form.address && { address: form.address }),
    ...(form.password && { password: form.password }),
  });

  const handleAdd = () => {
    if (!validate()) return;
    dispatch(addParent(buildPayload()))
      .unwrap()
      .then(() => {
        toast.success("تمت إضافة ولي الأمر بنجاح ✅");
        setShowAddModal(false);
        setForm(emptyForm);
        dispatch(fetchParents({ page: currentPage, pageSize }));
        dispatch(fetchParentStats());
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  const handleUpdate = () => {
    if (!currentParent || !validate()) return;
    dispatch(
      updateParent({ documentId: currentParent.documentId, data: buildPayload() })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل بيانات ولي الأمر");
        setShowEditModal(false);
        setCurrentParent(null);
        dispatch(fetchParents({ page: currentPage, pageSize }));
        dispatch(fetchParentStats());
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  const handleDelete = () => {
    if (!selectedId) return;
    dispatch(deleteParent(selectedId))
      .unwrap()
      .then(() => {
        toast.success("تم حذف ولي الأمر");
        setShowDeleteModal(false);
        setSelectedId(null);
        dispatch(fetchParents({ page: currentPage, pageSize }));
        dispatch(fetchParentStats());
      })
      .catch((err) => toast.error("❌ فشل الحذف: " + err));
  };

  const openEdit = (p) => {
    setCurrentParent(p);
    setForm({
      name: p.name || "",
      relation_with_student: p.relation_with_student || "",
      phone: p.phone || "",
      email: p.email || "",
      profession: p.profession || "",
      address: p.address || "",
      password: "",
    });
    setShowEditModal(true);
  };

  const renderForm = () => (
    <>
      <div className="row">
        <div className="col-md-6 mb-2">
          <label className="form-label">الاسم *</label>
          <input
            type="text"
            className="form-control"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div className="col-md-6 mb-2">
          <label className="form-label">صلة القرابة</label>
          <select
            className="form-select"
            value={form.relation_with_student}
            onChange={(e) =>
              setForm({ ...form, relation_with_student: e.target.value })
            }
          >
            <option value="">-- اختر --</option>
            {relationOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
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
          <label className="form-label">المهنة</label>
          <input
            type="text"
            className="form-control"
            value={form.profession}
            onChange={(e) => setForm({ ...form, profession: e.target.value })}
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

  if (loading && parents.length === 0)
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري التحميل...
      </div>
    );

  if (error && parents.length === 0)
    return (
      <div className="alert alert-danger">
        <div className="mb-2">خطأ: {error}</div>
        <button
          className="btn btn-sm btn-danger"
          onClick={() => dispatch(fetchParents({ page: currentPage, pageSize }))}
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
            إدارة أولياء الأمور
          </h2>
        </div>
      </div>

      {/* ===== الإحصائيات ===== */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{stats?.total ?? 0}</h3>
              <p>إجمالي أولياء الأمور</p>
            </div>
            <div className="icon"><i className="bi bi-people-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{withChildren}</h3>
              <p>أولياء لديهم أبناء</p>
            </div>
            <div className="icon"><i className="bi bi-person-check-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{Math.max(0, stats.total - withChildren)}</h3>
              <p>أولياء بلا أبناء</p>
            </div>
            <div className="icon"><i className="bi bi-person-dash-fill"></i></div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{linkedStudents}</h3>
              <p>طلاب مرتبطون بأولياء أمور</p>
            </div>
            <div className="icon"><i className="bi bi-mortarboard-fill"></i></div>
          </div>
        </div>
      </div>

      {/* توضيح: الطالب يُحسب مرة واحدة حتى لو كان الأب والأم مسجّلين */}
      <p className="text-muted small mb-3">
        <i className="bi bi-info-circle me-1"></i>
        «أولياء لديهم أبناء» + «أولياء بلا أبناء» = إجمالي أولياء الأمور.
        والطالب يُحسب مرة واحدة في «طلاب مرتبطون» حتى لو كان الأب والأم مسجّلين معاً.
      </p>

      {/* ===== الجدول ===== */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة أولياء الأمور</h3>
          <div className="card-tools d-flex gap-2 flex-wrap">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setForm(emptyForm);
                setShowAddModal(true);
              }}
            >
              <i className="bi bi-plus-lg me-1"></i>
              إضافة ولي أمر
            </button>
            <select
              className="form-select form-select-sm w-auto"
              value={filterRelation}
              onChange={(e) => {
                setFilterRelation(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">كل الصلات</option>
              {relationOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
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
                  <th>ولي الأمر</th>
                  <th>الصلة</th>
                  <th>الهاتف</th>
                  <th>المهنة</th>
                  <th>الأبناء</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {parents.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      {search || filterRelation
                        ? "لا توجد نتائج مطابقة 🔍"
                        : "لا توجد بيانات"}
                    </td>
                  </tr>
                ) : (
                  parents.map((p, i) => {
                    const kids = childrenOf(p);
                    const url = mediaUrl(p.avatar);
                    const broken = url && failedAvatar === url;
                    return (
                      <tr key={p.documentId}>
                        <td>{(page - 1) * pageSize + i + 1}</td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {url && !broken ? (
                              <img
                                src={url}
                                alt={p.name}
                                className="rounded-circle"
                                style={{ width: 40, height: 40, objectFit: "cover" }}
                                onError={() => setFailedAvatar(url)}
                              />
                            ) : (
                              <div
                                className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center fw-bold"
                                style={{ width: 40, height: 40 }}
                              >
                                {p.name?.[0] || "؟"}
                              </div>
                            )}
                            <strong>{p.name}</strong>
                          </div>
                        </td>
                        <td>
                          {p.relation_with_student ? (
                            <span className="badge bg-secondary">
                              {p.relation_with_student}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {p.phone ? (
                            <a href={`tel:${p.phone}`} className="text-success">
                              <i className="bi bi-telephone-fill me-1"></i>
                              {p.phone}
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>{p.profession || "—"}</td>
                        <td>
                          {kids.length ? (
                            <>
                              {kids.slice(0, 3).map((kid) => (
                                <Link
                                  key={kid.documentId}
                                  to={`/students/${kid.documentId}`}
                                  className="badge bg-info text-decoration-none me-1 mb-1"
                                >
                                  {kid.first_name} {kid.last_name}
                                </Link>
                              ))}
                              {kids.length > 3 && (
                                <span className="badge bg-dark">
                                  +{kids.length - 3}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="badge bg-warning text-dark">
                              بدون أبناء
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-warning me-1"
                            title="تعديل"
                            onClick={() => openEdit(p)}
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            title="حذف"
                            onClick={() => {
                              setSelectedId(p.documentId);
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
                إجمالي <strong>{total}</strong> ولي أمر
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
                    <h5 className="modal-title">إضافة ولي أمر جديد</h5>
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
                    <h5 className="modal-title">تعديل بيانات ولي الأمر</h5>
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
                    <h5 className="modal-title">تأكيد حذف ولي الأمر</h5>
                    <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
                  </div>
                  <div className="modal-body">
                    <p className="alert alert-danger mb-0">
                      هل أنت متأكد من حذف هذا السجل؟ سيُفصل أبناؤه المرتبطون عنه.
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

export default Parents;