-- Trung tâm Anh ngữ cô Thu - MySQL 8
CREATE DATABASE IF NOT EXISTS english_center CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE english_center;

DROP TABLE IF EXISTS teacher_lessons, tuition_payments, attendance, enrollments, teacher_monthly_class_rates, class_staff, class_schedule_substitutions, class_schedule_statuses, class_sessions, class_schedule_days, tuition_catalog, class_page_images, enrollment_requests, comments, contacts, sessions, site_stats, students, classes, users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(200) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role ENUM('admin','user') NOT NULL DEFAULT 'user',     -- admin = quản lý, user = giáo viên/trợ giảng
  age TINYINT UNSIGNED,
  qualification VARCHAR(255),
  phone VARCHAR(30),
  photo_mime_type VARCHAR(32),
  photo_data MEDIUMBLOB
);

CREATE TABLE sessions (
  token CHAR(64) PRIMARY KEY,
  user_id INT NOT NULL,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE classes (                                   -- "nội dung" của website
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  teacher_name VARCHAR(100) NOT NULL,
  schedule VARCHAR(150) NOT NULL,
  category_name VARCHAR(120) NULL,
  fee_per_session INT NOT NULL DEFAULT 0,
  description MEDIUMTEXT NOT NULL,
  gallery_columns TINYINT UNSIGNED NOT NULL DEFAULT 3,
  is_promoted TINYINT(1) NOT NULL DEFAULT 0,             -- lớp hiện trong popup quảng cáo
  day_of_week TINYINT UNSIGNED,
  start_time TIME,
  end_time TIME,
  room_number TINYINT UNSIGNED
);

CREATE TABLE class_schedule_days (
  class_id INT NOT NULL,
  day_of_week TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (class_id, day_of_week),
  KEY idx_class_schedule_days_weekday (day_of_week, class_id),
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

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
);

CREATE TABLE class_page_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_id INT NOT NULL,
  mime_type VARCHAR(32) NOT NULL,
  image_data MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  age int UNSIGNED,
  parent_name VARCHAR(100),
  parent_phone VARCHAR(20),
  class_id INT NULL,
  KEY idx_students_class (class_id),
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL
);

CREATE TABLE enrollment_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_id INT NOT NULL,
  student_name VARCHAR(100) NOT NULL,
  age TINYINT UNSIGNED,
  parent_name VARCHAR(100) NOT NULL,
  parent_phone VARCHAR(20) NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

CREATE TABLE class_staff (
  class_id INT NOT NULL,
  user_id INT NOT NULL,
  PRIMARY KEY (class_id, user_id),
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE teacher_monthly_class_rates (
  class_id INT NOT NULL,
  user_id INT NOT NULL,
  month_start DATE NOT NULL,
  monthly_rate INT NOT NULL DEFAULT 0,
  PRIMARY KEY (class_id, user_id, month_start),
  FOREIGN KEY (class_id, user_id) REFERENCES class_staff(class_id, user_id) ON DELETE CASCADE
);

CREATE TABLE attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_id INT NOT NULL,
  student_id INT NOT NULL,
  period_date DATE NOT NULL,
  status ENUM('present','absent','excused') NOT NULL,    -- 1 / 0 / P
  recorded_by INT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_period (class_id, student_id, period_date),
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE tuition_payments (
  student_id INT NOT NULL,
  month_start DATE NOT NULL,
  status ENUM('unpaid','paid') NOT NULL DEFAULT 'unpaid',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, month_start),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE TABLE teacher_lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  teacher_id INT NOT NULL,
  class_id INT NOT NULL,
  lesson_date DATE NOT NULL,
  week_number TINYINT UNSIGNED NOT NULL DEFAULT 1,
  program_name VARCHAR(150) NOT NULL,
  unit_name VARCHAR(150) NOT NULL DEFAULT '',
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

CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_id INT NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  content TEXT NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

CREATE TABLE contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE site_stats (
  id TINYINT PRIMARY KEY,
  total_views BIGINT NOT NULL DEFAULT 0
);
INSERT INTO site_stats (id, total_views) VALUES (1, 0);

-- Dữ liệu mẫu (tài khoản được tạo bằng `npm run seed` ở thư mục server)
INSERT INTO classes (name, teacher_name, schedule, category_name, fee_per_session, description, is_promoted) VALUES
('Tiếng Anh thiếu nhi - Starters', 'Cô Hạnh', 'Thứ 7, Chủ nhật 8:00 - 9:30', 'Tiếng Anh thiếu nhi - Starters', 600000, 'Lớp dành cho học sinh tiểu học mới bắt đầu. Học qua trò chơi, bài hát và các hoạt động nhóm nhỏ để các em quen với âm thanh và từ vựng cơ bản.', 1),
('Tiếng Anh thiếu nhi - Movers', 'Cô Hạnh', 'Thứ 7, Chủ nhật 9:45 - 11:15', 'Tiếng Anh thiếu nhi - Movers', 650000, 'Nối tiếp Starters. Các em luyện nghe, nói theo chủ đề quen thuộc và bắt đầu viết câu ngắn.', 0),
('Tiếng Anh THCS - Giao tiếp', 'Cô Thu', 'Thứ 7, Chủ nhật 14:00 - 15:30', 'Tiếng Anh THCS - Giao tiếp', 700000, 'Lớp giao tiếp cho học sinh cấp 2: phát âm, phản xạ nghe nói và ngữ pháp trọng tâm bám sát chương trình trên lớp.', 0),
('Luyện thi Flyers', 'Cô Thu', 'Chủ nhật 15:45 - 17:15', 'Luyện thi Flyers', 750000, 'Ôn luyện bốn kỹ năng theo cấu trúc đề Cambridge Flyers, có thi thử cuối khóa.', 0);

INSERT INTO students (full_name, parent_name, parent_phone, class_id) VALUES
('Nguyễn Minh Khôi','Nguyễn Văn An','0900000001',1),('Trần Bảo Ngọc','Trần Thị Lan','0900000002',1),
('Lê Gia Hân','Lê Văn Bình','0900000003',1),('Phạm Đức Anh','Phạm Thị Hoa','0900000004',1),
('Vũ Thùy Chi','Vũ Văn Cường','0900000005',2),('Đỗ Quang Huy','Đỗ Thị Mai','0900000006',2),
('Hoàng Mai Anh','Hoàng Văn Nam','0900000007',3),('Bùi Tuấn Kiệt','Bùi Thị Thảo','0900000008',3);

INSERT INTO comments (class_id, author_name, email, content, rating) VALUES
(1,'Chị Lan','lan@example.com','Con mình rất thích đi học, cô giáo nhiệt tình.',5),
(1,'Anh Nam','nam@example.com','Lớp vui, tuy nhiên mình mong có thêm bài tập về nhà.',4);
