const getErrorMessage = (error) => {

    // 1) لم يصل أي رد من السيرفر أصلاً
    //    الأسباب الشائعة: Strapi متوقف، أو رابط VITE_API_URL في ملف .env خاطئ، أو لا يوجد إنترنت.
    //    في هذه الحالة يكون error.response غير موجود (undefined).
    if (!error.response) {
        return "تعذّر الاتصال بالسيرفر. تأكد أن Strapi يعمل (npm run develop) وأن VITE_API_URL صحيح في ملف .env";
    }

    // 2) وصل رد من السيرفر: نقرأ رمز الحالة
    const status = error.response.status;

    // 3) رسالة Strapi الأصلية إن وجدت. شكل رد الخطأ في Strapi:
    //      { data: null, error: { status: 400, name: "ValidationError", message: "..." } }
    //    ⚠️ علامة ?. (optional chaining) تمنع انهيار الكود إذا لم يكن الحقل موجوداً.
    const strapiMessage = error.response.data?.error?.message;

    switch (status) {

        // 400 Bad Request: البيانات المرسلة غير مقبولة.
        // أمثلة: إرسال "" لحقل تاريخ، أو نسيان { data: {...} }، أو قيمة مكررة لحقل unique.
        // نُلحق رسالة Strapi لأنها تحدد الحقل المسبب للمشكلة.
        case 400:
            return `البيانات المرسلة غير صحيحة${strapiMessage ? ": " + strapiMessage : ""}`;

        // 401 Unauthorized: المستخدم غير مسجّل دخول (سنحتاجها في درس تسجيل الدخول).
        case 401:
            return "يجب تسجيل الدخول أولاً للوصول إلى هذه البيانات";

        // 403 Forbidden: أشهر خطأ في هذا المشروع!
        // السبب: صلاحيات Public لهذا الجدول غير مفعّلة في لوحة Strapi.
        case 403:
            return "لا توجد صلاحية للوصول إلى هذه البيانات. فعّل صلاحيات هذا الجدول من لوحة Strapi: Settings → Users & Permissions → Roles → Public";

        // 404 Not Found: الرابط أو المعرّف غير موجود.
        // أمثلة: documentId لعنصر محذوف، أو خطأ في اسم الـ endpoint (academicyear بدل academicyears).
        case 404:
            return "البيانات المطلوبة غير موجودة (ربما حُذفت أو أن رابط الـ API خاطئ)";

        // 500 Internal Server Error: خطأ داخل Strapi نفسه، وليس في كود React.
        case 500:
            return "حدث خطأ داخلي في السيرفر، حاول مرة أخرى لاحقاً";

        // أي رمز آخر: نعرض رسالة Strapi إن وجدت، وإلا الرسالة التقنية كحل أخير.
        default:
            return strapiMessage || error.message;
    }
}

export default getErrorMessage;