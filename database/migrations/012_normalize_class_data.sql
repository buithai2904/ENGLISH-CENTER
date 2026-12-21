USE english_center;

-- Back up the database before applying this migration. It removes the legacy tables and fee column.
ALTER TABLE classes
  ADD COLUMN category_name VARCHAR(120) NULL,
  ADD COLUMN fee_per_session INT NOT NULL DEFAULT 0;

UPDATE classes c
LEFT JOIN tuition_catalog t ON t.class_id = c.id
SET c.category_name = t.category_name,
    c.fee_per_session = COALESCE(t.fee_per_session, c.fee);

CREATE TABLE class_sessions (
  class_id INT NOT NULL,
  session_date DATE NOT NULL,
  status ENUM('not_taught','postponed','taught') NOT NULL DEFAULT 'not_taught',
  substitute_user_id INT NULL,
  updated_by INT NULL,
  assigned_by INT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (class_id, session_date),
  KEY idx_class_sessions_substitute_date (substitute_user_id, session_date),
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (substitute_user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO class_sessions (class_id, session_date, status, updated_by, updated_at)
SELECT class_id, session_date, status, updated_by, updated_at
FROM class_schedule_statuses;

INSERT INTO class_sessions
  (class_id, session_date, substitute_user_id, assigned_by)
SELECT class_id, session_date, substitute_user_id, assigned_by
FROM class_schedule_substitutions
ON DUPLICATE KEY UPDATE
  substitute_user_id = VALUES(substitute_user_id),
  assigned_by = VALUES(assigned_by);

ALTER TABLE students
  ADD COLUMN class_id INT NULL,
  ADD KEY idx_students_class (class_id),
  ADD CONSTRAINT fk_students_class
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL;

UPDATE students s
JOIN enrollments e ON e.student_id = s.id
SET s.class_id = e.class_id;

ALTER TABLE classes DROP COLUMN fee;
DROP TABLE tuition_catalog;
DROP TABLE enrollments;
DROP TABLE class_schedule_statuses, class_schedule_substitutions;
