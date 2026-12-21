USE english_center;

CREATE TABLE IF NOT EXISTS class_schedule_days (
  class_id INT NOT NULL,
  day_of_week TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (class_id, day_of_week),
  KEY idx_class_schedule_days_weekday (day_of_week, class_id),
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

INSERT IGNORE INTO class_schedule_days (class_id, day_of_week)
SELECT id, day_of_week
FROM classes
WHERE day_of_week BETWEEN 1 AND 7;
