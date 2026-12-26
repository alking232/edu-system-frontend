import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  fetchStages,
  fetchStageStats,
  addStage,
  updateStage,
  deleteStage,
} from "../../../features/stages/stagesSlice";
function EducationalStage() {
  const dispatch = useDispatch();
  const { stages, loading, error } = useSelector((state) => state.stages);

  const [searchStage, setSearchStage] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [currentStage, setCurrentStage] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const emptyForm = { name: "", code: "", description: "" };
  const [newStage, setNewStage] = useState(emptyForm);
  const [editStage, setEditStage] = useState(emptyForm);

  useEffect(() => {
    dispatch(fetchStages());
    dispatch(fetchStageStats());
  }, [dispatch]);

  const filteredStages = stages.filter((stage) =>
    (stage.name || "").toLowerCase().includes(searchStage.toLowerCase()),
  );

  // ===== الإحصائيات: من كامل الجدول لا من القائمة المسقوفة =====
  const { stats: stageStats } = useSelector((s) => s.stages);
  const totalClasses = stageStats.totalClasses;

  // ✅ إضافة
  const handleAddStage = () => {
    if (!newStage.name.trim() || !newStage.code.trim()) {
      alert("⚠️ يرجى إدخال اسم المرحلة والكود");
      return;
    }
    dispatch(addStage(newStage))
      .unwrap()
      .then(() => {
        setShowAddModal(false);
        setNewStage(emptyForm);
        dispatch(fetchStageStats());
      })
      .catch((err) => alert("❌ فشلت الإضافة: " + err));
  };

  // ✅ تعديل
  const handleUpdateStage = () => {
    if (!currentStage || !editStage.name.trim()) {
      alert("⚠️ يرجى إدخال اسم المرحلة");
      return;
    }
    dispatch(
      updateStage({ documentId: currentStage.documentId, data: editStage }),
    )
      .unwrap()
      .then(() => {
        setShowEditModal(false);
        setCurrentStage(null);
        dispatch(fetchStageStats());
      })
      .catch((err) => alert("❌ فشل التعديل: " + err));
  };

  // ✅ حذف
  const handleConfirmDelete = () => {
    if (selectedId) {
      dispatch(deleteStage(selectedId))
        .unwrap()
        .then(() => {
          setShowDeleteModal(false);
          setSelectedId(null);
          dispatch(fetchStageStats());
        })
        .catch((err) => alert("❌ فشل الحذف: " + err));
    }
  };

  // التحميل والخطأ يظهران فقط عند الجلب الأول (حتى لا تختفي الصفحة عند فشل عملية)
  if (loading && stages.length === 0)
    return <div className="alert alert-info">جاري التحميل...</div>;
  if (error && stages.length === 0)
    return <div className="alert alert-danger">خطأ: {error}</div>;

  return (
    <div>
      {/* العنوان */}
      <div className="row mb-3">
        <div className="col-12">
          <h2>
            <i className="bi bi-mortarboard-fill me-2"></i>
            إدارة المراحل الدراسية
          </h2>
        </div>
      </div>

      {/* إحصائيات */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{stageStats.total}</h3>
              <p>إجمالي المراحل</p>
            </div>
            <div className="icon">
              <i className="bi bi-mortarboard-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{totalClasses}</h3>
              <p>إجمالي الصفوف الدراسية</p>
            </div>
            <div className="icon">
              <i className="bi bi-buildings-fill"></i>
            </div>
          </div>
        </div>
      </div>

      {/* الجدول */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة المراحل</h3>
          <div className="card-tools">
            <div className="d-flex justify-content-between">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddModal(true)}
              >
                <i className="bi bi-plus-lg me-1"></i>
                إضافة مرحلة جديدة
              </button>
              <input
                type="text"
                className="form-control w-50 me-1"
                placeholder="ابحث عن مرحلة..."
                value={searchStage}
                onChange={(e) => setSearchStage(e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="card-body">
          <table className="table table-bordered table-striped table-hover">
            <thead>
              <tr>
                <th>#</th>
                <th>اسم المرحلة</th>
                <th>الكود</th>
                <th>الوصف</th>
                <th>عدد الصفوف</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredStages.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center">
                    {searchStage
                      ? "لا توجد نتائج مطابقة للبحث 🔍"
                      : "لا توجد بيانات"}
                  </td>
                </tr>
              ) : (
                filteredStages.map((stage, index) => (
                  <tr key={stage.id}>
                    <td>{index + 1}</td>
                    <td>
                      <span className="badge bg-primary">{stage.name}</span>
                    </td>
                    <td>
                      <span className="badge bg-info">{stage.code}</span>
                    </td>
                    <td>{stage.description}</td>
                    <td>
                      <strong>{stage.class_rooms?.length || 0}</strong>
                    </td>
                    <td>
                      <Link
                        to={`/stages/${stage.documentId}`}
                        className="btn btn-sm btn-info me-1"
                        title="عرض الصفوف المرتبطة بالمرحلة"
                      >
                        <i className="bi bi-eye me-1"></i>
                        الصفوف
                      </Link>
                      <button
                        className="btn btn-sm btn-warning me-1"
                        onClick={() => {
                          setCurrentStage(stage);
                          setEditStage({
                            name: stage.name || "",
                            code: stage.code || "",
                            description: stage.description || "",
                          });
                          setShowEditModal(true);
                        }}
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          setSelectedId(stage.documentId);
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
      </div>

      {/* مودال الحذف */}
      {showDeleteModal && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          onClick={() => setShowDeleteModal(false)}
        >
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">تأكيد حذف المرحلة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowDeleteModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <p className="alert alert-danger mb-0">
                  هل أنت متأكد من حذف هذه المرحلة؟ لا يمكن التراجع عن هذا
                  الإجراء.
                </p>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowDeleteModal(false)}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleConfirmDelete}
                  disabled={loading}
                >
                  {loading ? "جاري الحذف..." : "نعم، احذف"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* مودال الإضافة */}
      {showAddModal && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          onClick={() => setShowAddModal(false)}
        >
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">إضافة مرحلة جديدة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم المرحلة</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newStage.name}
                    placeholder="مثال: المرحلة الابتدائية"
                    onChange={(e) =>
                      setNewStage({ ...newStage, name: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">الكود</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newStage.code}
                    placeholder="مثال: PRIMARY"
                    onChange={(e) =>
                      setNewStage({ ...newStage, code: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">الوصف</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={newStage.description}
                    placeholder="وصف مختصر للمرحلة"
                    onChange={(e) =>
                      setNewStage({ ...newStage, description: e.target.value })
                    }
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAddStage}
                  disabled={loading}
                >
                  {loading ? "جاري الإضافة..." : "حفظ"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* مودال التعديل */}
      {showEditModal && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          onClick={() => setShowEditModal(false)}
        >
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">تعديل المرحلة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowEditModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم المرحلة</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editStage.name}
                    onChange={(e) =>
                      setEditStage({ ...editStage, name: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">الكود</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editStage.code}
                    onChange={(e) =>
                      setEditStage({ ...editStage, code: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">الوصف</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={editStage.description}
                    onChange={(e) =>
                      setEditStage({
                        ...editStage,
                        description: e.target.value,
                      })
                    }
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleUpdateStage}
                  disabled={loading}
                >
                  {loading ? "جاري التعديل..." : "حفظ التعديل"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ملاحظة */}
      <div className="alert alert-info mt-3">
        <i className="bi bi-info-circle-fill me-2"></i>
        <strong>ملاحظة:</strong> كل مرحلة دراسية ترتبط بعدد من الصفوف. لا يمكن
        حذف مرحلة مرتبطة بصفوف دراسية (ON DELETE RESTRICT).
      </div>
    </div>
  );
}

export default EducationalStage;
