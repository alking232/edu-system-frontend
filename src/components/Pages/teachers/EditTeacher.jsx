import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { fetchTeacherById } from "../../../features/teachers/teachersSlice";
import TeacherForm from "../../forms/TeacherForm";

function EditTeacher() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current } = useSelector((s) => s.teachers);

  useEffect(() => {
    dispatch(fetchTeacherById(id));
  }, [dispatch, id]);

  if (!current) return <div className="alert alert-info">جاري تحميل بيانات المعلم...</div>;

  return <TeacherForm teacher={current} documentId={id} />;
}

export default EditTeacher;