import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { fetchStudentById } from "../../../features/students/studentsSlice";

// ===== حالات الطالب بكلاسات بوتستراب =====
const STATUS = {
  active: { label: "نشط", cls: "bg-success", icon: "bi-check-circle-fill" },
  graduated: { label: "متخرج", cls: "bg-info", icon: "bi-mortarboard-fill" },
  transferred: { label: "منقول", cls: "bg-warning text-dark", icon: "bi-arrow-left-right" },
  suspended: { label: "موقوف", cls: "bg-danger", icon: "bi-pause-circle-fill" },
};
const STATUS_FALLBACK = {
  label: "غير محدد",
  cls: "bg-secondary",
  icon: "bi-question-circle-fill",
};

// ===== حساب العمر من تاريخ الميلاد =====
const calcAge = (birthday) => {
  if (!birthday) return null;
  const b = new Date(birthday);
  if (Number.isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age >= 0 && age < 120 ? age : null;
};

// ===== تنسيق التاريخ بالعربية =====
const formatDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("ar", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
};

const StudentDetails = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { student, loading, error } = useSelector((state) => state.students);
  const [failedAvatar, setFailedAvatar] = useState(null);

  useEffect(() => {
    dispatch(fetchStudentById(id));
  }, [dispatch, id]);

  // ===== نسخ أي قيمة إلى الحافظة مع إشعار =====
  const copyValue = async (value, label) => {
    if (!value) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(String(value));
      } else {
        const ta = document.createElement("textarea");
        ta.value = String(value);
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      toast.success(`تم نسخ ${label} ✓`);
    } catch {
      toast.error("تعذّر النسخ إلى الحافظة");
    }
  };

  // ===== حالة التحميل =====
  if (loading) {
    return (
      <div className="container-fluid mt-3">
        <div className="alert alert-info d-flex align-items-center gap-2">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          جاري تحميل ملف الطالب...
        </div>
      </div>
    );
  }

  // ===== حالة الخطأ =====
  if (error) {
    return (
      <div className="container-fluid mt-3">
        <div className="alert alert-danger">
          <h5 className="alert-heading">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            تعذّر تحميل ملف الطالب
          </h5>
          <p className="mb-2">{error}</p>
          <hr />
          <div className="d-flex gap-2">
            <button
              className="btn btn-sm btn-danger"
              onClick={() => dispatch(fetchStudentById(id))}
            >
              <i className="bi bi-arrow-clockwise me-1"></i>
              إعادة المحاولة
            </button>
            <Link to="/students" className="btn btn-sm btn-outline-secondary">
              العودة للطلاب
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ===== الطالب غير موجود =====
  if (!student) {
    return (
      <div className="container-fluid mt-3">
        <div className="alert alert-warning">
          <i className="bi bi-person-x-fill me-2"></i>
          الطالب غير موجود — قد يكون السجل محذوفاً أو الرابط غير صحيح.
          <Link to="/students" className="btn btn-sm btn-outline-secondary ms-3">
            العودة للطلاب
          </Link>
        </div>
      </div>
    );
  }

  // ===== البيانات المشتقة =====
  const fullName = [student.first_name, student.middle_name, student.last_name]
    .filter(Boolean)
    .join(" ");
  const section = student.section;
  const classroom = section?.class_room;
  const stage = classroom?.educational_stage;
  const teachers = section?.teachers || [];
  const status = STATUS[student.student_status] || STATUS_FALLBACK;
  const age = calcAge(student.birthday);
  const birthdayLabel = formatDate(student.birthday);
  const initials =
    `${student.first_name?.[0] || ""}${student.last_name?.[0] || ""}` || "؟";
  const sexLabel =
    student.sex === "male" ? "ذكر" : student.sex === "female" ? "أنثى" : "غير محدد";
  const sexIcon =
    student.sex === "male"
      ? "bi-gender-male"
      : student.sex === "female"
      ? "bi-gender-female"
      : "bi-gender-ambiguous";
  const father = student.father;
  const avatarBroken = student.avatar && failedAvatar === student.avatar;

  return (
    <div className="container-fluid mt-3">
      {/* ===== شريط العنوان والأزرار ===== */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h2 className="mb-0">
          <i className="bi bi-person-badge-fill me-2"></i>
          ملف الطالب
        </h2>
        <div className="d-flex gap-2 flex-wrap">
          {/* ✅ زر كشف الحساب المالي — جديد */}
          <Link
            to={`/students/${student.documentId}/financial-statement`}
            className="btn btn-success btn-sm"
            title="كشف الحساب المالي"
          >
            <i className="bi bi-file-earmark-bar-graph me-1"></i>
            كشف الحساب
          </Link>
          <Link
            to={`/students/edit/${student.documentId || id}`}
            className="btn btn-warning btn-sm"
          >
            <i className="bi bi-pencil-square me-1"></i>
            تعديل
          </Link>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => window.print()}
          >
            <i className="bi bi-printer-fill me-1"></i>
            طباعة
          </button>
          <Link to="/students" className="btn btn-outline-secondary btn-sm">
            <i className="bi bi-arrow-right me-1"></i>
            العودة للطلاب
          </Link>
        </div>
      </div>

      {/* ===== المسار الهرمي: مرحلة ← صف ← شعبة ← طالب ===== */}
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
                {fullName}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {/* ===== بطاقة هوية الطالب ===== */}
      <div className="card mb-3">
        <div className="card-body">
          <div className="d-flex align-items-center flex-wrap gap-3">
            {student.avatar && !avatarBroken ? (
              <img
                src={student.avatar}
                alt={fullName}
                className="rounded-circle border border-3 border-primary"
                style={{ width: 90, height: 90, objectFit: "cover" }}
                onError={() => setFailedAvatar(student.avatar)}
              />
            ) : (
              <div
                className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold fs-3"
                style={{ width: 90, height: 90 }}
              >
                {initials}
              </div>
            )}
            <div>
              <h3 className="mb-2 fw-bold">{fullName || "طالب بدون اسم"}</h3>
              <div className="d-flex flex-wrap gap-2 align-items-center">
                <span className="badge bg-dark fs-6">
                  <i className="bi bi-hash me-1"></i>
                  {student.reg_number || "بدون رقم"}
                </span>
                {student.reg_number && (
                  <button
                    className="btn btn-sm btn-outline-dark"
                    title="نسخ رقم التسجيل"
                    onClick={() => copyValue(student.reg_number, "رقم التسجيل")}
                  >
                    <i className="bi bi-clipboard"></i>
                  </button>
                )}
                <span className={`badge ${status.cls} fs-6`}>
                  <i className={`bi ${status.icon} me-1`}></i>
                  {status.label}
                </span>
                <span className="badge bg-secondary fs-6">
                  <i className={`bi ${sexIcon} me-1`}></i>
                  {sexLabel}
                </span>
                {section?.documentId && (
                  <Link
                    to={`/sections/${section.documentId}`}
                    className="badge bg-info fs-6 text-decoration-none"
                  >
                    <i className="bi bi-diagram-3-fill me-1"></i>
                    {section.name}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== صناديق المؤشرات ===== */}
      <div className="row mb-3">
        <div className="col-lg-3 col-6">
          <div className="small-box bg-info">
            <div className="inner">
              <h3>{age !== null ? age : "—"}</h3>
              <p>العمر {age !== null ? "سنة" : ""}</p>
            </div>
            <div className="icon">
              <i className="bi bi-cake2-fill"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className={`small-box ${status.cls}`}>
            <div className="inner">
              <h3>{status.label}</h3>
              <p>الحالة الدراسية</p>
            </div>
            <div className="icon">
              <i className={`bi ${status.icon}`}></i>
            </div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-primary">
            <div className="inner">
              <h3>{student.reg_number || "—"}</h3>
              <p>رقم التسجيل</p>
            </div>
            <div className="icon">
              <i className="bi bi-hash"></i>
            </div>
          </div>
        </div>
        <div className="col-lg-3 col-6">
          <div className="small-box bg-warning">
            <div className="inner">
              <h3>{section?.name || "غير محدد"}</h3>
              <p>{section?.code ? `الرمز ${section.code}` : "الشعبة الحالية"}</p>
            </div>
            <div className="icon">
              <i className="bi bi-diagram-3-fill"></i>
            </div>
            {section?.documentId && (
              <Link
                to={`/sections/${section.documentId}`}
                className="small-box-footer"
              >
                تفاصيل الشعبة <i className="bi bi-arrow-left-circle ms-1"></i>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ===== البطاقات التفصيلية ===== */}
      <div className="row">
        {/* المعلومات الشخصية */}
        <div className="col-lg-4 mb-3">
          <div className="card h-100">
            <div className="card-header">
              <h3 className="card-title">
                <i className="bi bi-person-vcard-fill me-2"></i>
                المعلومات الشخصية
              </h3>
            </div>
            <div className="card-body p-0">
              <ul className="list-group list-group-flush">
                <li className="list-group-item d-flex justify-content-between align-items-center">
                  <span className="text-muted">
                    <i className="bi bi-person-fill me-2"></i>الاسم الأول
                  </span>
                  <strong>{student.first_name || "—"}</strong>
                </li>
                <li className="list-group-item d-flex justify-content-between align-items-center">
                  <span className="text-muted">
                    <i className="bi bi-person-fill me-2"></i>الاسم الأوسط
                  </span>
                  <strong>{student.middle_name || "—"}</strong>
                </li>
                <li className="list-group-item d-flex justify-content-between align-items-center">
                  <span className="text-muted">
                    <i className="bi bi-person-fill me-2"></i>اسم العائلة
                  </span>
                  <strong>{student.last_name || "—"}</strong>
                </li>
                <li className="list-group-item d-flex justify-content-between align-items-center">
                  <span className="text-muted">
                    <i className={`bi ${sexIcon} me-2`}></i>الجنس
                  </span>
                  <strong>{sexLabel}</strong>
                </li>
                <li className="list-group-item d-flex justify-content-between align-items-center">
                  <span className="text-muted">
                    <i className="bi bi-calendar-event-fill me-2"></i>تاريخ الميلاد
                  </span>
                  <strong>{birthdayLabel || "غير مسجل"}</strong>
                </li>
                {student.address && (
                  <li className="list-group-item d-flex justify-content-between align-items-center">
                    <span className="text-muted">
                      <i className="bi bi-geo-alt-fill me-2"></i>العنوان
                    </span>
                    <strong>{student.address}</strong>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* بيانات التواصل */}
        <div className="col-lg-4 mb-3">
          <div className="card h-100">
            <div className="card-header">
              <h3 className="card-title">
                <i className="bi bi-chat-dots-fill me-2"></i>
                بيانات التواصل
              </h3>
            </div>
            <div className="card-body p-0">
              <ul className="list-group list-group-flush">
                <li className="list-group-item d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <span className="text-muted">
                    <i className="bi bi-telephone-fill me-2"></i>رقم الهاتف
                  </span>
                  <span className="d-flex align-items-center gap-2">
                    <strong>{student.phone || "غير مسجل"}</strong>
                    {student.phone && (
                      <>
                        <a
                          href={`tel:${student.phone}`}
                          className="btn btn-sm btn-outline-success"
                          title="اتصال"
                        >
                          <i className="bi bi-telephone-outbound-fill"></i>
                        </a>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          title="نسخ الرقم"
                          onClick={() => copyValue(student.phone, "رقم الهاتف")}
                        >
                          <i className="bi bi-clipboard"></i>
                        </button>
                      </>
                    )}
                  </span>
                </li>
                <li className="list-group-item d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <span className="text-muted">
                    <i className="bi bi-envelope-fill me-2"></i>البريد الإلكتروني
                  </span>
                  <span className="d-flex align-items-center gap-2">
                    <strong>{student.email || "غير مسجل"}</strong>
                    {student.email && (
                      <>
                        <a
                          href={`mailto:${student.email}`}
                          className="btn btn-sm btn-outline-success"
                          title="مراسلة"
                        >
                          <i className="bi bi-send-fill"></i>
                        </a>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          title="نسخ البريد"
                          onClick={() => copyValue(student.email, "البريد الإلكتروني")}
                        >
                          <i className="bi bi-clipboard"></i>
                        </button>
                      </>
                    )}
                  </span>
                </li>
                {!student.phone && !student.email && (
                  <li className="list-group-item text-muted">
                    <i className="bi bi-info-circle me-2"></i>
                    لا توجد بيانات تواصل مسجلة لهذا الطالب.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* ولي الأمر */}
        <div className="col-lg-4 mb-3">
          <div className="card h-100">
            <div className="card-header">
              <h3 className="card-title">
                <i className="bi bi-people-fill me-2"></i>
                ولي الأمر
              </h3>
            </div>
            <div className="card-body p-0">
              {father ? (
                <ul className="list-group list-group-flush">
                  <li className="list-group-item d-flex justify-content-between align-items-center">
                    <span className="text-muted">
                      <i className="bi bi-person-badge-fill me-2"></i>الاسم
                    </span>
                    <strong>{father.name || "—"}</strong>
                  </li>
                  <li className="list-group-item d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <span className="text-muted">
                      <i className="bi bi-telephone-fill me-2"></i>هاتف ولي الأمر
                    </span>
                    <span className="d-flex align-items-center gap-2">
                      <strong>{father.phone || "غير مسجل"}</strong>
                      {father.phone && (
                        <>
                          <a
                            href={`tel:${father.phone}`}
                            className="btn btn-sm btn-outline-success"
                            title="اتصال"
                          >
                            <i className="bi bi-telephone-outbound-fill"></i>
                          </a>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            title="نسخ الرقم"
                            onClick={() => copyValue(father.phone, "هاتف ولي الأمر")}
                          >
                            <i className="bi bi-clipboard"></i>
                          </button>
                        </>
                      )}
                    </span>
                  </li>
                </ul>
              ) : (
                <div className="card-body text-muted">
                  <i className="bi bi-person-x me-2"></i>
                  لا يوجد ولي أمر مرتبط بهذا الطالب.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* المسار الدراسي وتفاصيل الشعبة */}
        <div className="col-12 mb-3">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <i className="bi bi-mortarboard-fill me-2"></i>
                المسار الدراسي وتفاصيل الشعبة
              </h3>
            </div>
            <div className="card-body">
              <div className="row g-3 mb-3">
                <div className="col-6 col-md-3">
                  <small className="text-muted d-block mb-1">المرحلة الدراسية</small>
                  {stage?.documentId ? (
                    <Link to={`/stages/${stage.documentId}`} className="fw-bold">
                      {stage.name}
                    </Link>
                  ) : (
                    <strong>غير محدد</strong>
                  )}
                </div>
                <div className="col-6 col-md-3">
                  <small className="text-muted d-block mb-1">الصف</small>
                  {classroom?.documentId ? (
                    <Link to={`/classrooms/${classroom.documentId}`} className="fw-bold">
                      {classroom.name}
                    </Link>
                  ) : (
                    <strong>غير محدد</strong>
                  )}
                </div>
                <div className="col-6 col-md-3">
                  <small className="text-muted d-block mb-1">الشعبة</small>
                  {section?.documentId ? (
                    <Link to={`/sections/${section.documentId}`} className="fw-bold">
                      {section.name}
                    </Link>
                  ) : (
                    <strong>غير محدد</strong>
                  )}
                  {section?.code && (
                    <span className="badge bg-light text-dark border ms-2">
                      {section.code}
                    </span>
                  )}
                </div>
                <div className="col-6 col-md-3">
                  <small className="text-muted d-block mb-1">سعة الشعبة</small>
                  <strong>
                    {section?.capacity ? `${section.capacity} طالبًا` : "غير محدد"}
                  </strong>
                </div>
              </div>
              <hr />
              <h6 className="fw-bold mb-2">
                <i className="bi bi-person-check-fill me-2 text-success"></i>
                معلمو الشعبة ({teachers.length})
              </h6>
              {teachers.length ? (
                teachers.map((t) => (
                  <span key={t.documentId} className="badge bg-success me-1 mb-1">
                    {t.name}
                  </span>
                ))
              ) : (
                <span className="badge bg-warning text-dark">بدون معلم</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDetails;