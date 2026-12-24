import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addGrade,
  deleteGrade,
  fetchGrades,
  updateGrade,
} from "../../features/grades/gradesSlics";

function Grades() {
  const dispatch = useDispatch();
  const { grades, loading, error } = useSelector((state) => state.grades);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [currentGrade, setCurrentGrade] = useState(null);
  const [editGrade, setEditGrade] = useState({
    name: "",
    grade_point: "",
    mark_from: "",
    mark_upto: "",
    comment: "",
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [newGrade, setNewGrade] = useState({
    name: "",
    grade_point: "",
    mark_from: "",
    mark_upto: "",
    comment: "",
  });
  const [searchGrade, setSearchGrade] = useState("");
  const filteredGrades = grades.filter((grade) =>
    (grade.name || "").toLowerCase().includes(searchGrade.toLowerCase())
  );
  useEffect(() => {
    dispatch(fetchGrades());
  }, [dispatch]);

  // ✅ دالة تأكيد الحذف
  const handleConfirmDelete = () => {
    if (selectedId) {
      dispatch(deleteGrade(selectedId))
        .unwrap()
        .then(() => {
          setShowDeleteModal(false);
          setSelectedId(null);
        })
        .catch((err) => {
          alert("❌ فشل الحذف: " + err);
        });
    }
  };

  // ✅ دالة التعديل - تُرسل جميع الحقول الآن
  const handleUpdateGrade = () => {
    if (!currentGrade || !editGrade.name.trim()) {
      alert("⚠️ يرجى إدخال اسم الدرجة بشكل صحيح");
      return;
    }
    dispatch(
      updateGrade({
        documentId: currentGrade.documentId,
        data: {
          name: editGrade.name,
          grade_point: Number(editGrade.grade_point) || 0,
          mark_from: Number(editGrade.mark_from) || 0,
          mark_upto: Number(editGrade.mark_upto) || 0,
          comment: editGrade.comment,
        },
      })
    )
      .unwrap()
      .then(() => {
        dispatch(fetchGrades());
        setShowEditModal(false);
        setCurrentGrade(null);
        setEditGrade({
          name: "",
          grade_point: "",
          mark_from: "",
          mark_upto: "",
          comment: "",
        });
      })
      .catch((err) => {
        alert("❌ فشل التعديل: " + err);
      });
  };

  // ✅ دالة الإضافة
  const handleAddGrade = () => {
    if (!newGrade.name.trim()) {
      alert("⚠️ يرجى إدخال اسم الدرجة");
      return;
    }
    dispatch(
      addGrade({
        name: newGrade.name,
        grade_point: Number(newGrade.grade_point) || 0,
        mark_from: Number(newGrade.mark_from) || 0,
        mark_upto: Number(newGrade.mark_upto) || 0,
        comment: newGrade.comment,
      })
    )
      .unwrap()
      .then(() => {
        setShowAddModal(false);
        setNewGrade({
          name: "",
          grade_point: "",
          mark_from: "",
          mark_upto: "",
          comment: "",
        });
      })
      .catch((err) => {
        alert("❌ فشلت الإضافة: " + err);
      });
  };

  // ✅ التحميل يظهر فقط عند الجلب الأول
  if (loading && grades.length === 0)
    return <div className="alert alert-info">جاري التحميل...</div>;
  if (error) return <div className="alert alert-danger">خطأ: {error}</div>;

  return (
    <div>
      <div className="row mb-3">
        <div className="col-12">
          <h2>
            <i className="bi bi-award-fill me-2"></i>
            إدارة الدرجات
          </h2>
        </div>
      </div>

      {/* إحصائيات ديناميكية */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{grades.length}</h3>
              <p>إجمالي الدرجات</p>
            </div>
            <div className="icon">
              <i className="bi bi-award-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>
                {grades.length > 0
                  ? Math.max(...grades.map((g) => g.grade_point)).toFixed(2)
                  : "0.00"}
              </h3>
              <p>أعلى نقطة</p>
            </div>
            <div className="icon">
              <i className="bi bi-star-fill"></i>
            </div>
          </div>
        </div>
      </div>

      {/* جدول الدرجات */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة الدرجات</h3>
          <div className="card-tools">
            <div className="d-flex justify-content-between">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddModal(true)}
              >
                <i className="bi bi-plus-lg me-1"></i>
                إضافة درجة جديدة
              </button>
              <input
                type="text"
                className="form-control w-50 me-1"
                placeholder="ابحث عن الدرجة"
                value={searchGrade}
                onChange={(e) => {
                  setSearchGrade(e.target.value);
                }}
              />
            </div>
          </div>
        </div>
        <div className="card-body">
          <table className="table table-bordered table-striped table-hover">
            <thead>
              <tr>
                <th>#</th>
                <th>اسم الدرجة</th>
                <th>النقطة (Grade Point)</th>
                <th>من (Mark From)</th>
                <th>إلى (Mark Upto)</th>
                <th>التعليق</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredGrades.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    {searchGrade
                      ? "لا توجد نتائج مطابقة للبحث 🔍"
                      : "لا توجد بيانات"}
                  </td>
                </tr>
              ) : (
                filteredGrades.map((grade, index) => (
                  <tr key={grade.id}>
                    <td>{index + 1}</td>
                    <td>
                      <span className="badge bg-success">{grade.name}</span>
                    </td>
                    <td>
                      <strong>{grade.grade_point}</strong>
                    </td>
                    <td>{grade.mark_from}</td>
                    <td>{grade.mark_upto}</td>
                    <td>{grade.comment}</td>
                    <td>
                      <button className="btn btn-sm btn-info me-1">
                        <i className="bi bi-eye"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-warning me-1"
                        onClick={() => {
                          setCurrentGrade(grade);
                          setEditGrade({
                            name: grade.name || "",
                            grade_point: grade.grade_point ?? "",
                            mark_from: grade.mark_from ?? "",
                            mark_upto: grade.mark_upto ?? "",
                            comment: grade.comment || "",
                          });
                          setShowEditModal(true);
                        }}
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          setShowDeleteModal(false);
                          setShowDeleteModal(true);
                          setSelectedId(grade.documentId);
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
                <h5 className="modal-title">تأكيد حذف الدرجة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowDeleteModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <p className="alert alert-danger mb-0">
                  هل أنت متأكد من حذف هذه الدرجة؟ لا يمكن التراجع عن هذا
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

      {/* مودال التعديل - نموذج كامل الآن */}
      {showEditModal && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          onClick={() => setShowEditModal(false)}
        >
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">تعديل الدرجة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowEditModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم الدرجة</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editGrade.name}
                    onChange={(e) =>
                      setEditGrade({ ...editGrade, name: e.target.value })
                    }
                  />
                </div>
                <div className="row">
                  <div className="col-4 mb-2">
                    <label className="form-label">النقطة</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={editGrade.grade_point}
                      onChange={(e) =>
                        setEditGrade({
                          ...editGrade,
                          grade_point: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-4 mb-2">
                    <label className="form-label">من</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editGrade.mark_from}
                      onChange={(e) =>
                        setEditGrade({
                          ...editGrade,
                          mark_from: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-4 mb-2">
                    <label className="form-label">إلى</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editGrade.mark_upto}
                      onChange={(e) =>
                        setEditGrade({
                          ...editGrade,
                          mark_upto: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="form-label">التعليق</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editGrade.comment}
                    onChange={(e) =>
                      setEditGrade({ ...editGrade, comment: e.target.value })
                    }
                  />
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
                  onClick={handleUpdateGrade}
                  disabled={loading}
                >
                  {loading ? "جاري التعديل..." : "حفظ التعديل"}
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
                <h5 className="modal-title">إضافة درجة جديدة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم الدرجة</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newGrade.name}
                    placeholder="مثال: ممتاز"
                    onChange={(e) =>
                      setNewGrade({ ...newGrade, name: e.target.value })
                    }
                  />
                </div>
                <div className="row">
                  <div className="col-4 mb-2">
                    <label className="form-label">النقطة</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={newGrade.grade_point}
                      placeholder="5.0"
                      onChange={(e) =>
                        setNewGrade({
                          ...newGrade,
                          grade_point: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-4 mb-2">
                    <label className="form-label">من</label>
                    <input
                      type="number"
                      className="form-control"
                      value={newGrade.mark_from}
                      placeholder="95"
                      onChange={(e) =>
                        setNewGrade({ ...newGrade, mark_from: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-4 mb-2">
                    <label className="form-label">إلى</label>
                    <input
                      type="number"
                      className="form-control"
                      value={newGrade.mark_upto}
                      placeholder="100"
                      onChange={(e) =>
                        setNewGrade({ ...newGrade, mark_upto: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="form-label">التعليق</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newGrade.comment}
                    placeholder="وصف قصير للدرجة"
                    onChange={(e) =>
                      setNewGrade({ ...newGrade, comment: e.target.value })
                    }
                  />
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
                  onClick={handleAddGrade}
                  disabled={loading}
                >
                  {loading ? "جاري الإضافة..." : "حفظ"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Grades;
