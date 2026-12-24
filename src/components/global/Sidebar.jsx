import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import toast from "react-hot-toast";

function Sidebar() {
  const [openMenus, setOpenMenus] = useState({
    users: true,
    academic: false,
    exams: false,
    daily: false,
    financial: false,
  });
const navigate = useNavigate(); 
  const toggleMenu = (menuName) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menuName]: !prev[menuName],
    }));
  };

  const isMenuOpen = (menuName) => {
    return openMenus[menuName] ? "menu-open" : "";
  };
  // ===== تسجيل الخروج =====
  const handleLogout = () => {
    // إذا كان لديك Redux auth slice، استخدمه هنا
    // dispatch(logout());
    localStorage.removeItem("token");
    toast.success("تم تسجيل الخروج بنجاح");
    navigate("/login");
  };
  return (
    <aside
      className="app-sidebar bg-body-secondary shadow"
      data-bs-theme="dark"
    >
      <div className="sidebar-brand">
        <NavLink to="/" className="brand-link">
          <img
            src="../assets/img/AdminLTELogo.png"
            alt="School Logo"
            className="brand-image opacity-75 shadow"
          />
          <span className="brand-text fw-light">نظام المدرسة</span>
        </NavLink>
      </div>

      <div className="sidebar-wrapper">
        <nav className="mt-2" aria-label="Main navigation">
          <ul
            className="nav sidebar-menu flex-column"
            data-lte-toggle="treeview"
            data-accordion="false"
            id="navigation"
          >
            {/* لوحة التحكم */}
            {/* لوحة التحكم */}
            <li className="nav-item">
              <NavLink to="/" end className="nav-link">
                <i className="nav-icon bi bi-speedometer2"></i>
                <p>لوحة التحكم</p>
              </NavLink>
            </li>

            {/* إدارة المستخدمين */}
            <li className={`nav-item ${isMenuOpen("users")}`}>
              <a
                href="#"
                className="nav-link"
                onClick={(e) => {
                  e.preventDefault();
                  toggleMenu("users");
                }}
              >
                <i className="nav-icon bi bi-people-fill"></i>
                <p>
                  إدارة المستخدمين
                  <i
                    className={`nav-arrow bi ${
                      openMenus.users ? "bi-chevron-down" : "bi-chevron-right"
                    }`}
                  ></i>
                </p>
              </a>
              <ul className="nav nav-treeview">
                <li className="nav-item">
                  <NavLink to="/admins" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>مدراء النظام</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/teachers" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>المعلمون</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/students" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>الطلاب</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/parents" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>أولياء الأمور</p>
                  </NavLink>
                </li>
              </ul>
            </li>

            {/* الإعدادات الأكاديمية */}
            <li className={`nav-item ${isMenuOpen("academic")}`}>
              <a
                href="#"
                className="nav-link"
                onClick={(e) => {
                  e.preventDefault();
                  toggleMenu("academic");
                }}
              >
                <i className="nav-icon bi bi-mortarboard-fill"></i>
                <p>
                  الإعدادات الأكاديمية
                  <i
                    className={`nav-arrow bi ${
                      openMenus.academic
                        ? "bi-chevron-down"
                        : "bi-chevron-right"
                    }`}
                  ></i>
                </p>
              </a>
              <ul className="nav nav-treeview">
                {/* ✅ جديد: المراحل الدراسية */}
                <li className="nav-item">
                  <NavLink to="/stages" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>المراحل الدراسية</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/grades" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>الدرجات</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/classrooms" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>الصفوف الدراسية</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/sections" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>الشعب الدراسية</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/subjects" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>المواد الدراسية</p>
                  </NavLink>
                </li>
              </ul>
            </li>

            {/* الامتحانات والنتائج */}
            <li className={`nav-item ${isMenuOpen("exams")}`}>
              <a
                href="#"
                className="nav-link"
                onClick={(e) => {
                  e.preventDefault();
                  toggleMenu("exams");
                }}
              >
                <i className="nav-icon bi bi-journal-check"></i>
                <p>
                  الامتحانات والنتائج
                  <i
                    className={`nav-arrow bi ${
                      openMenus.exams ? "bi-chevron-down" : "bi-chevron-right"
                    }`}
                  ></i>
                </p>
              </a>
              <ul className="nav nav-treeview">
                <li className="nav-item">
                  <NavLink to="/exams" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>إدارة الامتحانات</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/marks" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>رصد العلامات</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/marks-report" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>كشف الدرجات</p>
                  </NavLink>
                </li>
              </ul>
            </li>

            {/* العمليات اليومية */}
            <li className={`nav-item ${isMenuOpen("daily")}`}>
              <a
                href="#"
                className="nav-link"
                onClick={(e) => {
                  e.preventDefault();
                  toggleMenu("daily");
                }}
              >
                <i className="nav-icon bi bi-calendar-check-fill"></i>
                <p>
                  العمليات اليومية
                  <i
                    className={`nav-arrow bi ${
                      openMenus.daily ? "bi-chevron-down" : "bi-chevron-right"
                    }`}
                  ></i>
                </p>
              </a>
              <ul className="nav nav-treeview">
                <li className="nav-item">
                  <NavLink to="/attendance" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>الحضور والغياب</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/attendance-report" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>تقرير الحضور الشهري</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/class-routines" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>الجدول الدراسي</p>
                  </NavLink>
                </li>
              </ul>
            </li>
            {/* النظام المالي */}
            <li className={`nav-item ${isMenuOpen("financial")}`}>
              <a
                href="#"
                className="nav-link"
                onClick={(e) => {
                  e.preventDefault();
                  toggleMenu("financial");
                }}
              >
                <i className="nav-icon bi bi-wallet2"></i>
                <p>
                  النظام المالي
                  <i
                    className={`nav-arrow bi ${
                      openMenus.financial
                        ? "bi-chevron-down"
                        : "bi-chevron-right"
                    }`}
                  ></i>
                </p>
              </a>
              <ul className="nav nav-treeview">
                <li className="nav-item">
                  <NavLink to="/academic-years" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>السنوات الدراسية</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/invoice-types" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>أنواع الفواتير</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/invoices" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>الفواتير</p>
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink to="/payments" className="nav-link">
                    <i className="nav-icon bi bi-circle"></i>
                    <p>المدفوعات</p>
                  </NavLink>
                </li>
              </ul>
            </li>
            {/* فاصل */}
            <li className="nav-header">الحساب</li>

            <li className="nav-item">
              <NavLink to="/profile" className="nav-link">
                <i className="nav-icon bi bi-person-gear"></i>
                <p>الملف الشخصي</p>
              </NavLink>
            </li>

<li className="nav-item">
  <a
    href="#"
    className="nav-link text-danger"
    onClick={(e) => {
      e.preventDefault();
      handleLogout();
    }}
  >
    <i className="nav-icon bi bi-box-arrow-right"></i>
    <p>تسجيل الخروج</p>
  </a>
</li>
          </ul>
        </nav>
      </div>
    </aside>
  );
}

export default Sidebar;
