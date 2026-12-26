import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  fetchSections,
  fetchSectionStats,
  addSection,
  updateSection,
  deleteSection,
} from "../../../features/sections/sectionsSlice";
import { fetchClassRooms } from "../../../features/classrooms/classroomsSlice";
import { fetchStages } from "../../../features/stages/stagesSlice";
import { fetchTeachers } from "../../../features/teachers/teachersSlice";
import toast from "react-hot-toast";

function Sections() {
  const dispatch = useDispatch();
  const { sections, loading, error } = useSelector((state) => state.sections);
  const { classrooms } = useSelector((state) => state.classrooms);
  const { stages } = useSelector((state) => state.stages);
  const { teachers } = useSelector((state) => state.teachers);

  const [searchSection, setSearchSection] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
const [sectionFilter, setSectionFilter] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [currentSection, setCurrentSection] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  // ✅ teachers مصفوفة (manyToMany) بدل معلم واحد
  const emptyForm = {
    name: "",
    code: "",
    capacity: "",
    class_room: "",
    teachers: [],
  };
  const [newSection, setNewSection] = useState(emptyForm);
  const [editSection, setEditSection] = useState(emptyForm);

  useEffect(() => {
    dispatch(fetchSections());
    dispatch(fetchClassRooms());
    dispatch(fetchStages());
    dispatch(fetchTeachers());
    dispatch(fetchSectionStats());
  }, [dispatch]);

  const classesByStage = stageFilter
    ? classrooms.filter((c) => c.educational_stage?.documentId === stageFilter)
    : classrooms;

  const filteredSections = (Array.isArray(sections) ? sections : []).filter(
    (section) => {
      const matchSearch = (section.name || "")
        .toLowerCase()
        .includes(searchSection.toLowerCase());
      const matchStage =
        !stageFilter ||
        section.class_room?.educational_stage?.documentId === stageFilter;
      const matchClass =
        !classFilter || section.class_room?.documentId === classFilter;
      const matchSection =
        !sectionFilter || section.documentId === sectionFilter;
      return matchSearch && matchStage && matchClass && matchSection;
    }
  );

  // ===== الإحصائيات: من كامل الجدول لا من القائمة المسقوفة =====
  const { stats: sectionStats } = useSelector((s) => s.sections);
  const totalCapacity = sectionStats.totalCapacity;

  // ✅ بناء الطرد — يرسل مصفوفة المعلمين كاملة (لا يحذف البقية)
  const buildPayload = (form) => ({
    name: form.name,
    code: form.code,
    ...(form.capacity !== "" && { capacity: Number(form.capacity) }),
    ...(form.class_room && { class_room: form.class_room }),
    // نرسل المصفوفة دائماً (فارغة = إزالة كل المعلمين)
    teachers: form.teachers,
  });

  const handleAddSection = () => {
    if (!newSection.name.trim() || !newSection.class_room) {
      toast.error("⚠️ يرجى إدخال اسم الشعبة واختيار الصف");
      return;
    }
    dispatch(addSection(buildPayload(newSection)))
      .unwrap()
      .then(() => {
        toast.success("تمت إضافة الشعبة بنجاح ✅");
        dispatch(fetchSectionStats());
        setShowAddModal(false);
        setNewSection(emptyForm);
      })
      .catch((err) => toast.error("❌ فشلت الإضافة: " + err));
  };

  const handleUpdateSection = () => {
    if (!currentSection || !editSection.name.trim()) {
      toast.error("⚠️ يرجى إدخال اسم الشعبة");
      return;
    }
    dispatch(
      updateSection({
        documentId: currentSection.documentId,
        data: buildPayload(editSection),
      })
    )
      .unwrap()
      .then(() => {
        toast.success("تم تعديل الشعبة بنجاح");
        dispatch(fetchSectionStats());
        setShowEditModal(false);
        setCurrentSection(null);
      })
      .catch((err) => toast.error("❌ فشل التعديل: " + err));
  };

  const handleConfirmDelete = () => {
    if (selectedId) {
      dispatch(deleteSection(selectedId))
        .unwrap()
        .then(() => {
          toast.success("تم حذف الشعبة");
          dispatch(fetchSectionStats());
          setShowDeleteModal(false);
          setSelectedId(null);
        })
        .catch((err) => toast.error("❌ فشل الحذف: " + err));
    }
  };

  // ✅ تبديل اختيار معلم
  const toggleTeacher = (setter, docId) => {
    setter((prev) => ({
      ...prev,
      teachers: prev.teachers.includes(docId)
        ? prev.teachers.filter((id) => id !== docId)
        : [...prev.teachers, docId],
    }));
  };

  // ===== حقل اختيار المعلمين المتعدد (مشترك بين الإضافة والتعديل) =====
  const renderTeachersField = (form, setter) => (
    <div className="mb-2">
      <label className="form-label">المعلمون ({form.teachers.length})</label>
      <div
        className="d-flex flex-wrap gap-2 border rounded p-2"
        style={{ maxHeight: 140, overflowY: "auto" }}
      >
        {(teachers || []).map((t) => {
          const selected = form.teachers.includes(t.documentId);
          return (
            <button
              key={t.documentId}
              type="button"
              className={`btn btn-sm ${selected ? "btn-success" : "btn-outline-secondary"}`}
              onClick={() => toggleTeacher(setter, t.documentId)}
            >
              {t.name}
            </button>
          );
        })}
        {(!teachers || teachers.length === 0) && (
          <small className="text-muted">لا يوجد معلمون — أضفهم من صفحة المعلمين</small>
        )}
      </div>
    </div>
  );

  if (loading && sections.length === 0)
    return <div className="alert alert-info">جاري التحميل...</div>;
  if (error && sections.length === 0)
    return <div className="alert alert-danger">خطأ: {error}</div>;

  return (
    <div>
      <div className="row mb-3">
        <div className="col-12">
          <h2>
            <i className="bi bi-diagram-3-fill me-2"></i>
            إدارة الشعب الدراسية
          </h2>
        </div>
      </div>

      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{sectionStats.total}</h3>
              <p>إجمالي الشعب</p>
            </div>
            <div className="icon">
              <i className="bi bi-diagram-3-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{totalCapacity}</h3>
              <p>السعة الاستيعابية الكلية</p>
            </div>
            <div className="icon">
              <i className="bi bi-people-fill"></i>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">قائمة الشعب</h3>
          <div className="card-tools d-flex justify-content-between">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setNewSection(emptyForm);
                setShowAddModal(true);
              }}
            >
              <i className="bi bi-plus-lg me-1"></i>
              إضافة شعبة جديدة
            </button>
            <input
              type="text"
              className="form-control w-25 me-1"
              placeholder="ابحث عن شعبة..."
              value={searchSection}
              onChange={(e) => setSearchSection(e.target.value)}
            />
          </div>
        </div>

        <div className="card-body pb-0">
<div className="row mb-3">
  <div className="col-md-4">
    <label className="form-label">فلترة حسب المرحلة</label>
    <select
      className="form-select"
      value={stageFilter}
      onChange={(e) => {
        setStageFilter(e.target.value);
        setClassFilter("");
        setSectionFilter("");
      }}
    >
      <option value="">-- كل المراحل --</option>
      {stages.map((stage) => (
        <option key={stage.documentId} value={stage.documentId}>
          {stage.name}
        </option>
      ))}
    </select>
  </div>
  <div className="col-md-4">
    <label className="form-label">فلترة حسب الصف</label>
    <select
      className="form-select"
      value={classFilter}
      onChange={(e) => {
        setClassFilter(e.target.value);
        setSectionFilter("");
      }}
    >
      <option value="">-- كل الصفوف --</option>
      {classesByStage.map((c) => (
        <option key={c.documentId} value={c.documentId}>
          {c.name}
        </option>
      ))}
    </select>
  </div>
  <div className="col-md-4">
    <label className="form-label">فلترة حسب الشعبة</label>
    <select
      className="form-select"
      value={sectionFilter}
      onChange={(e) => setSectionFilter(e.target.value)}
    >
      <option value="">-- كل الشعب --</option>
      {(Array.isArray(sections) ? sections : [])
        .filter(
          (s) =>
            (!stageFilter ||
              s.class_room?.educational_stage?.documentId === stageFilter) &&
            (!classFilter || s.class_room?.documentId === classFilter)
        )
        .map((s) => (
          <option key={s.documentId} value={s.documentId}>
            {s.name}
            {s.class_room?.name ? ` / ${s.class_room.name}` : ""}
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
                <th>الشعبة</th>
                <th>الرمز</th>
                <th>الصف</th>
                <th>المرحلة</th>
                <th>السعة</th>
                <th>المعلمون</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredSections.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center">
{searchSection || stageFilter || classFilter || sectionFilter
  ? "لا توجد نتائج مطابقة 🔍"
  : "لا توجد بيانات"}
                  </td>
                </tr>
              ) : (
                filteredSections.map((section, index) => (
                  <tr key={section.documentId}>
                    <td>{index + 1}</td>
                    <td>
                      <span className="badge bg-primary">{section.name}</span>
                    </td>
                    <td>
                      <strong>{section.code}</strong>
                    </td>
                    <td>{section.class_room?.name || "غير محدد"}</td>
                    <td>
                      {section.class_room?.educational_stage?.name ||
                        "غير محدد"}
                    </td>
                    <td>{section.capacity || "-"}</td>
                    <td>
                      {section.teachers?.length ? (
                        section.teachers.map((t) => (
                          <span
                            key={t.documentId}
                            className="badge bg-success me-1 mb-1"
                          >
                            {t.name}
                          </span>
                        ))
                      ) : (
                        <span className="badge bg-warning text-dark">
                          بدون معلم
                        </span>
                      )}
                    </td>
                    <td>
                      <Link
                        to={`/sections/${section.documentId}`}
                        className="btn btn-sm btn-info me-1"
                        title="عرض تفاصيل الشعبة والطلاب"
                      >
                        <i className="bi bi-people-fill me-1"></i>
                        الطلاب
                      </Link>
                      <button
                        className="btn btn-sm btn-warning me-1"
                        onClick={() => {
                          setCurrentSection(section);
                          setEditSection({
                            name: section.name || "",
                            code: section.code || "",
                            capacity: section.capacity ?? "",
                            class_room: section.class_room?.documentId || "",
                            // ✅ تحميل كل المعلمين المرتبطين
                            teachers: (section.teachers || []).map(
                              (t) => t.documentId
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
                          setSelectedId(section.documentId);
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
                <h5 className="modal-title">تأكيد حذف الشعبة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowDeleteModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <p className="alert alert-danger mb-0">
                  هل أنت متأكد من حذف هذه الشعبة؟ لا يمكن التراجع عن هذا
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
          <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">إضافة شعبة جديدة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAddModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم الشعبة</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newSection.name}
                    placeholder="مثال: الشعبة أ"
                    onChange={(e) =>
                      setNewSection({ ...newSection, name: e.target.value })
                    }
                  />
                </div>
                <div className="row">
                  <div className="col-6 mb-2">
                    <label className="form-label">الرمز</label>
                    <input
                      type="text"
                      className="form-control"
                      value={newSection.code}
                      placeholder="مثال: 1A"
                      onChange={(e) =>
                        setNewSection({ ...newSection, code: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-6 mb-2">
                    <label className="form-label">السعة</label>
                    <input
                      type="number"
                      className="form-control"
                      value={newSection.capacity}
                      placeholder="30"
                      onChange={(e) =>
                        setNewSection({
                          ...newSection,
                          capacity: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="form-label">الصف الدراسي</label>
                  <select
                    className="form-select"
                    value={newSection.class_room}
                    onChange={(e) =>
                      setNewSection({
                        ...newSection,
                        class_room: e.target.value,
                      })
                    }
                  >
                    <option value="">-- اختر الصف --</option>
                    {stages.map((stage) => (
                      <optgroup key={stage.documentId} label={stage.name}>
                        {classrooms
                          .filter(
                            (c) =>
                              c.educational_stage?.documentId ===
                              stage.documentId
                          )
                          .map((c) => (
                            <option key={c.documentId} value={c.documentId}>
                              {c.name}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                {renderTeachersField(newSection, setNewSection)}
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
                  onClick={handleAddSection}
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
          <div className="modal-dialog modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">تعديل الشعبة</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowEditModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="mb-2">
                  <label className="form-label">اسم الشعبة</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editSection.name}
                    onChange={(e) =>
                      setEditSection({ ...editSection, name: e.target.value })
                    }
                  />
                </div>
                <div className="row">
                  <div className="col-6 mb-2">
                    <label className="form-label">الرمز</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editSection.code}
                      onChange={(e) =>
                        setEditSection({ ...editSection, code: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-6 mb-2">
                    <label className="form-label">السعة</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editSection.capacity}
                      onChange={(e) =>
                        setEditSection({
                          ...editSection,
                          capacity: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div className="mb-2">
                  <label className="form-label">الصف الدراسي</label>
                  <select
                    className="form-select"
                    value={editSection.class_room}
                    onChange={(e) =>
                      setEditSection({
                        ...editSection,
                        class_room: e.target.value,
                      })
                    }
                  >
                    <option value="">-- بدون صف --</option>
                    {stages.map((stage) => (
                      <optgroup key={stage.documentId} label={stage.name}>
                        {classrooms
                          .filter(
                            (c) =>
                              c.educational_stage?.documentId ===
                              stage.documentId
                          )
                          .map((c) => (
                            <option key={c.documentId} value={c.documentId}>
                              {c.name}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                {renderTeachersField(editSection, setEditSection)}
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
                  onClick={handleUpdateSection}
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

export default Sections;