USE english_center;

CREATE TABLE IF NOT EXISTS tuition_catalog (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_id INT NOT NULL UNIQUE,
  category_name VARCHAR(120) NOT NULL,
  fee_per_session INT NOT NULL DEFAULT 0,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

INSERT IGNORE INTO tuition_catalog (class_id, category_name, fee_per_session)
SELECT id, name, fee FROM classes;
