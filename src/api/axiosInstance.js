import axios from "axios";

const axiosInstance = axios.create({
  // نستخدم المتغير من ملف .env، وإذا لم يوجد نستخدم الرابط الافتراضي كاحتياط
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:1338/api",
  headers: {
    "Content-Type": "application/json",
  },
  // أي طلب يتجاوز 30 ثانية يفشل برسالة واضحة بدل التعليق الأبدي
  timeout: 60000,
});

export default axiosInstance;