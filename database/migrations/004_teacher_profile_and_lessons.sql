USE english_center;

ALTER TABLE users
  ADD COLUMN age TINYINT UNSIGNED,
  ADD COLUMN qualification VARCHAR(255),
  ADD COLUMN phone VARCHAR(30),
  ADD COLUMN photo_mime_type VARCHAR(32),
  ADD COLUMN photo_data MEDIUMBLOB;

CREATE TABLE teacher_lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  teacher_id INT NOT NULL,
  class_id INT NOT NULL,
  lesson_date DATE NOT NULL,
  program_name VARCHAR(150) NOT NULL,
  lesson_title VARCHAR(200) NOT NULL,
  main_content TEXT NOT NULL,
  vocabulary TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_teacher_lessons_class_date (class_id, lesson_date),
  KEY idx_teacher_lessons_teacher_date (teacher_id, lesson_date),
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);
