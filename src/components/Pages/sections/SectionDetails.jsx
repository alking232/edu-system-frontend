import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchSingleSection } from "../../../features/sections/sectionsSlice";
import { fetchStudentsBySection } from "../../../features/students/studentsSlice";

const STATUS = {
  active: { label: "نشط", cls: "bg-success" },
  graduated: { label: "متخرج", cls: "bg-info" },
  transferred: { label: "منقول", cls: "bg-warning text-dark" },
  suspended: { label: "موقوف", cls: "bg-danger" },
};

function SectionDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();

  const { section, loading: sectionLoading, error } = useSelector(
    (state) => state.sections
  );
  const { sectionStudents, loading: studentsLoading } = useSelector(
    (state) => state.students
  );

  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchSingleSection(id));
    dispatch(fetchStudentsBySection(id));
  }, [dispatch, id]);

  if (sectionLoading && !section) {
    return <div className="alert alert-info">جاري تحميل بيانات الشعبة...</div>;
  }
  if (error) {
    return <div className="alert alert-danger">❌ {error}</div>;
  }
  if (!section) {
    return <div className="alert alert-warning">لا توجد شعبة بهذا المعرف</div>;
  }

  const stage = section.class_room?.educational_stage;
  const classroom = section.class_room;

  const filteredStudents = (sectionStudents || []).filter((st) => {
    const fullName = `${st.first_name || ""} ${st.middle_name || ""} ${st.last_name || ""}`;
    return (
      fullName.toLowerCase().includes(search.toLowerCase()) ||
      (st.reg_number || "").toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="container-fluid mt-3">
      {/* شريط العنوان والتنقل الهرمي */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="mb-0">
          <i className="bi bi-diagram-3-fill me-2"></i>
          تفاصيل الشعبة: {section.name}
        </h2>
        <div className="d-flex gap-2">
          {stage?.documentId && (
            <Link
              to={`/stages/${stage.documentId}`}
              className="btn btn-outline-primary btn-sm"
            >
              <i className="bi bi-mortarboard me-1"></i>
              {stage.name}
            </Link>
          )}
          {classroom?.documentId && (
            <Link
              to={`/classrooms/${classroom.documentId}`}
              className="btn btn-outline-info btn-sm"
            >
              <i className="bi bi-door-open me-1"></i>
              {classroom.name}
            </Link>
          )}
          <Link to="/sections" className="btn btn-secondary btn-sm">
            <i className="bi bi-arrow-right me-1"></i>
            العودة للشعب
          </Link>
        </div>
      </div>

      {/* بطاقة معلومات الشعبة */}
      <div className="card mb-3">
        <div className="card-header">
          <h3 className="card-title mb-0">معلومات الشعبة</h3>
        </div>
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-2">
              <strong>الشعبة:</strong>{" "}
              <span className="badge bg-primary fs-6">{section.name}</span>
            </div>
            <div className="col-md-2">
              <strong>الرمز:</strong> {section.code || "-"}
            </div>
            <div className="col-md-2">
              <strong>الصف:</strong>{" "}
              {classroom?.documentId ? (
                <Link
                  to={`/classrooms/${classroom.documentId}`}
                  className="badge bg-info text-decoration-none fs-6"
                >
                  {classroom.name}
                </Link>
              ) : (
                "-"
              )}
            </div>
            <div className="col-md-2">
              <strong>المرحلة:</strong>{" "}
              {stage?.documentId ? (
                <Link
                  to={`/stages/${stage.documentId}`}
                  className="badge bg-secondary text-decoration-none fs-6"
                >
                  {stage.name}
                </Link>
              ) : (
                "-"
              )}
            </div>
            <div className="col-md-2">
              <strong>معلمو الشعبة:</strong>{" "}
              {section.teachers?.length ? (
                section.teachers.map((t) => (
                  <span key={t.documentId} className="badge bg-success me-1">
                    {t.name}
                  </span>
                ))
              ) : (
                <span className="badge bg-warning text-dark">بدون معلم</span>
              )}
            </div>
            <div className="col-md-2">
              <strong>الطلاب / السعة:</strong>{" "}
              <span className="badge bg-dark fs-6">
                {sectionStudents.length} / {section.capacity || "-"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* جدول طلاب الشعبة */}
      <div className="card">
        <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
          <h3 className="card-title mb-0">
            <i className="bi bi-people-fill me-2"></i>
            الطلاب المسجلون في الشعبة ({filteredStudents.length})
          </h3>
          <input
            type="text"
            className="form-control w-auto"
            style={{ minWidth: "240px" }}
            placeholder="🔍 ابحث بالاسم أو الرقم المدرسي..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="card-body">
          {studentsLoading ? (
            <div className="alert alert-info mb-0">جاري تحميل طلاب الشعبة...</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-striped table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: "60px" }}>الصورة</th>
                    <th>#</th>
                    <th>الرقم المدرسي</th>
                    <th>الاسم الثلاثي</th>
                    <th>الجنس</th>
                    <th>الأب</th>
                    <th>التواصل</th>
                    <th>الحالة</th>
                    <th>الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="text-center text-muted py-4">
                        {search
                          ? "لا توجد نتائج مطابقة للبحث 🔍"
                          : "لا يوجد طلاب مسجلون في هذه الشعبة"}
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((st, i) => (
                      <tr key={st.documentId}>
                        <td>
                          {st.avatar ? (
                            <img
                              src={st.avatar}
                              alt={st.first_name}
                              style={{
                                width: 40,
                                height: 40,
                                borderRadius: "50%",
                              }}
                              loading="lazy"
                            />
                          ) : (
                            <div
                              style={{
                                width: 40,
                                height: 40,
                                borderRadius: "50%",
                                backgroundColor: "#6c757d",
                                color: "#fff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: "bold",
                                fontSize: "0.9rem",
                              }}
                            >
                              {st.first_name?.[0] || "?"}
                            </div>
                          )}
                        </td>
                        <td>{i + 1}</td>
                        <td>
                          <strong className="text-primary">
                            {st.reg_number}
                          </strong>
                        </td>
                        <td>
                          {st.first_name} {st.middle_name} {st.last_name}
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              st.sex === "male"
                                ? "bg-primary"
                                : "bg-warning text-dark"
                            }`}
                          >
                            {st.sex === "male" ? "ذكر" : "أنثى"}
                          </span>
                        </td>
                        <td>
                          {st.father ? (
                            <>
                              <small>{st.father.name}</small>
                              {st.father.phone && (
                                <a
                                  href={`tel:${st.father.phone}`}
                                  className="d-block text-success small"
                                >
                                  <i className="bi bi-telephone-fill me-1"></i>
                                  {st.father.phone}
                                </a>
                              )}
                            </>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            {st.phone && (
                              <a
                                href={`tel:${st.phone}`}
                                className="text-success"
                                title={st.phone}
                              >
                                <i className="bi bi-telephone-fill fs-5"></i>
                              </a>
                            )}
                            {st.email && (
                              <a
                                href={`mailto:${st.email}`}
                                className="text-primary"
                                title={st.email}
                              >
                                <i className="bi bi-envelope-fill fs-5"></i>
                              </a>
                            )}
                            {!st.phone && !st.email && (
                              <span className="text-muted small">-</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              STATUS[st.student_status]?.cls || "bg-secondary"
                            }`}
                          >
                            {STATUS[st.student_status]?.label || "-"}
                          </span>
                        </td>
                        <td>
                          <Link
                            to={`/students/${st.documentId}`}
                            className="btn btn-sm btn-success"
                            title="عرض ملف الطالب"
                          >
                            <i className="bi bi-eye me-1"></i>
                            تفاصيل
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SectionDetails;