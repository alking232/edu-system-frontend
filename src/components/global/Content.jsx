import { Outlet,useLocation} from "react-router-dom";

function Content() {
  const location = useLocation();
 const titles = {
  "/": "لوحة التحكم",
  "/students": "كافة الطلاب",
  "/students/add": "إضافة طالب",
  "students/edit/:id": "تعديل بيانات الطالب",
  "/grades": "كافة المراحل الدراسية",
  "/stages": "المراحل الدراسية",
  "/admins": "مدراء النظام",
  "/attendance": "الحضور اليومي",
  "/classrooms": "كافة الصفوف",
  "/classroutines": "الجدول الدراسي",
  "/exams": "الامتحانات",
  "/marks": "الدرجات",
  "/parents": "أولياء الأمور",
  "/profile": "الملف الشخصي",
  "/subjects": "المواد الدراسية",
  "/teachers": "المعلمون",
  "/sections": "الشعب الدراسية",
  "/invoices": "الفواتير",
  "/invoice-types": "أنواع الفواتير",
  "/academic-years": "السنوات الدراسية",  
  "/payments": "المدفوعات",               
 }
  const title = titles[location.pathname] || "لوحة التحكم" ;
  return (
    <main className="app-main">
      <div className="app-content-header">
        <div className="container-fluid">
          <div className="row">
            <div className="col-sm-6">
              <h1 className="mb-0 fs-3">{title}</h1>
            </div>
            <div className="col-sm-6">
              <nav aria-label="breadcrumb">
                <ol className="breadcrumb float-sm-end">
                  <li className="breadcrumb-item">
                    <a href="#">الصفحة الرئيسية</a>
                  </li>
                  <li className="breadcrumb-item active" aria-current="page">
                  {title}
                  </li>
                </ol>
              </nav>
            </div>
          </div>
        </div>
      </div>

      <div className="app-content">
        <div className="container-fluid">
        <Outlet/> {/*Outlet تمثل هنا كل الصفحات الفرعية فقط  المعرفة بال routes*/}
        </div>
      </div>
    </main>
  );
}

export default Content;