import { Navigate, useLocation } from "react-router-dom";

function ProtectedRoute({ children }) {
  const location = useLocation();

  // ✅ التحقق من وجود Token
  const token = localStorage.getItem("token");

  // ❌ لا يوجد Token → اطرده لـ Login
  if (!token) {
    return (
      <Navigate 
        to="/login" 
        state={{ from: location }}  // ← احفظ الصفحة التي جاء منها
        replace 
      />
    );
  }

  // ✅ يوجد Token → اعرض الصفحة المطلوبة
  return children;
}

export default ProtectedRoute;