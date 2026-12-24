import { useEffect, useState } from "react";
import { useForm, Controller, useWatch } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  addStudent,
  updateStudent,
} from "../../features/students/studentsSlice";
import { fetchSections } from "../../features/sections/sectionsSlice";
import { fetchStages } from "../../features/stages/stagesSlice";
import { fetchParents } from "../../features/parents/parentsSlice";
import toast from "react-hot-toast";
// ✅ صور حقيقية مصنفة: men / women — دقة جنسية 100%
function buildAvatar(regNumber, sex) {
  const num = parseInt(String(regNumber || "").split("-")[1] || "0", 10) || 0;
  const idx = num % 100;                          // 0..99 لكل جنس
  const folder = sex === "female" ? "women" : "men";
  return `https://randomuser.me/api/portraits/${folder}/${idx}.jpg`;
}
// ✅ منتقي ولي أمر
export function ParentPicker({ label, value, onChange, parents }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = parents.find((p) => p.documentId === value);
  const results =
    query.length >= 2 && !selected
      ? parents
          .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 8)
      : [];

  return (
    <div className="mb-2 position-relative">
      <label className="form-label">{label}</label>
      <input
        className="form-control"
        placeholder="اكتب اسمين للبحث..."
        value={selected ? selected.name : query}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        onChange={(e) => {
          onChange("");
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {open && results.length > 0 && (
        <div
          className="list-group position-absolute w-100"
          style={{ zIndex: 1000, maxHeight: 200, overflowY: "auto" }}
        >
          {results.map((p) => (
            <button
              key={p.documentId}
              type="button"
              className="list-group-item list-group-item-action"
              onClick={() => {
                onChange(p.documentId);
                setQuery("");
                setOpen(false);
              }}
            >
              {p.name}{" "}
              <small className="text-muted">({p.phone || "بدون هاتف"})</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ✅ دالة مساعدة: بناء القيم الابتدائية من الطالب (مصدر واحد للحقيقة)
function buildInitialValues(student) {
  return {
    first_name: student?.first_name || "",
    middle_name: student?.middle_name || "",
    last_name: student?.last_name || "",
    reg_number: student?.reg_number || "",
    student_status: student?.student_status || "active",
    sex: student?.sex || "male",
    birthday: student?.birthday ? student.birthday.slice(0, 10) : "",
    phone: student?.phone || "",
    email: student?.email || "",
    password: "",
    address: student?.address || "",
    stage: student?.section?.class_room?.educational_stage?.documentId || "",
    section: student?.section?.documentId || "",
    father: student?.father?.documentId || "",
    mother: student?.mother?.documentId || "",
  };
}

function StudentForm({ student, documentId }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { sections } = useSelector((s) => s.sections);
  const { stages } = useSelector((s) => s.stages);
  const { parents } = useSelector((s) => s.parents);

  const isEdit = !!student;

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: buildInitialValues(student),
  });

  // جلب القوائم
  useEffect(() => {
    dispatch(fetchSections());
    dispatch(fetchStages());
    dispatch(fetchParents());
  }, [dispatch]);

  // ✅ إعادة التعبئة عند وصول بيانات الطالب (مصدر واحد للحقيقة)
  useEffect(() => {
    if (student) reset(buildInitialValues(student));
  }, [student, reset]);

  const stage = useWatch({ control, name: "stage", defaultValue: "" });
  // ✅ مراقبة حية للرقم والجنس (للمعاينة الفورية)
  const regNumber = useWatch({ control, name: "reg_number", defaultValue: "" });
  const sex = useWatch({ control, name: "sex", defaultValue: "male" });
  const stageSections = sections.filter(
    (sec) => sec.class_room?.educational_stage?.documentId === stage
  );

  const onSubmit = (data) => {
    const payload = {
      ...data,
      birthday: data.birthday || null,
      avatar: buildAvatar(data.reg_number, data.sex),  // ✅ أفاتار تلقائي فريد
    };    delete payload.stage;
    if (!payload.father) delete payload.father;
    if (!payload.mother) delete payload.mother;
    if (!payload.password) delete payload.password;

    if (isEdit) {
      dispatch(updateStudent({ documentId, data: payload }))
        .unwrap()
        .then(() => {
          toast.success("تم تعديل الطالب ✅");
          navigate("/students");
        })
        .catch((e) => toast.error("❌ " + (e.message || e)));
    } else {
      dispatch(addStudent(payload))
        .unwrap()
        .then(() => {
          toast.success("تمت إضافة الطالب ✅");
          navigate("/students");
        })
        .catch((e) => toast.error("❌ " + (e.message || e)));
    }
  };
  console.log(!!null);
  console.log(!!{});
  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="d-flex align-items-center gap-2">
          {/* ✅ الأفاتار يتغير أمام عينيك أثناء الكتابة! */}
          <img
            src={buildAvatar(regNumber, sex)}
            alt="أفاتار"
            style={{
              width: 52,
              height: 52,
              borderRadius: "50%",
              backgroundColor: "#fff",
            }}
          />
          {isEdit ? `تعديل الطالب: ${regNumber}` : "إضافة طالب جديد"}
        </h2>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => navigate("/students")}
        >
          <i className="bi bi-arrow-right me-1"></i>رجوع
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="card">
          <div className="card-body">
            <h5 className="text-primary mb-3">
              <i className="bi bi-person-vcard me-1"></i>بيانات الهوية
            </h5>
            <div className="row">
              <div className="col-md-4">
                <div className="mb-2">
                  <label className="form-label">الاسم الأول *</label>
                  <input
                    className={`form-control ${
                      errors.first_name ? "is-invalid" : ""
                    }`}
                    {...register("first_name", {
                      required: "الاسم الأول إلزامي",
                    })}
                  />
                  {errors.first_name && (
                    <small className="text-danger">
                      {errors.first_name.message}
                    </small>
                  )}
                </div>
              </div>
              <div className="col-md-4">
                <div className="mb-2">
                  <label className="form-label">اسم الأب (الأوسط)</label>
                  <input
                    className="form-control"
                    {...register("middle_name")}
                  />
                </div>
              </div>
              <div className="col-md-4">
                <div className="mb-2">
                  <label className="form-label">الكنية *</label>
                  <input
                    className={`form-control ${
                      errors.last_name ? "is-invalid" : ""
                    }`}
                    {...register("last_name", { required: "الكنية إلزامية" })}
                  />
                  {errors.last_name && (
                    <small className="text-danger">
                      {errors.last_name.message}
                    </small>
                  )}
                </div>
              </div>
            </div>

            <div className="row">
              <div className="col-md-3">
                <div className="mb-2">
                  <label className="form-label">الرقم المدرسي *</label>
                  <input
                    className={`form-control ${
                      errors.reg_number ? "is-invalid" : ""
                    }`}
                    placeholder="2026-1001"
                    {...register("reg_number", {
                      required: "الرقم المدرسي إلزامي",
                      pattern: {
                        value: /^\d{4}-\d{4}$/,
                        message: "الصيغة: 2026-0001",
                      },
                    })}
                  />
                  {errors.reg_number && (
                    <small className="text-danger">
                      {errors.reg_number.message}
                    </small>
                  )}
                </div>
              </div>
              <div className="col-md-3">
                <div className="mb-2">
                  <label className="form-label">الجنس</label>
                  <select className="form-select" {...register("sex")}>
                    <option value="male">ذكر</option>
                    <option value="female">أنثى</option>
                  </select>
                </div>
              </div>
              <div className="col-md-3">
                <div className="mb-2">
                  <label className="form-label">تاريخ الميلاد</label>
                  <input
                    type="date"
                    className="form-control"
                    {...register("birthday")}
                  />
                </div>
              </div>
              <div className="col-md-3">
                <div className="mb-2">
                  <label className="form-label">الحالة</label>
                  <select
                    className="form-select"
                    {...register("student_status")}
                  >
                    <option value="active">نشط</option>
                    <option value="graduated">متخرج</option>
                    <option value="transferred">منقول</option>
                    <option value="suspended">موقوف</option>
                  </select>
                </div>
              </div>
            </div>

            <hr className="my-4" />

            <h5 className="text-success mb-3">
              <i className="bi bi-mortarboard me-1"></i>التسجيل الدراسي
            </h5>
            <div className="row">
              <div className="col-md-6">
                <div className="mb-2">
                  <label className="form-label">المرحلة *</label>
                  <Controller
                    name="stage"
                    control={control}
                    rules={{ required: "اختر المرحلة أولاً" }}
                    render={({ field }) => (
                      <select
                        className={`form-select ${
                          errors.stage ? "is-invalid" : ""
                        }`}
                        value={field.value}
                        onChange={(e) => {
                          field.onChange(e.target.value);
                          setValue("section", "");
                        }}
                      >
                        <option value="">-- اختر المرحلة --</option>
                        {stages.map((st) => (
                          <option key={st.documentId} value={st.documentId}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                  {errors.stage && (
                    <small className="text-danger">
                      {errors.stage.message}
                    </small>
                  )}
                </div>
              </div>
              <div className="col-md-6">
                <div className="mb-2">
                  <label className="form-label">الشعبة *</label>
                  <select
                    className={`form-select ${
                      errors.section ? "is-invalid" : ""
                    }`}
                    disabled={!stage}
                    {...register("section", { required: "الشعبة إلزامية" })}
                  >
                    <option value="">-- اختر الشعبة --</option>
                    {stageSections.map((sec) => (
                      <option key={sec.documentId} value={sec.documentId}>
                        {sec.class_room?.name} / {sec.name}
                      </option>
                    ))}
                  </select>
                  {errors.section && (
                    <small className="text-danger">
                      {errors.section.message}
                    </small>
                  )}
                </div>
              </div>
            </div>

            <div className="row">
              <div className="col-md-6">
                <Controller
                  name="father"
                  control={control}
                  render={({ field }) => (
                    <ParentPicker
                      label="الأب (ولي الأمر)"
                      value={field.value}
                      onChange={field.onChange}
                      parents={parents}
                    />
                  )}
                />
              </div>
              <div className="col-md-6">
                <Controller
                  name="mother"
                  control={control}
                  render={({ field }) => (
                    <ParentPicker
                      label="الأم"
                      value={field.value}
                      onChange={field.onChange}
                      parents={parents}
                    />
                  )}
                />
              </div>
            </div>

            <hr className="my-4" />

            <h5 className="text-warning mb-3">
              <i className="bi bi-telephone me-1"></i>بيانات التواصل والحساب
            </h5>
            <div className="row">
              <div className="col-md-3">
                <div className="mb-2">
                  <label className="form-label">الهاتف</label>
                  <input
                    className="form-control"
                    placeholder="09xxxxxxxx"
                    {...register("phone", {
                      pattern: {
                        value: /^09\d{8}$/,
                        message: "رقم سوري: 09xxxxxxxx",
                      },
                    })}
                  />
                  {errors.phone && (
                    <small className="text-danger">
                      {errors.phone.message}
                    </small>
                  )}
                </div>
              </div>
              <div className="col-md-3">
                <div className="mb-2">
                  <label className="form-label">البريد الإلكتروني</label>
                  <input
                    className="form-control"
                    placeholder="student@school.com"
                    {...register("email", {
                      validate: (v) =>
                        !v || /\S+@\S+\.\S+/.test(v) || "بريد غير صالح",
                    })}
                  />
                  {errors.email && (
                    <small className="text-danger">
                      {errors.email.message}
                    </small>
                  )}
                </div>
              </div>
              <div className="col-md-3">
                <div className="mb-2">
                  <label className="form-label">
                    كلمة المرور{" "}
                    <small className="text-muted">(فارغة = بدون تغيير)</small>
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    {...register("password", {
                      minLength: { value: 6, message: "6 أحرف على الأقل" },
                    })}
                  />
                  {errors.password && (
                    <small className="text-danger">
                      {errors.password.message}
                    </small>
                  )}
                </div>
              </div>
              <div className="col-md-3">
                <div className="mb-2">
                  <label className="form-label">العنوان</label>
                  <input
                    className="form-control"
                    placeholder="دمشق - المزة"
                    {...register("address")}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className={`btn ${
                isEdit ? "btn-warning" : "btn-primary"
              } btn-lg w-100 mt-3`}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                "جاري الحفظ..."
              ) : (
                <>
                  <i className="bi bi-check-lg me-1"></i>
                  {isEdit ? "حفظ التعديلات" : "حفظ بيانات الطالب"}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default StudentForm;
