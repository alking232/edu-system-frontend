import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

function Navbar() {
  const navigate = useNavigate();

  // ===== حالة تسجيل الدخول =====
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // ===== الساعة الحية =====
  const [now, setNow] = useState(new Date());

  // ===== تحديث الساعة كل ثانية =====
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // ===== التحقق من تسجيل الدخول (عند التحميل + عند كل تغيير) =====
  const checkAuth = () => {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");

    if (token && userStr) {
      try {
        setIsLoggedIn(true);
        setCurrentUser(JSON.parse(userStr));
      } catch (error) {
        console.error("خطأ في قراءة بيانات المستخدم:", error);
        localStorage.removeItem("user");
        setIsLoggedIn(false);
        setCurrentUser(null);
      }
    } else {
      setIsLoggedIn(false);
      setCurrentUser(null);
    }
  };

  useEffect(() => {
    // التحقق الأولي
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkAuth();

    // ✅ الاستماع لحدث auth-change من Login.jsx
    window.addEventListener("auth-change", checkAuth);

    // ✅ الاستماع عند عودة التركيز للتبويب (اختياري)
    window.addEventListener("focus", checkAuth);

    return () => {
      window.removeEventListener("auth-change", checkAuth);
      window.removeEventListener("focus", checkAuth);
    };
  }, []);

  // ===== تنسيق الوقت والتاريخ =====
  const timeString = now.toLocaleTimeString("ar", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const dateString = now.toLocaleDateString("ar", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // ===== تبديل الشريط الجانبي =====
  const toggleSidebar = (e) => {
    e.preventDefault();
    document.body.classList.toggle("sidebar-collapse");
  };

  // ===== تبديل ملء الشاشة =====
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  // ===== تسجيل الخروج =====
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setIsLoggedIn(false);
    setCurrentUser(null);
    toast.success("تم تسجيل الخروج بنجاح");
    navigate("/login");
  };

  // ===== حساب الأحرف الأولى من اسم المستخدم =====
  const getInitials = (name) => {
    if (!name) return "؟";
    const parts = name.split(" ").filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name[0].toUpperCase();
  };

  // ===== عدد الإشعارات =====
  const notificationsCount = 0;

  // ===== بيانات العرض =====
  const displayName = currentUser?.username || currentUser?.name || "مستخدم";
  const displayEmail = currentUser?.email || "";
  const displayInitials = getInitials(displayName);

  return (
    <nav className="app-header navbar navbar-expand bg-body">
      <div className="container-fluid">
        {/* ===== الجزء الأيسر ===== */}
        <ul className="navbar-nav">
          <li className="nav-item">
            <a
              className="nav-link"
              data-lte-toggle="sidebar"
              onClick={toggleSidebar}
              role="button"
              aria-label="Toggle sidebar"
            >
              <i className="bi bi-list" />
            </a>
          </li>
          <li className="nav-item d-none d-md-flex align-items-center">
            <span className="nav-link fw-bold text-primary">
              <i className="bi bi-mortarboard-fill me-2"></i>
              نظام المدرسة
            </span>
          </li>
        </ul>

        {/* ===== الوقت والتاريخ ===== */}
        <div className="d-none d-lg-flex align-items-center mx-3">
          <small className="text-muted">
            <i className="bi bi-clock-fill me-1"></i>
            {timeString}
          </small>
          <small className="text-muted ms-3 d-none d-xl-inline">
            <i className="bi bi-calendar-event me-1"></i>
            {dateString}
          </small>
        </div>

        {/* ===== الجزء الأيمن ===== */}
        <ul className="navbar-nav ms-auto">
          {/* ملء الشاشة */}
          <li className="nav-item">
            <a
              className="nav-link"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                toggleFullscreen();
              }}
              aria-label="Toggle fullscreen"
            >
              <i className="bi bi-arrows-fullscreen" />
            </a>
          </li>

          {/* الوضع الليلي */}
          <li className="nav-item dropdown">
            <a
              className="nav-link"
              href="#"
              id="bd-theme"
              aria-label="Toggle color scheme"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <i className="bi bi-sun-fill" data-lte-theme-icon="light" />
              <i className="bi bi-moon-fill d-none" data-lte-theme-icon="dark" />
              <i className="bi bi-circle-half d-none" data-lte-theme-icon="auto" />
            </a>
            <ul
              className="dropdown-menu dropdown-menu-end"
              aria-labelledby="bd-theme"
              style={{ "--bs-dropdown-min-width": "8rem" }}
            >
              <li>
                <button
                  type="button"
                  className="dropdown-item d-flex align-items-center"
                  data-bs-theme-value="light"
                  aria-pressed="false"
                >
                  <i className="bi bi-sun-fill me-2" />
                  فاتح
                  <i className="bi bi-check-lg ms-auto d-none" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item d-flex align-items-center"
                  data-bs-theme-value="dark"
                  aria-pressed="false"
                >
                  <i className="bi bi-moon-fill me-2" />
                  داكن
                  <i className="bi bi-check-lg ms-auto d-none" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item d-flex align-items-center active"
                  data-bs-theme-value="auto"
                  aria-pressed="true"
                >
                  <i className="bi bi-circle-half me-2" />
                  تلقائي
                  <i className="bi bi-check-lg ms-auto d-none" />
                </button>
              </li>
            </ul>
          </li>

          {/* الإشعارات */}
          <li className="nav-item dropdown">
            <a
              className="nav-link"
              data-bs-toggle="dropdown"
              href="#"
              aria-label="الإشعارات"
            >
              <i className="bi bi-bell-fill" />
              {notificationsCount > 0 && (
                <span className="navbar-badge badge text-bg-warning">
                  {notificationsCount}
                </span>
              )}
            </a>
            <div className="dropdown-menu dropdown-menu-lg dropdown-menu-end">
              <span className="dropdown-item dropdown-header">
                {notificationsCount} إشعار
              </span>
              <div className="dropdown-divider" />
              {notificationsCount === 0 ? (
                <div className="dropdown-item text-center text-muted">
                  <i className="bi bi-bell-slash me-2"></i>
                  لا توجد إشعارات جديدة
                </div>
              ) : (
                <>
                  <a href="#" className="dropdown-item">
                    <i className="bi bi-envelope me-2" />
                    رسائل جديدة
                    <span className="float-end text-secondary fs-7">الآن</span>
                  </a>
                </>
              )}
              <div className="dropdown-divider" />
              <a href="#" className="dropdown-item dropdown-footer text-center">
                عرض كل الإشعارات
              </a>
            </div>
          </li>

          {/* ===== المستخدم أو تسجيل الدخول ===== */}
          {isLoggedIn ? (
            <li className="nav-item dropdown user-menu">
              <a
                href="#"
                className="nav-link dropdown-toggle"
                data-bs-toggle="dropdown"
              >
                {currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    className="user-image rounded-circle shadow"
                    alt={displayName}
                    style={{ width: 32, height: 32, objectFit: "cover" }}
                  />
                ) : (
                  <div
                    className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center fw-bold shadow"
                    style={{ width: 32, height: 32, fontSize: 13 }}
                  >
                    {displayInitials}
                  </div>
                )}
                <span className="d-none d-md-inline ms-2">{displayName}</span>
              </a>
              <ul className="dropdown-menu dropdown-menu-lg dropdown-menu-end">
                <li className="user-header text-bg-primary" style={{ padding: "1rem" }}>
                  {currentUser?.avatar ? (
                    <img
                      src={currentUser.avatar}
                      className="rounded-circle shadow mb-2"
                      alt={displayName}
                      style={{ width: 80, height: 80, objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      className="rounded-circle bg-white text-primary d-inline-flex align-items-center justify-content-center fw-bold mb-2"
                      style={{ width: 80, height: 80, fontSize: 28 }}
                    >
                      {displayInitials}
                    </div>
                  )}
                  <p className="mb-0 fw-bold">{displayName}</p>
                  <small>{displayEmail}</small>
                </li>

                <li className="user-body">
                  <div className="row text-center">
                    <div className="col-4">
                      <Link to="/" className="text-decoration-none">
                        <i className="bi bi-speedometer2 d-block fs-4 text-primary"></i>
                        <small>لوحة التحكم</small>
                      </Link>
                    </div>
                    <div className="col-4">
                      <Link to="/profile" className="text-decoration-none">
                        <i className="bi bi-person-gear d-block fs-4 text-success"></i>
                        <small>الملف الشخصي</small>
                      </Link>
                    </div>
                    <div className="col-4">
                      <Link to="/students" className="text-decoration-none">
                        <i className="bi bi-people-fill d-block fs-4 text-info"></i>
                        <small>الطلاب</small>
                      </Link>
                    </div>
                  </div>
                </li>

                <li className="user-footer d-flex justify-content-between p-2">
                  <Link to="/profile" className="btn btn-outline-secondary btn-sm">
                    <i className="bi bi-person me-1"></i>
                    الملف الشخصي
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="btn btn-outline-danger btn-sm"
                  >
                    <i className="bi bi-box-arrow-right me-1"></i>
                    تسجيل الخروج
                  </button>
                </li>
              </ul>
            </li>
          ) ) : (
  <li className="nav-item">
    <Link
      to="/login"
      className="btn btn-primary btn-sm px-3 ms-2 my-auto"
      style={{
        backgroundColor: "#0d6efd",
        borderColor: "#0d6efd",
        color: "#ffffff",
        fontWeight: "bold",
      }}
    >
      <i className="bi bi-box-arrow-in-right me-1"></i>
      تسجيل الدخول
    </Link>
  </li>
)}
          )}
        </ul>
      </div>
    </nav>
  );
}

export default Navbar;