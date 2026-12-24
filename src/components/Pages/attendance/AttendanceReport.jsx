import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAttendanceByMonth } from "../../../features/attendance/attendanceSlice";
import { fetchSections } from "../../../features/sections/sectionsSlice";
import * as XLSX from "xlsx";  // ✅ مكتبة Excel
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";  // ✅ مكتبة الرسوم البيانية

const MONTHS = [
  { value: 1, label: "يناير" },
  { value: 2, label: "فبراير" },
  { value: 3, label: "مارس" },
  { value: 4, label: "أبريل" },
  { value: 5, label: "مايو" },
  { value: 6, label: "يونيو" },
  { value: 7, label: "يوليو" },
  { value: 8, label: "أغسطس" },
  { value: 9, label: "سبتمبر" },
  { value: 10, label: "أكتوبر" },
  { value: 11, label: "نوفمبر" },
  { value: 12, label: "ديسمبر" },
];

// ✅ ألوان ثابتة للـ Chart
const CHART_COLORS = {
  present: "#198754",   // أخضر
  absent: "#dc3545",    // أحمر
  late: "#ffc107",      // أصفر
  excused: "#0dcaf0",   // سماوي
};

const studentName = (s) =>
  [s?.first_name, s?.middle_name, s?.last_name].filter(Boolean).join(" ");

// ✅ Tooltip عربي مخصص للـ Charts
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

function AttendanceReport() {
  const dispatch = useDispatch();
  const { monthlyReport, reportMeta, loading, error } = useSelector(
  (state) => state.attendance
);
  const { sections } = useSelector((state) => state.sections);

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);
  const [sectionId, setSectionId] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchSections());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchAttendanceByMonth({ year, month, sectionId }));
  }, [dispatch, year, month, sectionId]);

  // ===== تجميع الإحصائيات لكل طالب =====
// ✅ البيانات تأتي مجمّعة من Strapi مباشرة
const studentStats = useMemo(() => {
  return (monthlyReport || []).map((s) => ({
    ...s,
    student: {
      ...s.student,
      // نحتفظ بالبيانات كما هي
    },
  }));
}, [monthlyReport]);
  // ===== الفلترة بالبحث =====
  const filteredStats = useMemo(() => {
    if (!search) return studentStats;
    const q = search.toLowerCase();
    return studentStats.filter((s) => {
      const name = studentName(s.student).toLowerCase();
      const reg = (s.student?.reg_number || "").toLowerCase();
      return name.includes(q) || reg.includes(q);
    });
  }, [studentStats, search]);

  // ===== الإحصائيات العامة =====
// ✅ الإحصائيات جاهزة من Strapi
const summary = reportMeta?.summary || {
  total: 0,
  present: 0,
  absent: 0,
  late: 0,
  excused: 0,
  rate: 0,
};


  // ✅ ===== بيانات Chart: التوزيع العام (Pie) =====
  const distributionData = useMemo(
    () => [
      { name: "حاضر", value: summary.present, color: CHART_COLORS.present },
      { name: "غائب", value: summary.absent, color: CHART_COLORS.absent },
      { name: "متأخر", value: summary.late, color: CHART_COLORS.late },
      { name: "بعذر", value: summary.excused, color: CHART_COLORS.excused },
    ].filter((d) => d.value > 0),  // ← إخفاء الأقسام الصفرية
    [summary]
  );

  // ✅ ===== بيانات Chart: نسب الطلاب (Bar) =====
  const studentsChartData = useMemo(
    () =>
      filteredStats.map((s) => ({
        name: studentName(s.student),
        rate: s.total > 0 ? Math.round(((s.present + s.late) / s.total) * 100) : 0,
        present: s.present,
        absent: s.absent,
        late: s.late,
      })),
    [filteredStats]
  );

  const monthName = MONTHS.find((m) => m.value === month)?.label || "";

  // ✅ ===== تصدير إلى Excel =====
  const handleExportExcel = () => {
    if (filteredStats.length === 0) {
      alert("لا توجد بيانات للتصدير");
      return;
    }

    // 1️⃣ بناء بيانات التقرير (الصفوف)
    const rows = filteredStats.map((s, i) => {
      const rate =
        s.total > 0
          ? Math.round(((s.present + s.late) / s.total) * 100)
          : 0;
      return {
        "#": i + 1,
        "اسم الطالب": studentName(s.student),
        "رقم التسجيل": s.student?.reg_number || "",
        "الشعبة": s.section?.name || "",
        "الصف": s.section?.class_room?.name || "",
        "حاضر": s.present,
        "غائب": s.absent,
        "متأخر": s.late,
        "بعذر": s.excused,
        "الإجمالي": s.total,
        "نسبة الحضور %": rate,
      };
    });

    // 2️⃣ إضافة صف الملخص في النهاية
    rows.push({});  // صف فارغ للفصل
    rows.push({
      "#": "",
      "اسم الطالب": "الإجمالي",
      "رقم التسجيل": "",
      "الشعبة": "",
      "الصف": "",
      "حاضر": summary.present,
      "غائب": summary.absent,
      "متأخر": summary.late,
      "بعذر": summary.excused,
      "الإجمالي": summary.total,
      "نسبة الحضور %": summary.rate,
    });

    // 3️⃣ إنشاء ورقة Excel
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // 4️⃣ ضبط عرض الأعمدة (اختياري لكن مهم للعرض)
    worksheet["!cols"] = [
      { wch: 5 },   // #
      { wch: 25 },  // اسم الطالب
      { wch: 15 },  // رقم التسجيل
      { wch: 15 },  // الشعبة
      { wch: 15 },  // الصف
      { wch: 8 },   // حاضر
      { wch: 8 },   // غائب
      { wch: 8 },   // متأخر
      { wch: 8 },   // بعذر
      { wch: 10 },  // الإجمالي
      { wch: 15 },  // نسبة الحضور
    ];

    // 5️⃣ إنشاء ملف Excel
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "تقرير الحضور");

    // 6️⃣ تحميل الملف
    const fileName = `تقرير_الحضور_${monthName}_${year}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  return (
    <div className="container-fluid mt-3">
      {/* ===== العنوان ===== */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>
          <i className="bi bi-calendar-month me-2"></i>
          تقرير الحضور الشهري
        </h2>
        <div className="d-flex gap-2">
          {/* ✅ زر تصدير Excel */}
          <button
            className="btn btn-success btn-sm"
            onClick={handleExportExcel}
            disabled={filteredStats.length === 0}
          >
            <i className="bi bi-file-earmark-excel me-1"></i>
            تصدير Excel
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => window.print()}
          >
            <i className="bi bi-printer-fill me-1"></i>
            طباعة
          </button>
        </div>
      </div>

{/* ===== الفلاتر ===== */}
<div className="card mb-3">
  <div className="card-body">
    <div className="row g-3 align-items-end">
      {/* ✅ أزرار سريعة */}
      <div className="col-12">
        <div className="btn-group">
          <button
            className="btn btn-outline-primary btn-sm"
            onClick={() => {
              setYear(2025);
              setMonth(12);
            }}
          >
            <i className="bi bi-calendar-check me-1"></i>
            ديسمبر 2025
          </button>
          <button
            className="btn btn-outline-primary btn-sm"
            onClick={() => {
              setYear(2025);
              setMonth(11);
            }}
          >
            نوفمبر 2025
          </button>
          <button
            className="btn btn-outline-primary btn-sm"
            onClick={() => {
              setYear(2025);
              setMonth(10);
            }}
          >
            أكتوبر 2025
          </button>
          <button
            className="btn btn-outline-secondary btn-sm"
            onClick={() => {
              setYear(currentYear);
              setMonth(currentMonth);
            }}
          >
            <i className="bi bi-calendar3 me-1"></i>
            الشهر الحالي
          </button>
        </div>
      </div>

      <div className="col-md-3">
        <label className="form-label">السنة</label>
        <select
          className="form-select"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
        >
          {/* ✅ قائمة سنوات تغطي بياناتك */}
          {[2024, 2025, 2026, 2027].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <div className="col-md-3">
        <label className="form-label">الشهر</label>
        <select
          className="form-select"
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
        >
          {MONTHS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      <div className="col-md-3">
        <label className="form-label">الشعبة (اختياري)</label>
        <select
          className="form-select"
          value={sectionId}
          onChange={(e) => setSectionId(e.target.value)}
        >
          <option value="">كل الشعب</option>
          {(sections || []).map((s) => (
            <option key={s.documentId} value={s.documentId}>
              {s.name}
              {s.class_room?.name ? ` / ${s.class_room.name}` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="col-md-3">
        <label className="form-label">بحث</label>
        <input
          type="text"
          className="form-control"
          placeholder="ابحث بالاسم أو الرقم..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
    </div>
  </div>
</div>

      {/* ===== الإحصائيات العامة ===== */}
      <div className="row mb-3">
        <div className="col-lg-2 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{summary.total}</h3>
              <p>إجمالي السجلات</p>
            </div>
            <div className="icon">
              <i className="bi bi-clipboard-data"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-success">
            <div className="inner">
              <h3>{summary.present}</h3>
              <p>حضور</p>
            </div>
            <div className="icon">
              <i className="bi bi-check-circle-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-danger">
            <div className="inner">
              <h3>{summary.absent}</h3>
              <p>غياب</p>
            </div>
            <div className="icon">
              <i className="bi bi-x-circle-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{summary.late}</h3>
              <p>تأخر</p>
            </div>
            <div className="icon">
              <i className="bi bi-clock-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{summary.excused}</h3>
              <p>أعذار</p>
            </div>
            <div className="icon">
              <i className="bi bi-file-earmark-check-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-2 col-6">
          <div className="small-box bg-dark">
            <div className="inner">
              <h3>{summary.rate}%</h3>
              <p>نسبة الحضور</p>
            </div>
            <div className="icon">
              <i className="bi bi-graph-up"></i>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ ===== الرسوم البيانية ===== */}
      <div className="row mb-3">
        {/* Pie Chart: التوزيع العام */}
        <div className="col-lg-5 mb-3">
          <div className="card h-100">
            <div className="card-header bg-info text-white">
              <h3 className="card-title mb-0">
                <i className="bi bi-pie-chart-fill me-2"></i>
                توزيع الحضور العام
              </h3>
            </div>
            <div className="card-body">
              {distributionData.length === 0 ? (
                <div className="alert alert-info text-center mb-0">
                  لا توجد بيانات للعرض
                </div>
              ) : (
                <div dir="ltr" style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={distributionData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label={(e) => `${e.name}: ${e.value}`}
                        labelLine={false}
                      >
                        {distributionData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<ArabicTooltip />} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bar Chart: نسب الطلاب */}
        <div className="col-lg-7 mb-3">
          <div className="card h-100">
            <div className="card-header bg-primary text-white">
              <h3 className="card-title mb-0">
                <i className="bi bi-bar-chart-fill me-2"></i>
                نسب الحضور للطلاب
              </h3>
            </div>
            <div className="card-body">
              {studentsChartData.length === 0 ? (
                <div className="alert alert-info text-center mb-0">
                  لا توجد بيانات للعرض
                </div>
              ) : (
                <div dir="ltr" style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart
                      data={studentsChartData}
                      layout="vertical"
                      margin={{ top: 10, right: 30, left: 80, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis
                        type="number"
                        domain={[0, 100]}
                        tick={{ fontSize: 12 }}
                        label={{
                          value: "النسبة %",
                          position: "insideBottom",
                          offset: -5,
                        }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={80}
                        tick={{ fontSize: 11 }}
                        orientation="right"
                      />
                      <Tooltip content={<ArabicTooltip />} />
                      <Bar dataKey="rate" name="نسبة الحضور" radius={[0, 6, 6, 0]}>
                        {studentsChartData.map((entry, i) => (
                          <Cell
                            key={i}
                            fill={
                              entry.rate >= 75
                                ? CHART_COLORS.present
                                : entry.rate >= 50
                                ? CHART_COLORS.late
                                : CHART_COLORS.absent
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===== جدول التقرير ===== */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title mb-0">
            <i className="bi bi-table me-2"></i>
            تفاصيل الحضور — {monthName} {year}
          </h3>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="alert alert-info d-flex align-items-center gap-2">
              <span className="spinner-border spinner-border-sm"></span>
              جاري تحميل التقرير...
            </div>
          ) : error ? (
            <div className="alert alert-danger">خطأ: {error}</div>
          ) : filteredStats.length === 0 ? (
            <div className="alert alert-warning text-center">
              {monthlyReport.length === 0
                ? "لا توجد سجلات حضور لهذا الشهر"
                : "لا توجد نتائج مطابقة للبحث"}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-striped table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>الطالب</th>
                    <th>الشعبة</th>
                    <th>حاضر</th>
                    <th>غائب</th>
                    <th>متأخر</th>
                    <th>بعذر</th>
                    <th>الإجمالي</th>
                    <th>نسبة الحضور</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStats.map((s, i) => {
                    const rate =
                      s.total > 0
                        ? Math.round(((s.present + s.late) / s.total) * 100)
                        : 0;
                    return (
                      <tr key={s.student.documentId}>
                        <td>{i + 1}</td>
                        <td>
                          <strong>{studentName(s.student)}</strong>
                          {s.student.reg_number && (
                            <small className="text-muted d-block">
                              {s.student.reg_number}
                            </small>
                          )}
                        </td>
                        <td>
                          {s.section?.name || "—"}
                          {s.section?.class_room?.name && (
                            <small className="text-muted d-block">
                              {s.section.class_room.name}
                            </small>
                          )}
                        </td>
                        <td>
                          <span className="badge bg-success">{s.present}</span>
                        </td>
                        <td>
                          <span className="badge bg-danger">{s.absent}</span>
                        </td>
                        <td>
                          <span className="badge bg-warning text-dark">
                            {s.late}
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-info">{s.excused}</span>
                        </td>
                        <td>
                          <span className="badge bg-dark">{s.total}</span>
                        </td>
                        <td>
                          <div className="progress" style={{ height: 10 }}>
                            <div
                              className={`progress-bar ${
                                rate >= 75
                                  ? "bg-success"
                                  : rate >= 50
                                  ? "bg-warning"
                                  : "bg-danger"
                              }`}
                              style={{ width: `${rate}%` }}
                            ></div>
                          </div>
                          <small className="fw-bold">{rate}%</small>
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

export default AttendanceReport;