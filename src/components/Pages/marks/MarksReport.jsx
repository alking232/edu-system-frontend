import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchMarksByStudent } from "../../../features/marks/marksSlice";
import { fetchStudents } from "../../../features/students/studentsSlice";

const EXAM_TYPES = [
  { value: "quiz", label: "اختبار قصير" },
  { value: "monthly", label: "شهري" },
  { value: "midterm", label: "منتصف الفصل" },
  { value: "final", label: "نهائي" },
];
const typeLabel = (v) =>
  EXAM_TYPES.find((t) => t.value === v)?.label || v || "—";

const studentName = (s) =>
  [s?.first_name, s?.middle_name, s?.last_name].filter(Boolean).join(" ");

function MarksReport() {
  const dispatch = useDispatch();
  const { students, loading: studentsLoading } = useSelector(
    (state) => state.students
  );
  const { studentMarks, loading: marksLoading, error } = useSelector(
    (state) => state.marks
  );

  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [search, setSearch] = useState("");

  // جلب قائمة الطلاب
  useEffect(() => {
    dispatch(fetchStudents({ page: 1, pageSize: 1000 }));
  }, [dispatch]);

  // جلب علامات الطالب المختار
  useEffect(() => {
    if (selectedStudentId) {
      dispatch(fetchMarksByStudent(selectedStudentId));
    }
  }, [dispatch, selectedStudentId]);

  const selectedStudent = useMemo(
    () => (students || []).find((s) => s.documentId === selectedStudentId),
    [students, selectedStudentId]
  );

  // ===== تجميع العلامات حسب المادة =====
  const marksBySubject = useMemo(() => {
    if (!studentMarks.length) return [];

    const grouped = {};

    studentMarks.forEach((mark) => {
      const subject = mark.exam?.subject;
      if (!subject) return;

      const subjectId = subject.documentId;
      if (!grouped[subjectId]) {
        grouped[subjectId] = {
          subject,
          marks: [],
          total: 0,
          count: 0,
          maxMark: mark.exam?.max_mark || 100,
        };
      }

      const obtained = mark.mark_obtained || 0;
      grouped[subjectId].marks.push({
        ...mark,
        pct: Math.round((obtained / (mark.exam?.max_mark || 100)) * 100),
      });
      grouped[subjectId].total += obtained;
      grouped[subjectId].count++;
    });

    return Object.values(grouped).sort((a, b) =>
      a.subject.name.localeCompare(b.subject.name, "ar")
    );
  }, [studentMarks]);

  // ===== المعدل العام =====
  const overallStats = useMemo(() => {
    if (!marksBySubject.length) return null;

    let totalObtained = 0;
    let totalMax = 0;

    marksBySubject.forEach((group) => {
      totalObtained += group.total;
      totalMax += group.maxMark * group.count;
    });

    const avg = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    const passed = marksBySubject.filter((g) => {
      const subjectAvg = (g.total / (g.maxMark * g.count)) * 100;
      return subjectAvg >= 50;
    }).length;

    return {
      totalObtained,
      totalMax,
      avg: Math.round(avg * 10) / 10,
      passed,
      failed: marksBySubject.length - passed,
      totalSubjects: marksBySubject.length,
    };
  }, [marksBySubject]);

  // فلترة الطلاب بالبحث
  const filteredStudents = useMemo(() => {
    if (!search) return students || [];
    const q = search.toLowerCase();
    return (students || []).filter((s) => {
      const name = studentName(s).toLowerCase();
      const reg = (s.reg_number || "").toLowerCase();
      return name.includes(q) || reg.includes(q);
    });
  }, [students, search]);

  return (
    <div className="container-fluid mt-3">
      {/* ===== العنوان ===== */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>
          <i className="bi bi-file-earmark-bar-graph me-2"></i>
          كشف الدرجات
        </h2>
        {selectedStudentId && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => window.print()}
          >
            <i className="bi bi-printer-fill me-1"></i>
            طباعة الكشف
          </button>
        )}
      </div>

      {/* ===== اختيار الطالب ===== */}
      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">البحث عن طالب</label>
              <input
                type="text"
                className="form-control"
                placeholder="ابحث بالاسم أو الرقم المدرسي..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">اختر الطالب</label>
              <select
                className="form-select"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                disabled={studentsLoading}
              >
                <option value="">
                  {studentsLoading
                    ? "جاري تحميل الطلاب..."
                    : "-- اختر طالباً --"}
                </option>
                {filteredStudents.map((s) => (
                  <option key={s.documentId} value={s.documentId}>
                    {studentName(s)}
                    {s.reg_number ? ` (${s.reg_number})` : ""}
                    {s.section?.name ? ` — ${s.section.name}` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ===== حالة عدم الاختيار ===== */}
      {!selectedStudentId && (
        <div className="alert alert-info text-center">
          <i className="bi bi-info-circle me-2"></i>
          اختر طالباً من القائمة أعلاه لعرض كشف درجاته
        </div>
      )}

      {/* ===== حالة التحميل ===== */}
      {marksLoading && (
        <div className="alert alert-info d-flex align-items-center gap-2">
          <span className="spinner-border spinner-border-sm"></span>
          جاري تحميل علامات الطالب...
        </div>
      )}

      {/* ===== حالة الخطأ ===== */}
      {error && (
        <div className="alert alert-danger">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      {/* ===== كشف الدرجات ===== */}
      {selectedStudent && !marksLoading && !error && (
        <>
          {/* بطاقة معلومات الطالب */}
          <div className="card mb-3">
            <div className="card-header bg-primary text-white">
              <h3 className="card-title mb-0">
                <i className="bi bi-person-badge-fill me-2"></i>
                بيانات الطالب
              </h3>
            </div>
            <div className="card-body">
              <div className="row g-3">
                <div className="col-md-3">
                  <small className="text-muted d-block mb-1">الاسم</small>
                  <strong className="fs-5">{studentName(selectedStudent)}</strong>
                </div>
                <div className="col-md-3">
                  <small className="text-muted d-block mb-1">الرقم المدرسي</small>
                  <span className="badge bg-dark fs-6">
                    {selectedStudent.reg_number || "—"}
                  </span>
                </div>
                <div className="col-md-3">
                  <small className="text-muted d-block mb-1">الشعبة</small>
                  <span className="badge bg-info fs-6">
                    {selectedStudent.section?.name || "—"}
                  </span>
                  {selectedStudent.section?.class_room?.name && (
                    <small className="text-muted d-block">
                      {selectedStudent.section.class_room.name}
                    </small>
                  )}
                </div>
                <div className="col-md-3">
                  <small className="text-muted d-block mb-1">الحالة</small>
                  <span
                    className={`badge fs-6 ${
                      selectedStudent.student_status === "active"
                        ? "bg-success"
                        : "bg-secondary"
                    }`}
                  >
                    {selectedStudent.student_status === "active"
                      ? "نشط"
                      : selectedStudent.student_status || "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* الإحصائيات العامة */}
          {overallStats && (
            <div className="row mb-3">
              <div className="col-lg-2 col-6">
                <div className="small-box bg-primary">
                  <div className="inner">
                    <h3>{overallStats.totalSubjects}</h3>
                    <p>مادة</p>
                  </div>
                  <div className="icon">
                    <i className="bi bi-book-fill"></i>
                  </div>
                </div>
              </div>
              <div className="col-lg-2 col-6">
                <div className="small-box bg-info">
                  <div className="inner">
                    <h3>{overallStats.avg}%</h3>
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
                    <h3>{overallStats.passed}</h3>
                    <p>مواد ناجح</p>
                  </div>
                  <div className="icon">
                    <i className="bi bi-check-circle-fill"></i>
                  </div>
                </div>
              </div>
              <div className="col-lg-2 col-6">
                <div className="small-box bg-danger">
                  <div className="inner">
                    <h3>{overallStats.failed}</h3>
                    <p>مواد راسب</p>
                  </div>
                  <div className="icon">
                    <i className="bi bi-x-circle-fill"></i>
                  </div>
                </div>
              </div>
              <div className="col-lg-2 col-6">
                <div className="small-box bg-warning">
                  <div className="inner">
                    <h3>
                      {overallStats.totalObtained}/{overallStats.totalMax}
                    </h3>
                    <p>المجموع الكلي</p>
                  </div>
                  <div className="icon">
                    <i className="bi bi-calculator"></i>
                  </div>
                </div>
              </div>
              <div className="col-lg-2 col-6">
                <div className={`small-box ${overallStats.avg >= 50 ? "bg-success" : "bg-danger"}`}>
                  <div className="inner">
                    <h3>{overallStats.avg >= 50 ? "ناجح" : "راسب"}</h3>
                    <p>النتيجة النهائية</p>
                  </div>
                  <div className="icon">
                    <i className={`bi ${overallStats.avg >= 50 ? "bi-trophy-fill" : "bi-exclamation-triangle-fill"}`}></i>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* جدول العلامات حسب المادة */}
          {marksBySubject.length === 0 ? (
            <div className="alert alert-warning text-center">
              <i className="bi bi-info-circle me-2"></i>
              لا توجد علامات مرصودة لهذا الطالب بعد
            </div>
          ) : (
            marksBySubject.map((group) => {
              const subjectAvg =
                (group.total / (group.maxMark * group.count)) * 100;
              const passed = subjectAvg >= 50;

              return (
                <div className="card mb-3" key={group.subject.documentId}>
                  <div
                    className={`card-header d-flex justify-content-between align-items-center ${
                      passed ? "bg-success text-white" : "bg-danger text-white"
                    }`}
                  >
                    <h4 className="card-title mb-0">
                      <i className="bi bi-book me-2"></i>
                      {group.subject.name}
                    </h4>
                    <div>
                      <span className="badge bg-white text-dark fs-6 me-2">
                        المعدل: {Math.round(subjectAvg)}%
                      </span>
                      <span className="badge bg-light text-dark fs-6">
                        {passed ? "ناجح" : "راسب"}
                      </span>
                    </div>
                  </div>
                  <div className="card-body p-0">
                    <div className="table-responsive">
                      <table className="table table-bordered table-striped mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>#</th>
                            <th>الامتحان</th>
                            <th>النوع</th>
                            <th>التاريخ</th>
                            <th>العلامة</th>
                            <th>النسبة</th>
                            <th>ملاحظة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.marks.map((m, i) => (
                            <tr key={m.documentId}>
                              <td>{i + 1}</td>
                              <td>
                                <strong>{m.exam?.title || "—"}</strong>
                              </td>
                              <td>
                                <span className="badge bg-secondary">
                                  {typeLabel(m.exam?.exam_type)}
                                </span>
                              </td>
                              <td>
                                {m.exam?.exam_date
                                  ? new Date(m.exam.exam_date).toLocaleDateString(
                                      "ar",
                                      {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric",
                                      }
                                    )
                                  : "—"}
                              </td>
                              <td>
                                <span className="badge bg-dark fs-6">
                                  {m.mark_obtained ?? 0} / {group.maxMark}
                                </span>
                              </td>
                              <td>
                                <div className="progress" style={{ height: 10 }}>
                                  <div
                                    className={`progress-bar ${
                                      m.pct >= 50 ? "bg-success" : "bg-danger"
                                    }`}
                                    style={{ width: `${Math.min(m.pct, 100)}%` }}
                                  ></div>
                                </div>
                                <small className="fw-bold">{m.pct}%</small>
                              </td>
                              <td>
                                <small>{m.comment || "—"}</small>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="table-light">
                          <tr>
                            <td colSpan="4" className="text-end fw-bold">
                              المجموع:
                            </td>
                            <td>
                              <strong>
                                {group.total} / {group.maxMark * group.count}
                              </strong>
                            </td>
                            <td>
                              <strong>{Math.round(subjectAvg)}%</strong>
                            </td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </>
      )}
    </div>
  );
}

export default MarksReport;