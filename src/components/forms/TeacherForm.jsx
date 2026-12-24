import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  addTeacher,
  updateTeacher,
} from "../../features/teachers/teachersSlice";
import { fetchSections } from "../../features/sections/sectionsSlice";
import { fetchSubjects } from "../../features/subjects/subjectsSlice";
import toast from "react-hot-toast";

// ✅ صورة حقيقية مصنفة — الفهرس من الاسم (ثابت دوماً لنفس المعلم)
function buildAvatar(name, sex) {
  const hash = (name || "teacher")
    .split("")
    .reduce((a, c) => a + c.charCodeAt(0), 0);
  const idx = hash % 100;
  const folder = sex === "female" ? "women" : "men";
  return `https://randomuser.me/api/portraits/${folder}/${idx}.jpg`;
}

function TeacherForm({ teacher, documentId }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { sections } = useSelector((s) => s.sections);
  const { subjects } = useSelector((s) => s.subjects);
  const isEdit = !!teacher;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      name: teacher?.name || "",
      birthday: teacher?.birthday ? teacher.birthday.slice(0, 10) : "",
      sex: teacher?.sex || "male",
      phone: teacher?.phone || "",
      email: teacher?.email || "",
      password: "",
      address: teacher?.address || "",
      sections: (teacher?.sections || []).map((s) => s.documentId),
      subjects: (teacher?.subjects || []).map((s) => s.documentId),
    },
  });

  useEffect(() => {
    dispatch(fetchSections());
    dispatch(fetchSubjects());
  }, [dispatch]);

  useEffect(() => {
    if (teacher) {
      reset({
        name: teacher.name || "",
        birthday: teacher.birthday ? teacher.birthday.slice(0, 10) : "",
        sex: teacher.sex || "male",
        phone: teacher.phone || "",
        email: teacher.email || "",
        password: "",
        address: teacher.address || "",
        sections: (teacher.sections || []).map((s) => s.documentId),
        subjects: (teacher.subjects || []).map((s) => s.documentId),
      });
    }
  }, [teacher, reset]);

  // ✅ مراقبة حية للاسم والجنس (للمعاينة الفورية للصورة)
  const name = useWatch({ control, name: "name", defaultValue: "" });
  const sex = useWatch({ control, name: "sex", defaultValue: "male" });

  const onSubmit = (data) => {
    const payload = {
      ...data,
      birthday: data.birthday || null,
      avatar: buildAvatar(data.name, data.sex),
    };
    if (!payload.password) delete payload.password;

    if (isEdit) {
      dispatch(updateTeacher({ documentId, data: payload }))
        .unwrap()
        .then(() => {
          toast.success("تم تعديل المعلم ✅");
          navigate("/teachers");
        })
        .catch((e) => toast.error("❌ " + (e.message || e)));
    } else {
      dispatch(addTeacher(payload))
        .unwrap()
        .then(() => {
          toast.success("تمت إضافة المعلم ✅");
          navigate("/teachers");
        })
        .catch((e) => toast.error("❌ " + (e.message || e)));
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="d-flex align-items-center gap-2">
          <img
            src={buildAvatar(name, sex)}
            alt="أفاتار"
            style={{
              width: 52,
              height: 52,
              borderRadius: "50%",
              backgroundColor: "#fff",
            }}
          />
          {isEdit ? `تعديل المعلم: ${name}` : "إضافة معلم جديد"}
        </h2>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => navigate("/teachers")}
        >
          <i className="bi bi-arrow-right me-1"></i>رجوع
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="card">
          <div className="card-body">
            <h5 className="text-primary mb-3">
              <i className="bi bi-person-vcard me-1"></i>البيانات الشخصية
            </h5>
            <div className="row">
              <div className="col-md-6 mb-2">
                <label className="form-label">الاسم الكامل *</label>
                <input
                  className={`form-control ${errors.name ? "is-invalid" : ""}`}
                  placeholder="مثال: أحمد محمد العلي"
                  {...register("name", {
                    required: "الاسم إلزامي",
                    minLength: { value: 5, message: "5 أحرف على الأقل" },
                  })}
                />
                {errors.name && (
                  <small className="text-danger">{errors.name.message}</small>
                )}
              </div>
              <div className="col-md-3 mb-2">
                <label className="form-label">الجنس</label>
                <select className="form-select" {...register("sex")}>
                  <option value="male">ذكر</option>
                  <option value="female">أنثى</option>
                </select>
              </div>
              <div className="col-md-3 mb-2">
                <label className="form-label">تاريخ الميلاد</label>
                <input
                  type="date"
                  className="form-control"
                  {...register("birthday")}
                />
              </div>
            </div>

            <h5 className="text-success mt-4 mb-3">
              <i className="bi bi-telephone me-1"></i>بيانات التواصل
            </h5>
            <div className="row">
              <div className="col-md-4 mb-2">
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
                  <small className="text-danger">{errors.phone.message}</small>
                )}
              </div>
              <div className="col-md-4 mb-2">
                <label className="form-label">البريد الإلكتروني *</label>
                <input
                  type="email"
                  className={`form-control ${errors.email ? "is-invalid" : ""}`}
                  placeholder="teacher@school.com"
                  {...register("email", {
                    required: "البريد إلزامي",
                    pattern: {
                      value: /^\S+@\S+\.\S+$/,
                      message: "بريد غير صالح",
                    },
                  })}
                />
                {errors.email && (
                  <small className="text-danger">{errors.email.message}</small>
                )}
              </div>
              <div className="col-md-4 mb-2">
                <label className="form-label">
                  كلمة المرور{" "}
                  {isEdit && (
                    <small className="text-muted">(فارغة = بدون تغيير)</small>
                  )}
                </label>
                <input
                  type="password"
                  className={`form-control ${errors.password ? "is-invalid" : ""}`}
                  {...register("password", {
                    ...(isEdit ? {} : { required: "كلمة المرور إلزامية" }),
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
            <div className="mb-2">
              <label className="form-label">العنوان</label>
              <input
                className="form-control"
                placeholder="دمشق - المزة"
                {...register("address")}
              />
            </div>

            <hr className="my-4" />

            <h5 className="text-warning mb-3">
              <i className="bi bi-book me-1"></i>المواد والشعب
            </h5>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">المواد التي يدرّسها *</label>
                <div
                  className="border rounded p-2"
                  style={{ maxHeight: 200, overflowY: "auto" }}
                >
                  {subjects.map((subject) => (
                    <div key={subject.documentId} className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id={`subject-${subject.documentId}`}
                        value={subject.documentId}
                        {...register("subjects")}
                      />
                      <label
                        className="form-check-label"
                        htmlFor={`subject-${subject.documentId}`}
                      >
                        {subject.name}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label">الشعب التي يدرّسها *</label>
                <div
                  className="border rounded p-2"
                  style={{ maxHeight: 200, overflowY: "auto" }}
                >
                  {sections.map((section) => (
                    <div key={section.documentId} className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id={`section-${section.documentId}`}
                        value={section.documentId}
                        {...register("sections")}
                      />
                      <label
                        className="form-check-label"
                        htmlFor={`section-${section.documentId}`}
                      >
                        {section.class_room?.name} — {section.name}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className={`btn ${isEdit ? "btn-warning" : "btn-primary"} btn-lg w-100 mt-3`}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                "جاري الحفظ..."
              ) : (
                <>
                  <i className="bi bi-check-lg me-1"></i>
                  {isEdit ? "حفظ التعديلات" : "حفظ المعلم"}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default TeacherForm;
