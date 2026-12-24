import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdmins, addAdmin, updateAdmin, deleteAdmin } from "../../features/admins/adminsSlice"
import toast from "react-hot-toast";

const LEVELS = {
  super_admin: { label: "مدير عام", cls: "bg-danger" },
  admin: { label: "مدير", cls: "bg-info" },
};

const emptyForm = { name: "", email: "", password: "", level: "admin", phone: "" };

function Admins() {
  const dispatch = useDispatch();
  const { admins, loading, error } = useSelector((s) => s.admins);

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null); // null = إضافة
  const [form, setForm] = useState(emptyForm);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => { dispatch(fetchAdmins()); }, [dispatch]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const openAdd = () => { setForm(emptyForm); setEditId(null); setShowModal(true); };
  const openEdit = (a) => {
    setForm({ name: a.name || "", email: a.email || "", password: a.password || "", level: a.level || "admin", phone: a.phone || "" });
    setEditId(a.documentId);
    setShowModal(true);
  };

  const submit = () => {
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("⚠️ الاسم والبريد إلزاميان");
      return;
    }
    const action = editId
      ? updateAdmin({ documentId: editId, data: form })
      : addAdmin(form);
    dispatch(action)
      .unwrap()
      .then(() => {
        toast.success(editId ? "تم تعديل المدير ✅" : "تمت إضافة المدير ✅");
        setShowModal(false);
      })
      .catch((e) => toast.error("❌ " + e));
  };

  const superCount = admins.filter((a) => a.level === "super_admin").length;

  return (
    <div>
      <div className="row mb-3">
        <div className="col-12">
          <h2><i className="bi bi-shield-lock-fill me-2"></i>إدارة مدراء النظام</h2>
        </div>
      </div>

      {/* إحصائيات حقيقية من الـ API */}
      <div className="row mb-3">
        <div className="col-lg-4 col-6">
          <div className="small-box bg-info">
            <div className="inner"><h3>{admins.length}</h3><p>إجمالي المدراء</p></div>
            <div className="icon"><i className="bi bi-shield-fill-check"></i></div>
          </div>
        </div>
        <div className="col-lg-4 col-6">
          <div className="small-box bg-danger">
            <div className="inner"><h3>{superCount}</h3><p>مدراء عامون</p></div>
            <div className="icon"><i className="bi bi-shield-fill-exclamation"></i></div>
          </div>
        </div>
        <div className="col-lg-4 col-6">
          <div className="small-box bg-success">
            <div className="inner"><h3>{admins.length - superCount}</h3><p>مدراء عاديون</p></div>
            <div className="icon"><i className="bi bi-person-gear"></i></div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h3 className="card-title mb-0">قائمة المدراء</h3>
          <button className="btn btn-primary" onClick={openAdd}>
            <i className="bi bi-plus-lg me-1"></i>إضافة مدير جديد
          </button>
        </div>
        <div className="card-body">
          {error && <div className="alert alert-danger">خطأ: {error} — تأكد من صلاحيات Public للجدول!</div>}
          <table className="table table-bordered table-striped table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>الاسم</th>
                <th>البريد الإلكتروني</th>
                <th>الهاتف</th>
                <th>المستوى</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {admins.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-4">لا يوجد مدراء — أو الصلاحيات غير مفعّلة</td></tr>
              ) : (
                admins.map((a, i) => (
                  <tr key={a.documentId}>
                    <td>{i + 1}</td>
                    <td><strong>{a.name}</strong></td>
                    <td>{a.email}</td>
                    <td>{a.phone || "-"}</td>
                    <td>
                      <span className={`badge ${LEVELS[a.level]?.cls || "bg-secondary"}`}>
                        {LEVELS[a.level]?.label || a.level}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-warning me-1" onClick={() => openEdit(a)}>
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button className="btn btn-sm btn-danger" onClick={() => setDeleteId(a.documentId)}>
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

      {/* مودال إضافة/تعديل (حقول قليلة ← مودال مناسب هنا) */}
      {showModal && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }} onClick={() => setShowModal(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{editId ? "تعديل مدير" : "إضافة مدير جديد"}</h5>
                <button className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">الاسم *</label>
                  <input className="form-control" value={form.name} onChange={set("name")} />
                </div>
                <div className="mb-2">
                  <label className="form-label">البريد الإلكتروني *</label>
                  <input className="form-control" value={form.email} onChange={set("email")} placeholder="name@school.com" />
                </div>
                <div className="mb-2">
                  <label className="form-label">كلمة المرور</label>
                  <input className="form-control" value={form.password} onChange={set("password")} />
                </div>
                <div className="row">
                  <div className="col-6 mb-2">
                    <label className="form-label">المستوى</label>
                    <select className="form-select" value={form.level} onChange={set("level")}>
                      <option value="admin">مدير</option>
                      <option value="super_admin">مدير عام</option>
                    </select>
                  </div>
                  <div className="col-6 mb-2">
                    <label className="form-label">الهاتف</label>
                    <input className="form-control" value={form.phone} onChange={set("phone")} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>إلغاء</button>
                <button className="btn btn-primary" onClick={submit} disabled={loading}>
                  {loading ? "جاري الحفظ..." : "حفظ"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* مودال الحذف */}
      {deleteId && (
        <div className="modal fade show d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }} onClick={() => setDeleteId(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">تأكيد الحذف</h5></div>
              <div className="modal-body"><p className="alert alert-danger mb-0">حذف هذا المدير سيلغي دخوله للنظام. متابعة؟</p></div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>إلغاء</button>
                <button className="btn btn-danger" onClick={() =>
                  dispatch(deleteAdmin(deleteId)).unwrap()
                    .then(() => { toast.success("تم حذف المدير"); setDeleteId(null); })
                    .catch((e) => toast.error("❌ " + e))
                }>نعم، احذف</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admins;