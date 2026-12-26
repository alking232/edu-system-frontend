import axiosInstance from "../api/axiosInstance";

/**
 * أدوات تجميع (aggregate) لبناء إحصاءات دقيقة على كامل الجدول
 * بدل حسابها من الصفحة الحالية فقط.
 *
 * كل الدوال تستخدم صيغ استعلام مستعملة أصلاً في المشروع
 * (pagination / filters / sort) — لا صيغ جديدة غير مختبرة.
 */

const FIRST_PAGE_SIZE = 100; // الحجم المطلوب في الطلب الأول
const MAX_PAGES = 200; // شبكة أمان ضد أي دوران لا نهائي (= 20 ألف صف)

/**
 * يمشي على كل صفحات مسار REST ويعيد كل الصفوف.
 *
 * مهم: نستخدم حجم الصفحة الفعلي من `meta.pagination.pageSize` وليس المطلوب،
 * لأن Strapi قد يفرض سقفاً (maxLimit) أصغر — ولو أرسلنا حجماً مختلفاً
 * في الصفحات التالية لاختل حساب الإزاحة (offset) وتكرّرت/نقصت صفوف.
 *
 * @returns {{ rows: Array, complete: boolean }}
 */
export async function fetchAllRows(path, { filters = "", maxPages = MAX_PAGES } = {}) {
  const buildUrl = (page, pageSize) =>
    `${path}?pagination[page]=${page}&pagination[pageSize]=${pageSize}${filters}`;

  const rows = [];
  let page = 1;
  let pageSize = FIRST_PAGE_SIZE;
  let pageCount = 1;

  do {
    const response = await axiosInstance.get(buildUrl(page, pageSize));
    const batch = response.data?.data ?? [];
    rows.push(...batch);

    const meta = response.data?.meta?.pagination;
    if (!meta) break; // لا يوجد ترقيم في الاستجابة: وصل كل شيء

    pageSize = Number(meta.pageSize) || pageSize;
    pageCount = Number(meta.pageCount) || 1;
    page += 1;
  } while (page <= pageCount && page <= maxPages);

  return { rows, complete: pageCount <= maxPages };
}

/**
 * عدّ دقيق عبر `meta.pagination.total` بطلب خفيف واحد (pageSize=1).
 */
export async function countAll(path, filters = "") {
  const response = await axiosInstance.get(
    `${path}?pagination[page]=1&pagination[pageSize]=1${filters}`,
  );
  return response.data?.meta?.pagination?.total ?? 0;
}

/**
 * مجموع حقل رقمي على كل الصفوف (مثل مبالغ الفواتير والدفعات).
 *
 * ملاحظة: Strapi لا يوفّر SUM في REST، فنجمع في الواجهة بعد سحب الصفوف.
 * هذا مقبول للتقارير الصغيرة/المتوسطة، والأفضل على المدى الطويل
 * هو endpoint تجميع في الباك-إند (/payments/stats مثلاً).
 *
 * @returns {{ value: number, count: number, complete: boolean }}
 */
export async function sumAll(path, field, filters = "") {
  const { rows, complete } = await fetchAllRows(path, { filters });
  const value = rows.reduce((sum, row) => sum + (Number(row?.[field]) || 0), 0);
  return { value, count: rows.length, complete };
}
