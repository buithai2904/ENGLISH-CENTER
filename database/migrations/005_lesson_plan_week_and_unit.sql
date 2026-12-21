USE english_center;

ALTER TABLE teacher_lessons
  ADD COLUMN week_number TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER lesson_date,
  ADD COLUMN unit_name VARCHAR(150) NOT NULL DEFAULT '' AFTER program_name;
