USE english_center;

CREATE TABLE IF NOT EXISTS tuition_payments (
  student_id INT NOT NULL,
  month_start DATE NOT NULL,
  status ENUM('unpaid','paid') NOT NULL DEFAULT 'unpaid',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, month_start),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
