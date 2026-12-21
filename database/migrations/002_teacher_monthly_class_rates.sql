USE english_center;

CREATE TABLE IF NOT EXISTS teacher_monthly_class_rates (
  class_id INT NOT NULL,
  user_id INT NOT NULL,
  month_start DATE NOT NULL,
  monthly_rate INT NOT NULL DEFAULT 0,
  PRIMARY KEY (class_id, user_id, month_start),
  FOREIGN KEY (class_id, user_id) REFERENCES class_staff(class_id, user_id) ON DELETE CASCADE
);
