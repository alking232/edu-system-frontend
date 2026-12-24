import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchSingleClassRoom } from "../../../features/classrooms/classroomsSlice";

function ClassroomDetails() {
  const dispatch = useDispatch();
  const { id } = useParams();
  const { classroom, loading, error } = useSelector((state) => state.classrooms);

  useEffect(() => {
    dispatch(fetchSingleClassRoom(id));
  }, [dispatch, id]);

  if (loading) {
    return <div className="alert alert-info">جاري تحميل البيانات...</div>;
  }
  if (error) return <div className="alert alert-danger">❌ {error}</div>;
  if (!classroom) {
    return <div className="alert alert-warning">لا يوجد صف بهذا المعرف</div>;
  }

  const sections = classroom.sections || [];

  return (
    <div className="container-fluid mt-3">
      {/* شريط التنقل الهرمي */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="mb-0">
          <i className="bi bi-door-open me-2"></i>
          {classroom.name}
        </h2>
        <div className="d-flex gap-2">
          {classroom.educational_stage?.documentId && (
            <Link
              to={`/stages/${classroom.educational_stage.documentId}`}
              className="btn btn-outline-primary btn-sm"
            >
              <i className="bi bi-mortarboard me-1"></i>
              {classroom.educational_stage.name}
            </Link>
          )}
          <Link to="/classrooms" className="btn btn-secondary btn-sm">
            <i className="bi bi-arrow-right me-1"></i>
            العودة للصفوف
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title mb-0">
            <i className="bi bi-info-circle me-2"></i>
            معلومات الصف والشعب المرتبطة
          </h3>
        </div>
        <div className="card-body">
          {/* معلومات الصف الأساسية */}
          <div className="row g-3 mb-4">
            <div className="col-md-3">
              <strong>المرحلة الدراسية:</strong>{" "}
              {classroom.educational_stage?.documentId ? (
                <Link
                  to={`/stages/${classroom.educational_stage.documentId}`}
                  className="badge bg-info fs-6 text-decoration-none"
                >
                  {classroom.educational_stage.name}
                </Link>
              ) : (
                <span className="badge bg-secondary fs-6">-</span>
              )}
            </div>
            <div className="col-md-3">
              <strong>الرمز:</strong> {classroom.name_numeric || "-"}
            </div>
            <div className="col-md-3">
              <strong>عدد الشعب:</strong>{" "}
              <span className="badge bg-primary fs-6">{sections.length}</span>
            </div>
            <div className="col-md-3">
              <strong>معلم الصف:</strong>{" "}
              {classroom.teacher?.name ? (
                <span className="badge bg-success fs-6">
                  {classroom.teacher.name}
                </span>
              ) : (
                <span className="badge bg-warning text-dark fs-6">غير محدد</span>
              )}
            </div>
          </div>

          {/* جدول الشعب المرتبطة */}
          <h5 className="mb-3">
            <i className="bi bi-collection me-1"></i>
            الشعب الدراسية
          </h5>
          <table className="table table-bordered table-striped table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>اسم الشعبة</th>
                <th>الرمز</th>
                <th>السعة</th>
                <th>معلمو الشعبة</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {sections.length ? (
                sections.map((sec, i) => (
                  <tr key={sec.documentId}>
                    <td>{i + 1}</td>
                    <td>
                      <span className="badge bg-primary">{sec.name}</span>
                    </td>
                    <td>{sec.code || "-"}</td>
                    <td>{sec.capacity ? `${sec.capacity} طالبًا` : "-"}</td>
                    <td>
                      {sec.teachers?.length ? (
                        sec.teachers.map((t) => (
                          <span
                            key={t.documentId}
                            className="badge bg-success me-1"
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
                        to={`/sections/${sec.documentId}`}
                        className="btn btn-sm btn-info"
                        title="عرض تفاصيل الشعبة والطلاب"
                      >
                        <i className="bi bi-eye me-1"></i>
                        تفاصيل الشعبة
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center text-muted py-3">
                    لا توجد شعب مسجلة لهذا الصف
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ClassroomDetails;