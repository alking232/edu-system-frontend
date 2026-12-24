import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { fetchDashboardStats } from "../../features/dashboard/dashboardSlice";

const studentName = (s) =>
  [s?.first_name, s?.middle_name, s?.last_name].filter(Boolean).join(" ");

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar", {
    day: "numeric", month: "long", year: "numeric",
  }).format(d);
};

// ألوان ثابتة لكل عنصر
const COLORS = {
  students: "#0d6efd",
  teachers: "#198754",
  parents: "#0dcaf0",
  sections: "#ffc107",
  classrooms: "#dc3545",
  stages: "#6c757d",
  male: "#0d6efd",
  female: "#e83e8c",
  present: "#198754",
  absent: "#dc3545",
  late: "#ffc107",
};

// Tooltip عربي مخصص
const ArabicTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      dir="rtl"
      className="bg-white border rounded p-2 shadow"
      style={{ fontSize: 13 }}
    >
      {label && <div className="fw-bold mb-1">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || p.fill }}>
          {p.name}: <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  );
};

function Dashboard() {
  const dispatch = useDispatch();
  const { stats, recentStudents, upcomingExams, loading, error } = useSelector(
    (state) => state.dashboard
  );

  useEffect(() => {
    dispatch(fetchDashboardStats());
  }, [dispatch]);

  // ===== بيانات Bar Chart: أعداد الكيانات =====
  const entityData = useMemo(
    () => [
      { name: "الطلاب", value: stats.students, color: COLORS.students },
      { name: "المعلمون", value: stats.teachers, color: COLORS.teachers },
      { name: "أولياء الأمور", value: stats.parents, color: COLORS.parents },
      { name: "الشعب", value: stats.sections, color: COLORS.sections },
      { name: "الصفوف", value: stats.classrooms, color: COLORS.classrooms },
      { name: "المراحل", value: stats.stages, color: COLORS.stages },
    ],
    [stats]
  );

  // ===== بيانات Pie Chart: الجنس =====
  const genderData = useMemo(
    () => [
      { name: "ذكور", value: stats.maleStudents, color: COLORS.male },
      { name: "إناث", value: stats.femaleStudents, color: COLORS.female },
    ],
    [stats]
  );

  // ===== بيانات Pie Chart: الحضور اليوم =====
  const attendanceData = useMemo(
    () => [
      { name: "حاضر", value: stats.todayPresent, color: COLORS.present },
      { name: "غائب", value: stats.todayAbsent, color: COLORS.absent },
      { name: "متأخر", value: stats.todayLate, color: COLORS.late },
    ],
    [stats]
  );

  const totalStudents = stats.maleStudents + stats.femaleStudents;
  const attendanceRate =
    stats.todayAttendance > 0
      ? Math.round(
          ((stats.todayPresent + stats.todayLate) / stats.todayAttendance) * 100
        )
      : 0;

  if (loading) {
    return (
      <div className="container-fluid mt-3">
        <div className="alert alert-info d-flex align-items-center gap-2">
          <span className="spinner-border spinner-border-sm"></span>
          جاري تحميل إحصائيات لوحة التحكم...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-fluid mt-3">
        <div className="alert alert-danger">
          <h5>
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            خطأ في تحميل الإحصائيات
          </h5>
          <p>{error}</p>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => dispatch(fetchDashboardStats())}
          >
            <i className="bi bi-arrow-clockwise me-1"></i> إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid mt-3">
      {/* ===== العنوان + تحديث ===== */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>
          <i className="bi bi-speedometer2 me-2"></i> لوحة التحكم
        </h2>
        <button
          className="btn btn-outline-primary btn-sm"
          onClick={() => dispatch(fetchDashboardStats())}
        >
          <i className="bi bi-arrow-clockwise me-1"></i> تحديث
        </button>
      </div>

      {/* ===== شريط KPI مختصر (أرقام سريعة) ===== */}
      <div className="row mb-3">
        {[
          { label: "الطلاب", value: stats.students, icon: "bi-people-fill", color: "primary", to: "/students" },
          { label: "المعلمون", value: stats.teachers, icon: "bi-person-badge-fill", color: "success", to: "/teachers" },
          { label: "الامتحانات", value: stats.exams, icon: "bi-journal-check", color: "dark", to: "/exams" },
          { label: "العلامات", value: stats.marks, icon: "bi-pencil-square", color: "info", to: "/marks" },
        ].map((kpi) => (
          <div className="col-lg-3 col-6 mb-2" key={kpi.label}>
            <Link to={kpi.to} className="text-decoration-none">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body d-flex align-items-center justify-content-between">
                  <div>
                    <h3 className={`text-${kpi.color} mb-0 fw-bold`}>{kpi.value}</h3>
                    <small className="text-muted">{kpi.label}</small>
                  </div>
                  <i className={`bi ${kpi.icon} fs-2 text-${kpi.color} opacity-25`}></i>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* ===== Bar Chart: أعداد الكيانات ===== */}
      <div className="card mb-3">
        <div className="card-header bg-primary text-white">
          <h3 className="card-title mb-0">
            <i className="bi bi-bar-chart-fill me-2"></i> نظرة عامة على الكيانات
          </h3>
        </div>
        <div className="card-body">
          <div dir="ltr" style={{ width: "100%", height: 320 }}>
            <ResponsiveContainer>
              <BarChart
                data={entityData}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 20, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={{ fontSize: 13 }}
                  orientation="right"
                />
                <Tooltip content={<ArabicTooltip />} cursor={{ fill: "#f0f0f0" }} />
                <Bar dataKey="value" name="العدد" radius={[0, 6, 6, 0]}>
                  {entityData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ===== Pie Charts: الجنس + الحضور ===== */}
      <div className="row mb-3">
        {/* توزيع الجنس */}
        <div className="col-lg-6 mb-3">
          <div className="card h-100">
            <div className="card-header bg-info text-white">
              <h3 className="card-title mb-0">
                <i className="bi bi-gender-ambiguous me-2"></i> توزيع الطلاب حسب الجنس
              </h3>
            </div>
            <div className="card-body">
              {totalStudents === 0 ? (
                <div className="alert alert-info text-center mb-0">لا يوجد طلاب</div>
              ) : (
                <>
                  <div dir="ltr" style={{ width: "100%", height: 240 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={genderData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={85}
                          label={(e) => `${e.name}: ${e.value}`}
                          labelLine={false}
                        >
                          {genderData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<ArabicTooltip />} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="d-flex justify-content-around mt-2">
                    <div className="text-center">
                      <h4 className="text-primary mb-0">{stats.maleStudents}</h4>
                      <small className="text-muted">
                        ذكور (
                        {totalStudents > 0
                          ? Math.round((stats.maleStudents / totalStudents) * 100)
                          : 0}
                        %)
                      </small>
                    </div>
                    <div className="text-center">
                      <h4 className="mb-0" style={{ color: COLORS.female }}>
                        {stats.femaleStudents}
                      </h4>
                      <small className="text-muted">
                        إناث (
                        {totalStudents > 0
                          ? Math.round((stats.femaleStudents / totalStudents) * 100)
                          : 0}
                        %)
                      </small>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* الحضور اليوم */}
        <div className="col-lg-6 mb-3">
          <div className="card h-100">
            <div className="card-header bg-success text-white">
              <h3 className="card-title mb-0">
                <i className="bi bi-calendar-check me-2"></i> الحضور اليوم
              </h3>
            </div>
            <div className="card-body">
              {stats.todayAttendance === 0 ? (
                <div className="alert alert-info text-center mb-0">
                  لا توجد سجلات حضور لليوم
                </div>
              ) : (
                <>
                  <div dir="ltr" style={{ width: "100%", height: 240 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={attendanceData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={85}
                          paddingAngle={3}
                          label={(e) => `${e.name}: ${e.value}`}
                          labelLine={false}
                        >
                          {attendanceData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<ArabicTooltip />} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="fw-bold">نسبة الحضور</span>
                      <span className="fw-bold">{attendanceRate}%</span>
                    </div>
                    <div className="progress" style={{ height: 18 }}>
                      <div
                        className="progress-bar bg-success"
                        style={{ width: `${attendanceRate}%` }}
                      >
                        {attendanceRate}%
                      </div>
                    </div>
                  </div>
                  <Link
                    to="/attendance"
                    className="btn btn-sm btn-outline-success w-100 mt-2"
                  >
                    <i className="bi bi-arrow-left me-1"></i> عرض تفاصيل الحضور
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===== آخر الطلاب + الامتحانات القادمة ===== */}
      <div className="row">
        <div className="col-lg-6 mb-3">
          <div className="card h-100">
            <div className="card-header bg-primary text-white">
              <h3 className="card-title mb-0">
                <i className="bi bi-person-plus-fill me-2"></i> آخر الطلاب المسجلين
              </h3>
            </div>
            <div className="card-body p-0">
              {recentStudents.length === 0 ? (
                <div className="alert alert-info text-center m-3">لا يوجد طلاب</div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-striped mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>#</th>
                        <th>الاسم</th>
                        <th>الشعبة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentStudents.map((s, i) => (
                        <tr key={s.documentId}>
                          <td>{i + 1}</td>
                          <td>
                            <Link
                              to={`/students/${s.documentId}`}
                              className="text-decoration-none fw-bold"
                            >
                              {studentName(s)}
                            </Link>
                          </td>
                          <td>
                            <small>
                              {s.section?.name || "—"}
                              {s.section?.class_room?.name && (
                                <span className="text-muted d-block">
                                  {s.section.class_room.name}
                                </span>
                              )}
                            </small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="card-footer">
              <Link to="/students" className="btn btn-sm btn-outline-primary w-100">
                <i className="bi bi-arrow-left me-1"></i> عرض كل الطلاب
              </Link>
            </div>
          </div>
        </div>

        <div className="col-lg-6 mb-3">
          <div className="card h-100">
            <div className="card-header bg-warning text-dark">
              <h3 className="card-title mb-0">
                <i className="bi bi-calendar-event me-2"></i> الامتحانات القادمة
              </h3>
            </div>
            <div className="card-body p-0">
              {upcomingExams.length === 0 ? (
                <div className="alert alert-info text-center m-3">
                  لا توجد امتحانات قادمة
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-striped mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>#</th>
                        <th>الامتحان</th>
                        <th>التاريخ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingExams.map((ex, i) => (
                        <tr key={ex.documentId}>
                          <td>{i + 1}</td>
                          <td>
                            <Link
                              to={`/exams/${ex.documentId}`}
                              className="text-decoration-none fw-bold"
                            >
                              {ex.title}
                            </Link>
                            <small className="text-muted d-block">
                              {ex.subject?.name || "—"}
                            </small>
                          </td>
                          <td>
                            <span className="badge bg-warning text-dark">
                              {formatDate(ex.exam_date)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="card-footer">
              <Link to="/exams" className="btn btn-sm btn-outline-warning w-100">
                <i className="bi bi-arrow-left me-1"></i> عرض كل الامتحانات
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;