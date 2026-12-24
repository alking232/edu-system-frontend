import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../../../api/axiosInstance";
function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  // ✅ استرجاع الصفحة الأصلية (إن وجدت)
  const from = location.state?.from?.pathname || "/";

  const [form, setForm] = useState({
    identifier: "", // ← Strapi يقبل email أو username
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // ✅ طلب حقيقي لـ Strapi Auth
      const response = await axiosInstance.post(
        "/auth/local", // ← Endpoint تسجيل الدخول في Strapi
        {
          identifier: form.identifier,
          password: form.password,
        },
        { baseURL: "http://localhost:1338/api" }, // ← تجاوز الـ baseURL الافتراضي
      );

      // ✅ حفظ Token + بيانات المستخدم
      localStorage.setItem("token", response.data.jwt);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      // ✅ أخبر Navbar بتغير حالة تسجيل الدخول
      window.dispatchEvent(new CustomEvent("auth-change"));

      toast.success(`مرحباً ${response.data.user.username} ✅`);

      // ✅ العودة للصفحة الأصلية
      navigate(from, { replace: true });
    } catch (error) {
      const message =
        error.response?.data?.error?.message ||
        "فشل تسجيل الدخول — تحقق من البيانات";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-4">
          <div className="card shadow">
            <div className="card-body p-4">
              <div className="text-center mb-4">
                <i
                  className="bi bi-mortarboard-fill text-primary"
                  style={{ fontSize: 48 }}
                ></i>
                <h3 className="mt-2">نظام المدرسة</h3>
                <p className="text-muted">تسجيل الدخول</p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label">البريد أو اسم المستخدم</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="admin@school.com"
                    value={form.identifier}
                    onChange={(e) =>
                      setForm({ ...form, identifier: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">كلمة المرور</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      جاري تسجيل الدخول...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-box-arrow-in-right me-2"></i>
                      تسجيل الدخول
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
