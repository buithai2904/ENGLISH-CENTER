USE english_center;

CREATE TABLE IF NOT EXISTS class_schedule_substitutions (
  class_id INT NOT NULL,
  session_date DATE NOT NULL,
  substitute_user_id INT NOT NULL,
  assigned_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (class_id, session_date),
  KEY idx_class_schedule_substitutions_teacher_date (substitute_user_id, session_date),
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (substitute_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
);
