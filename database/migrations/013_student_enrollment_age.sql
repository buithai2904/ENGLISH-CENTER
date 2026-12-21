USE english_center;

ALTER TABLE enrollment_requests
  ADD COLUMN age TINYINT UNSIGNED NULL AFTER student_name;
