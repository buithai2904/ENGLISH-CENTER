USE english_center;

ALTER TABLE enrollments
  ADD CONSTRAINT uq_enrollments_student UNIQUE (student_id);
