import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { fetchStudentById } from "../../../features/students/studentsSlice";
import StudentForm from "../../forms/StudentForm";

function EditStudent() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current } = useSelector((s) => s.students);

  useEffect(() => {
    dispatch(fetchStudentById(id));
  }, [dispatch, id]);
  if (!current) return <div className="alert alert-info">جاري تحميل بيانات الطالب...</div>;

  return (
    <div>
  return <StudentForm student={current} documentId={id} />;
  </div>
  );
}

export default EditStudent;