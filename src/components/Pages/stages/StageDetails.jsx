import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchSingleStage } from "../../../features/stages/stagesSlice";

function StageDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { stage, loading, error } = useSelector((state) => state.stages);

  useEffect(() => {
    dispatch(fetchSingleStage(id));
  }, [dispatch, id]);

  if (loading) {
    return <div className="alert alert-info">جاري تحميل بيانات المرحلة...</div>;
  }
  if (error) {
    return <div className="alert alert-danger">❌ {error}</div>;
  }
  if (!stage) {
    return <div className="alert alert-warning">لا توجد مرحلة بهذا المعرف</div>;
  }

  const classrooms = stage.class_rooms || [];

  return (
    <div className="container-fluid mt-3">
      {/* شريط العودة */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="mb-0">
          <i className="bi bi-mortarboard-fill me-2"></i>
          تفاصيل المرحلة: {stage.name}
        </h2>
        <Link to="/stages" className="btn btn-secondary btn-sm">
          <i className="bi bi-arrow-right me-1"></i>
          العودة للمراحل الدراسية
        </Link>
      </div>

      {/* بطاقة معلومات المرحلة */}
      <div className="card mb-3">
        <div className="card-header">
          <h3 className="card-title mb-0">معلومات المرحلة الدراسية</h3>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-3">
              <strong>اسم المرحلة:</strong>{" "}
              <span className="badge bg-primary fs-6">{stage.name}</span>
            </div>
            <div className="col-md-3">
              <strong>الكود:</strong>{" "}
              <span className="badge bg-info fs-6">{stage.code || "-"}</span>
            </div>
            <div className="col-md-3">
              <strong>عدد الصفوف:</strong>{" "}
              <span className="badge bg-success fs-6">{classrooms.length}</span>
            </div>
            <div className="col-md-3">
              <strong>الوصف:</strong> {stage.description || "-"}
            </div>
          </div>
        </div>
      </div>

      {/* جدول الصفوف المرتبطة بالمرحلة */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title mb-0">
            <i className="bi bi-door-open-fill me-2"></i>
            الصفوف الدراسية التابعة لهذه المرحلة
          </h3>
        </div>
        <div className="card-body">
          <table className="table table-bordered table-striped table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>اسم الصف</th>
                <th>الرمز الرقمي</th>
                <th>عدد الشعب</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {classrooms.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center text-muted py-3">
                    لا توجد صفوف مسجلة ضمن هذه المرحلة
                  </td>
                </tr>
              ) : (
                classrooms.map((cls, i) => (
                  <tr key={cls.documentId}>
                    <td>{i + 1}</td>
                    <td>
                      <span className="badge bg-success">{cls.name}</span>
                    </td>
                    <td>
                      <strong>{cls.name_numeric || "-"}</strong>
                    </td>
                    <td>
                      <span className="badge bg-primary">
                        {cls.sections?.length || 0} شعب
                      </span>
                    </td>
                    <td>
                      <Link
                        to={`/classrooms/${cls.documentId}`}
                        className="btn btn-sm btn-info"
                        title="عرض تفاصيل الصف والشعب"
                      >
                        <i className="bi bi-eye me-1"></i>
                        تفاصيل الصف
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default StageDetails;