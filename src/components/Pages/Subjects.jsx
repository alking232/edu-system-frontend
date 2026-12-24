import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchSubjects,
  addSubject,
  updateSubject,
  deleteSubject,
} from "../../features/subjects/subjectsSlice";
import { fetchStages } from "../../features/stages/stagesSlice";
import toast from "react-hot-toast";

function Subjects() {
  const dispatch = useDispatch();
  const { subjects, loading, error } = useSelector((state) => state.subjects);
  const { stages } = useSelector((state) => state.stages);

  const [searchSubject, setSearchSubject] = useState("");
  const [stageFilter, setStageFilter] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [currentSubject, setCurrentSubject] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const emptyForm = { name: "", code: "", description: "", stages: [] };
  const [newSubject, setNewSubject] = useState(emptyForm);
  const [editSubject, setEditSubject] = useState(emptyForm);

  useEffect(() => {
    dispatch(fetchSubjects());
    dispatch(fetchStages());
  }, [dispatch]);

  // ✅ فلترة: بحث + مرحلة
  const filteredSubjects = (Array.isArray(subjects) ? subjects : []).filter(
    (subject) => {
      const matchSearch = (subject.name || "")
        .toLowerCase()
        .includes(searchSubject.toLowerCase());
      const matchStage =
        !stageFilter ||
        (subject.stages || []).some((s) => s.documentId === stageFilter);
      return matchSearch && matchStage;
    }
  );

  // ✅ عدد المدرسين الفريدين المرتبطين بالمواد
  const uniqueTeachers = new Set();
  (Array.isArray(subjects) ? subjects : []).forEach((s) =>
    (s.teachers || []).forEach((t) => uniqueTeachers.add(t.documentId))
  );

  // ✅ بناء الطرد — بدون teacher (الحقل لم يعد موجوداً)
  const buildPayload = (form) => ({
    name: form.name,
    code: form.code,
    description: form.description,
    stages: form.stages,
  });

  // ✅ إضافة
  const handleAddSubject = () => {
    if (!newSubject.name.trim()) {
      toast.error("⚠️ يرجى إدخال اسم المادة");
      return;
    }
    dispatch(addSubject(buildPayload(newSubject)))
      .unwrap()
      .then(() => {
        toast.success("تمت إضافة المادة بنجاح ✅");
        setShowAddModal(false);
        setNewSubject(emptyForm);
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  // ✅ تعديل
  const handleUpdateSubject = () => {
    if (!currentSubject || !editSubject.name.trim()) {
      toast.error("⚠️ يرجى إدخال اسم المادة");
      return;
    }
    dispatch(
      updateSubject({
        documentId: currentSubject.documentId,
        data: buildPayload(editSubject),
      })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل المادة بنجاح ✅");
        setShowEditModal(false);
        setCurrentSubject(null);
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  // ✅ حذف
  const handleConfirmDelete = () => {
    if (selectedId) {
      dispatch(deleteSubject(selectedId))
        .unwrap()
        .then(() => {
          toast.success("تم حذف المادة");
          setShowDeleteModal(false);
          setSelectedId(null);
        })
        .catch((err) => toast.error("❌ فشل الحذف: " + err));
    }
  };

  // ✅ تبديل اختيار مرحلة
  const toggleStage = (form, setForm, stageDocId) => {
    const current = form.stages || [];
    const updated = current.includes(stageDocId)
      ? current.filter((id) => id !== stageDocId)
      : [...current, stageDocId];
    setForm({ ...form, stages: updated });
  };

  if (loading && subjects.length === 0)
    return <div className="alert alert-info">جاري التحميل...</div>;
  if (error && subjects.length === 0)
    return <div className="alert alert-danger">خطأ: {error}</div>;

  return (
    <div>
      <div className="row mb-3">
        <div className="col-12">
          <h2>
            <i className="bi bi-book-fill me-2"></i>
            إدارة المواد الدراسية
          </h2>
        </div>
      </div>

      {/* إحصائيات */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{subjects.length}</h3>
              <p>إجمالي المواد</p>
            </div>
            <div className="icon">
              <i className="bi bi-book-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{uniqueTeachers.size}</h3>
              <p>مدرسون مرتبطون بالمواد</p>
            </div>
            <div className="icon">
              <i className="bi bi-person-check-fill"></i>
            </div>
          </div>
        </div>
      </div>

      {/* الجدول */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة المواد</h3>
          <div className="card-tools d-flex justify-content-between">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setShowAddModal(true)}
            >
              <i className="bi bi-plus-lg me-1"></i>
              إضافة مادة جديدة
            </button>
            <input
              type="text"
              className="form-control w-25 me-1"
              placeholder="ابحث عن مادة..."
              value={searchSubject}
              onChange={(e) => setSearchSubject(e.target.value)}
            />
          </div>
        </div>

        {/* فلتر المرحلة */}
        <div className="card-body pb-0">
          <div className="row mb-3">
            <div className="col-md-6">
              <label className="form-label">فلترة حسب المرحلة</label>
              <select
                className="form-select"
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
              >
                <option value="">-- كل المراحل --</option>
                {stages.map((stage) => (
                  <option key={stage.documentId} value={stage.documentId}>
                    {stage.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card-body">
          <table className="table table-bordered table-striped table-hover">
            <thead>
              <tr>
                <th>#</th>
                <th>المادة</th>
                <th>الرمز</th>
                <th>الوصف</th>
                <th>المراحل</th>
                <th>المدرسون</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubjects.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    {searchSubject || stageFilter
                      ? "لا توجد نتائج مطابقة 🔍"
                      : "لا توجد بيانات"}
                  </td>
                </tr>
              ) : (
                filteredSubjects.map((subject, index) => (
                  <tr key={subject.id}>
                    <td>{index + 1}</td>
                    <td>
                      <span className="badge bg-primary">{subject.name}</span>
                    </td>
                    <td><strong>{subject.code || "-"}</strong></td>
                    <td>{subject.description || "-"}</td>
                    <td>
                      {(subject.stages || []).length > 0 ? (
                        (subject.stages || []).map((s) => (
                          <span key={s.documentId} className="badge bg-info me-1">
                            {s.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    {/* ✅ عمود المدرسين من علاقة teachers */}
                    <td>
                      {(subject.teachers || []).length > 0 ? (
                        <>
                          {(subject.teachers || [])
                            .slice(0, 3)
                            .map((t) => (
                              <span
                                key={t.documentId}
                                className="badge bg-success me-1 mb-1"
                              >
                                {t.name}
                              </span>
                            ))}
                          {(subject.teachers || []).length > 3 && (
                            <span
                              className="badge bg-secondary mb-1"
                              style={{ cursor: "pointer" }}
                              title={(subject.teachers || [])
                                .map((t) => t.name)
                                .join("، ")}
                            >
                              +{(subject.teachers || []).length - 3}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="badge bg-warning text-dark">
                          بدون مدرسين
                        </span>
                      )}
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-warning me-1"
                        onClick={() => {
                          setCurrentSubject(subject);
                          setEditSubject({
                            name: subject.name || "",
                            code: subject.code || "",
                            description: subject.description || "",
                            stages: (subject.stages || []).map(
                              (s) => s.documentId
                            ),
                          });
                          setShowEditModal(true);
                        }}
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          setSelectedId(subject.documentId);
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
                <h5 className="modal-title">تأكيد حذف المادة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowDeleteModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <p className="alert alert-danger mb-0">
                  هل أنت متأكد من حذف هذه المادة؟ لا يمكن التراجع.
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
                <h5 className="modal-title">إضافة مادة جديدة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم المادة</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newSubject.name}
                    placeholder="مثال: الرياضيات"
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, name: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">الرمز</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newSubject.code}
                    placeholder="مثال: MATH"
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, code: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">الوصف</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={newSubject.description}
                    placeholder="وصف مختصر للمادة"
                    onChange={(e) =>
                      setNewSubject({ ...newSubject, description: e.target.value })
                    }
                  ></textarea>
                </div>
                <div className="mb-2">
                  <label className="form-label">المراحل (اختر أكثر من واحدة)</label>
                  <div
                    className="border rounded p-2"
                    style={{ maxHeight: "150px", overflowY: "auto" }}
                  >
                    {stages.map((stage) => (
                      <div key={stage.documentId} className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id={`add-stage-${stage.documentId}`}
                          checked={newSubject.stages.includes(stage.documentId)}
                          onChange={() =>
                            toggleStage(newSubject, setNewSubject, stage.documentId)
                          }
                        />
                        <label
                          className="form-check-label"
                          htmlFor={`add-stage-${stage.documentId}`}
                        >
                          {stage.name}
                        </label>
                      </div>
                    ))}
                  </div>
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
                  onClick={handleAddSubject}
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
                <h5 className="modal-title">تعديل المادة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowEditModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم المادة</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editSubject.name}
                    onChange={(e) =>
                      setEditSubject({ ...editSubject, name: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">الرمز</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editSubject.code}
                    onChange={(e) =>
                      setEditSubject({ ...editSubject, code: e.target.value })
                    }
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">الوصف</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    value={editSubject.description}
                    onChange={(e) =>
                      setEditSubject({ ...editSubject, description: e.target.value })
                    }
                  ></textarea>
                </div>
                <div className="mb-2">
                  <label className="form-label">المراحل (اختر أكثر من واحدة)</label>
                  <div
                    className="border rounded p-2"
                    style={{ maxHeight: "150px", overflowY: "auto" }}
                  >
                    {stages.map((stage) => (
                      <div key={stage.documentId} className="form-check">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          id={`edit-stage-${stage.documentId}`}
                          checked={editSubject.stages.includes(stage.documentId)}
                          onChange={() =>
                            toggleStage(editSubject, setEditSubject, stage.documentId)
                          }
                        />
                        <label
                          className="form-check-label"
                          htmlFor={`edit-stage-${stage.documentId}`}
                        >
                          {stage.name}
                        </label>
                      </div>
                    ))}
                  </div>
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
                  onClick={handleUpdateSubject}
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
  );
}

export default Subjects;