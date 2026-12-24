function Profile() {
  return (
    <div>
      <div className="row mb-3">
        <div className="col-12">
          <h2>
            <i className="bi bi-person-gear me-2"></i>
            الملف الشخصي
          </h2>
        </div>
      </div>

      <div className="row">
        {/* معلومات المستخدم */}
        <div className="col-md-4">
          <div className="card card-primary card-outline">
            <div className="card-body box-profile">
              <div className="text-center">
                <img className="profile-user-img img-fluid img-circle" 
                     src="../assets/img/user4-128x128.jpg" 
                     alt="User profile picture" />
              </div>
              <h3 className="profile-username text-center">مدير النظام</h3>
              <p className="text-muted text-center">مدير عام</p>
              <ul className="list-group list-group-unbordered mb-3">
                <li className="list-group-item">
                  <a className="float-end text-success">
                    <i className="bi bi-pencil"></i>
                  </a>
                  <strong>البريد:</strong> admin@school.com
                </li>
                <li className="list-group-item">
                  <a className="float-end text-success">
                    <i className="bi bi-pencil"></i>
                  </a>
                  <strong>الهاتف:</strong> 0912345678
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* نموذج تعديل البيانات */}
        <div className="col-md-8">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">تعديل البيانات الشخصية</h3>
            </div>
            <div className="card-body">
              <form>
                <div className="row">
                  <div className="col-md-6">
                    <div className="form-group">
                      <label>الاسم</label>
                      <input type="text" className="form-control" defaultValue="مدير النظام" />
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="form-group">
                      <label>البريد الإلكتروني</label>
                      <input type="email" className="form-control" defaultValue="admin@school.com" />
                    </div>
                  </div>
                </div>
                <div className="row">
                  <div className="col-md-6">
                    <div className="form-group">
                      <label>الهاتف</label>
                      <input type="text" className="form-control" defaultValue="0912345678" />
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="form-group">
                      <label>كلمة المرور الجديدة</label>
                      <input type="password" className="form-control" placeholder="اتركها فارغة إذا لم ترد التغيير" />
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label>العنوان</label>
                  <textarea className="form-control" rows="3">دمشق - المزة</textarea>
                </div>
                <div className="form-group">
                  <button type="submit" className="btn btn-primary">
                    <i className="bi bi-check-lg me-1"></i>
                    حفظ التغييرات
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;