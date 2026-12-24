import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchExamById } from "../../../features/exams/examsSlice";
import { fetchMarksByExam } from "../../../features/marks/marksSlice";

const EXAM_TYPES = [
  { value: "quiz", label: "اختبار قصير" },
  { value: "monthly", label: "شهري" },
  { value: "midterm", label: "منتصف الفصل" },
  { value: "final", label: "نهائي" },
];
const typeLabel = (v) =>
  EXAM_TYPES.find((t) => t.value === v)?.label || v || "غير محدد";

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
};

const studentName = (s) =>
  [s?.first_name, s?.middle_name, s?.last_name].filter(Boolean).join(" ");

function ExamDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();

  const { exam, loading: examLoading, error: examError } = useSelector(
    (state) => state.exams
  );
  const { examMarks, loading: marksLoading } = useSelector(
    (state) => state.marks
  );

  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchExamById(id));
    dispatch(fetchMarksByExam(id));
  }, [dispatch, id]);

  // ===== حساب الإحصائيات =====
  const stats = useMemo(() => {
    if (!examMarks.length) return null;
    const maxMark = exam?.max_mark || 100;
    const marks = examMarks.map((m) => ({
      ...m,
      pct: Math.round(((m.mark_obtained || 0) / maxMark) * 100),
    }));

    const obtained = marks.map((m) => m.mark_obtained || 0);
    const total = obtained.reduce((a, b) => a + b, 0);
    const avg = total / obtained.length;
    const highest = Math.max(...obtained);
    const lowest = Math.min(...obtained);
    const passed = obtained.filter((v) => (v / maxMark) * 100 >= 50).length;
    const failed = obtained.length - passed;

    return {
      count: marks.length,
      avg: Math.round(avg * 10) / 10,
      highest,
      lowest,
      passed,
      failed,
      rate: Math.round((passed / marks.length) * 100),
    };
  }, [examMarks, exam]);

  // ===== الفلترة =====
  const filteredMarks = useMemo(() => {
    if (!search) return examMarks;
    const q = search.toLowerCase();
    return examMarks.filter((m) => {
      const name = studentName(m.student).toLowerCase();
      const reg = (m.student?.reg_number || "").toLowerCase();
      return name.includes(q) || reg.includes(q);
    });
  }, [examMarks, search]);

  // ===== حالة التحميل =====
  if (examLoading) {
    return (
      <div className="alert alert-info d-flex align-items-center gap-2">
        <span className="spinner-border spinner-border-sm"></span>
        جاري تحميل بيانات الامتحان...
      </div>
    );
  }

  // ===== حالة الخطأ =====
  if (examError || !exam) {
    return (
      <div className="alert alert-danger">
        <h5>
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {examError || "الامتحان غير موجود"}
        </h5>
        <Link to="/exams" className="btn btn-sm btn-outline-light mt-2">
          العودة للامتحانات
        </Link>
      </div>
    );
  }

  const section = exam.section;
  const classroom = section?.class_room;
  const stage = classroom?.educational_stage;
  const subject = exam.subject;
  const maxMark = exam.max_mark || 100;

  return (
    <div className="container-fluid mt-3">
      {/* ===== شريط التنقل الهرمي ===== */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="mb-0">
          <i className="bi bi-journal-check me-2"></i>
          تفاصيل الامتحان
        </h2>
        <Link to="/exams" className="btn btn-secondary btn-sm">
          <i className="bi bi-arrow-right me-1"></i>
          العودة للامتحانات
        </Link>
      </div>

      {/* ===== Breadcrumb ===== */}
      <div className="card mb-3">
        <div className="card-body py-2">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item">
                {stage?.documentId ? (
                  <Link to={`/stages/${stage.documentId}`}>
                    <i className="bi bi-mortarboard-fill me-1"></i>
                    {stage.name}
                  </Link>
                ) : (
                  <span className="text-muted">مرحلة غير محددة</span>
                )}
              </li>
              <li className="breadcrumb-item">
                {classroom?.documentId ? (
                  <Link to={`/classrooms/${classroom.documentId}`}>
                    {classroom.name}
                  </Link>
                ) : (
                  <span className="text-muted">صف غير محدد</span>
                )}
              </li>
              <li className="breadcrumb-item">
                {section?.documentId ? (
                  <Link to={`/sections/${section.documentId}`}>
                    {section.name}
                  </Link>
                ) : (
                  <span className="text-muted">شعبة غير محددة</span>
                )}
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                {exam.title}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {/* ===== بطاقة معلومات الامتحان ===== */}
      <div className="card mb-3">
        <div className="card-header bg-primary text-white">
          <h3 className="card-title mb-0">
            <i className="bi bi-info-circle me-2"></i>
            {exam.title}
          </h3>
        </div>
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-3">
              <small className="text-muted d-block mb-1">المادة</small>
              <span className="badge bg-primary fs-6">
                {subject?.name || "غير محدد"}
              </span>
            </div>
            <div className="col-md-3">
              <small className="text-muted d-block mb-1">الشعبة</small>
              <span className="badge bg-info fs-6">
                {section?.name || "غير محدد"}
              </span>
              {classroom?.name && (
                <small className="text-muted d-block">{classroom.name}</small>
              )}
            </div>
            <div className="col-md-3">
              <small className="text-muted d-block mb-1">النوع</small>
              <span className="badge bg-success fs-6">
                {typeLabel(exam.exam_type)}
              </span>
            </div>
            <div className="col-md-3">
              <small className="text-muted d-block mb-1">التاريخ</small>
              <span className="fw-bold">{formatDate(exam.exam_date)}</span>
            </div>
            <div className="col-md-3">
              <small className="text-muted d-block mb-1">المدة</small>
              <span className="fw-bold">
                {exam.duration_minutes ? `${exam.duration_minutes} دقيقة` : "—"}
              </span>
            </div>
            <div className="col-md-3">
              <small className="text-muted d-block mb-1">العلامة العظمى</small>
              <span className="badge bg-dark fs-6">{maxMark}</span>
            </div>
            <div className="col-md-6">
              <small className="text-muted d-block mb-1">الوصف</small>
              <p className="mb-0">{exam.description || "لا يوجد وصف"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ===== الإحصائيات ===== */}
      {stats && (
        <div className="row mb-3">
          <div className="col-lg-2 col-6">
            <div className="small-box bg-primary">
              <div className="inner">
                <h3>{stats.count}</h3>
                <p>طالب مرصود</p>
              </div>
              <div className="icon">
                <i className="bi bi-people-fill"></i>
              </div>
            </div>
          </div>
          <div className="col-lg-2 col-6">
            <div className="small-box bg-info">
              <div className="inner">
                <h3>{stats.avg}</h3>
                <p>المعدل العام</p>
              </div>
              <div className="icon">
                <i className="bi bi-graph-up"></i>
              </div>
            </div>
          </div>
          <div className="col-lg-2 col-6">
            <div className="small-box bg-success">
              <div className="inner">
                <h3>{stats.highest}</h3>
                <p>أعلى علامة</p>
              </div>
              <div className="icon">
                <i className="bi bi-trophy-fill"></i>
              </div>
            </div>
          </div>
          <div className="col-lg-2 col-6">
            <div className="small-box bg-warning">
              <div className="inner">
                <h3>{stats.lowest}</h3>
                <p>أدنى علامة</p>
              </div>
              <div className="icon">
                <i className="bi bi-arrow-down-circle"></i>
              </div>
            </div>
          </div>
          <div className="col-lg-2 col-6">
            <div className="small-box bg-success">
              <div className="inner">
                <h3>{stats.passed}</h3>
                <p>ناجحون</p>
              </div>
              <div className="icon">
                <i className="bi bi-check-circle-fill"></i>
              </div>
            </div>
          </div>
          <div className="col-lg-2 col-6">
            <div className="small-box bg-danger">
              <div className="inner">
                <h3>{stats.failed}</h3>
                <p>راسبون</p>
              </div>
              <div className="icon">
                <i className="bi bi-x-circle-fill"></i>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== جدول العلامات ===== */}
      <div className="card">
        <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
          <h3 className="card-title mb-0">
            <i className="bi bi-pencil-square me-2"></i>
            علامات الطلاب ({filteredMarks.length})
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
          {marksLoading ? (
            <div className="alert alert-info d-flex align-items-center gap-2">
              <span className="spinner-border spinner-border-sm"></span>
              جاري تحميل العلامات...
            </div>
          ) : filteredMarks.length === 0 ? (
            <div className="alert alert-warning text-center">
              {search
                ? "لا توجد نتائج مطابقة للبحث 🔍"
                : "لا توجد علامات مرصودة لهذا الامتحان بعد"}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-striped table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>الرقم المدرسي</th>
                    <th>اسم الطالب</th>
                    <th>العلامة</th>
                    <th style={{ minWidth: 150 }}>النسبة</th>
                    <th>النتيجة</th>
                    <th>ملاحظة</th>
                    <th>الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMarks.map((m, i) => {
                    const pct = Math.round(
                      ((m.mark_obtained || 0) / maxMark) * 100
                    );
                    const passed = pct >= 50;
                    return (
                      <tr key={m.documentId}>
                        <td>{i + 1}</td>
                        <td>
                          <strong className="text-primary">
                            {m.student?.reg_number || "—"}
                          </strong>
                        </td>
                        <td>
                          <Link
                            to={`/students/${m.student?.documentId}`}
                            className="text-decoration-none fw-bold"
                          >
                            {studentName(m.student)}
                          </Link>
                        </td>
                        <td>
                          <span className="badge bg-dark fs-6">
                            {m.mark_obtained ?? "—"} / {maxMark}
                          </span>
                        </td>
                        <td>
                          <div className="progress" style={{ height: 10 }}>
                            <div
                              className={`progress-bar ${passed ? "bg-success" : "bg-danger"}`}
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            ></div>
                          </div>
                          <small className="fw-bold">{pct}%</small>
                        </td>
                        <td>
                          {passed ? (
                            <span className="badge bg-success">ناجح</span>
                          ) : (
                            <span className="badge bg-danger">راسب</span>
                          )}
                        </td>
                        <td>
                          <small title={m.comment || ""}>
                            {m.comment
                              ? m.comment.length > 30
                                ? m.comment.slice(0, 30) + "…"
                                : m.comment
                              : "—"}
                          </small>
                        </td>
                        <td>
                          <Link
                            to={`/students/${m.student?.documentId}`}
                            className="btn btn-sm btn-info"
                            title="ملف الطالب"
                          >
                            <i className="bi bi-eye"></i>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ExamDetails;