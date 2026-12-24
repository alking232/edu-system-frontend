import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchClassRooms,
  deleteClassroom,
  addClassroom,
  updateClassroom,
} from "../../../features/classrooms/classroomsSlice";
import { fetchStages } from "../../../features/stages/stagesSlice";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
function Classrooms() {
  const dispatch = useDispatch();
  const { classrooms, loading, error } = useSelector(
    (state) => state.classrooms,
  );
  const { stages } = useSelector((state) => state.stages);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentClassroom, setCurrentClassroom] = useState(null);

  const emptyForm = { name: "", name_numeric: "", educational_stage: "" };
  const [newClass, setNewClass] = useState(emptyForm);
  const [editClass, setEditClass] = useState(emptyForm);
  const [searchClassroom, setSearchClassroom] = useState("");

  useEffect(() => {
    dispatch(fetchClassRooms());
    dispatch(fetchStages());
  }, [dispatch]);

  const filteredClassrooms = (
    Array.isArray(classrooms) ? classrooms : []
  ).filter((classroom) =>
    (classroom.name || "")
      .toLowerCase()
      .includes(searchClassroom.toLowerCase()),
  );

  // ✅ حذف
  const handleConfirmDelete = () => {
    if (selectedId) {
      dispatch(deleteClassroom(selectedId))
        .unwrap()
        .then(() => {
          toast.success("تم حذف الصف");
          setShowDeleteModal(false);
          setSelectedId(null);
        })
        .catch((err) => toast.error("❌ فشل الحذف: " + err));
    }
  };

  // ✅ إضافة
  const handleAddClassroom = () => {
    if (!newClass.name.trim() || !newClass.name_numeric.trim()) {
      toast.error("⚠️ يرجى إدخال اسم الصف والرمز الرقمي");
      return;
    }
    const payload = {
      name: newClass.name,
      name_numeric: newClass.name_numeric,
      ...(newClass.educational_stage && {
        educational_stage: newClass.educational_stage,
      }),
    };
    dispatch(addClassroom(payload))
      .unwrap()
      .then(() => {
        toast.success("تمت إضافة الصف بنجاح ✅");
        setShowAddModal(false);
        setNewClass(emptyForm);
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  // ✅ تعديل
  const handleUpdateClassroom = () => {
    if (!currentClassroom || !editClass.name.trim()) {
      toast.error("⚠️ يرجى إدخال اسم الصف");
      return;
    }
    const payload = {
      name: editClass.name,
      name_numeric: editClass.name_numeric,
      ...(editClass.educational_stage && {
        educational_stage: editClass.educational_stage,
      }),
    };
    dispatch(
      updateClassroom({
        documentId: currentClassroom.documentId,
        data: payload,
      }),
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل معلومات الصف بنجاح");
        setShowEditModal(false);
        setCurrentClassroom(null);
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  if (loading && classrooms.length === 0)
    return <div className="alert alert-info">جاري التحميل...</div>;
  if (error && classrooms.length === 0)
    return <div className="alert alert-danger">خطأ: {error}</div>;

  return (
    <div>
      <div className="row mb-3">
        <div className="col-12">
          <h2>
            <i className="bi bi-door-open-fill me-2"></i>
            إدارة الصفوف الدراسية
          </h2>
        </div>
      </div>

      {/* إحصائيات */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{classrooms.length}</h3>
              <p>إجمالي الصفوف</p>
            </div>
            <div className="icon">
              <i className="bi bi-door-open-fill"></i>
            </div>
          </div>
        </div>
      </div>

      {/* الجدول */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة الصفوف</h3>
          <div className="card-tools d-flex justify-content-between">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setShowAddModal(true)}
            >
              <i className="bi bi-plus-lg me-1"></i>
              إضافة صف جديد
            </button>
            <input
              type="text"
              className="form-control w-50 me-1"
              placeholder="ابحث عن الصف"
              value={searchClassroom}
              onChange={(e) => setSearchClassroom(e.target.value)}
            />
          </div>
        </div>
        <div className="card-body">
          <table className="table table-bordered table-striped table-hover">
            <thead>
              <tr>
                <th>#</th>
                <th>اسم الصف</th>
                <th>الرمز الرقمي</th>
                <th>المرحلة</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredClassrooms.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center">
                    {searchClassroom
                      ? "لا توجد نتائج مطابقة للبحث 🔍"
                      : "لا توجد بيانات"}
                  </td>
                </tr>
              ) : (
                filteredClassrooms.map((classroom, index) => (
                  <tr key={classroom.id}>
                    <td>{index + 1}</td>
                    <td>
                      <span className="badge bg-success">{classroom.name}</span>
                    </td>
                    <td>
                      <strong>{classroom.name_numeric}</strong>
                    </td>
                    <td>{classroom.educational_stage?.name || "غير محدد"}</td>
                    <td>
                      <Link
                        to={`/classrooms/${classroom.documentId}`}
                        className="btn btn-info"
                      >
                        <i className="bi bi-eye"></i>
                        الأقسام
                      </Link>
                      <button
                        className="btn btn-sm btn-warning me-1"
                        onClick={() => {
                          setCurrentClassroom(classroom);
                          setEditClass({
                            name: classroom.name || "",
                            name_numeric: classroom.name_numeric || "",
                            educational_stage:
                              classroom.educational_stage?.documentId || "",
                          });
                          setShowEditModal(true);
                        }}
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          setSelectedId(classroom.documentId);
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

          {/* مودال الحذف */}
          {showDeleteModal && (
            <div
              className="modal fade show d-block"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={() => setShowDeleteModal(false)}
            >
              <div
                className="modal-dialog"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">تأكيد حذف الصف</h5>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => setShowDeleteModal(false)}
                    ></button>
                  </div>
                  <div className="modal-body">
                    <p className="alert alert-danger mb-0">
                      هل أنت متأكد من حذف هذا الصف؟ لا يمكن التراجع عن هذا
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
              <div
                className="modal-dialog"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">إضافة صف جديد</h5>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => setShowAddModal(false)}
                    ></button>
                  </div>
                  <div className="modal-body">
                    <div className="mb-2">
                      <label className="form-label">اسم الصف</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newClass.name}
                        placeholder="مثال: الصف الأول الابتدائي"
                        onChange={(e) =>
                          setNewClass({ ...newClass, name: e.target.value })
                        }
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label">الرمز الرقمي</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newClass.name_numeric}
                        placeholder="مثال: 1"
                        onChange={(e) =>
                          setNewClass({
                            ...newClass,
                            name_numeric: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label">المرحلة الدراسية</label>
                      <select
                        className="form-select"
                        value={newClass.educational_stage}
                        onChange={(e) =>
                          setNewClass({
                            ...newClass,
                            educational_stage: e.target.value,
                          })
                        }
                      >
                        <option value="">-- اختر المرحلة --</option>
                        {stages.map((stage) => (
                          <option
                            key={stage.documentId}
                            value={stage.documentId}
                          >
                            {stage.name}
                          </option>
                        ))}
                      </select>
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
                      onClick={handleAddClassroom}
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
              <div
                className="modal-dialog"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">تعديل الصف</h5>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={() => setShowEditModal(false)}
                    ></button>
                  </div>
                  <div className="modal-body">
                    <div className="mb-2">
                      <label className="form-label">اسم الصف</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editClass.name}
                        onChange={(e) =>
                          setEditClass({ ...editClass, name: e.target.value })
                        }
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label">الرمز الرقمي</label>
                      <input
                        type="text"
                        className="form-control"
                        value={editClass.name_numeric}
                        onChange={(e) =>
                          setEditClass({
                            ...editClass,
                            name_numeric: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label">المرحلة الدراسية</label>
                      <select
                        className="form-select"
                        value={editClass.educational_stage}
                        onChange={(e) =>
                          setEditClass({
                            ...editClass,
                            educational_stage: e.target.value,
                          })
                        }
                      >
                        <option value="">-- بدون مرحلة --</option>
                        {stages.map((stage) => (
                          <option
                            key={stage.documentId}
                            value={stage.documentId}
                          >
                            {stage.name}
                          </option>
                        ))}
                      </select>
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
                      onClick={handleUpdateClassroom}
                      disabled={loading}
                    >
                      {loading ? "جاري التعديل..." : "حفظ التعديل"}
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

export default Classrooms;
