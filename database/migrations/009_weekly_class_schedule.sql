USE english_center;

ALTER TABLE classes
  ADD COLUMN day_of_week TINYINT UNSIGNED NULL,
  ADD COLUMN start_time TIME NULL,
  ADD COLUMN end_time TIME NULL,
  ADD COLUMN room_number TINYINT UNSIGNED NULL;

CREATE TABLE IF NOT EXISTS class_schedule_statuses (
  class_id INT NOT NULL,
  session_date DATE NOT NULL,
  status ENUM('not_taught','postponed','taught') NOT NULL DEFAULT 'not_taught',
  updated_by INT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (class_id, session_date),
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);
