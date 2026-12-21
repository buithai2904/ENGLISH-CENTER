# Website Trung tâm Anh ngữ cô Thu

React (JavaScript) + Node/Express + MySQL.

## Yêu cầu
- Node.js 20.6 trở lên
- MySQL 8

## Chạy
1. Tạo database mới: `mysql -u root -p < database/schema.sql`
   - Nếu đang dùng database cũ, chạy lần lượt các migration:
     Trước migration 012, hãy tạo bản sao lưu, ví dụ: `mysqldump -u root -p --single-transaction english_center > english_center_backup.sql`.
     `mysql -u root -p < database/migrations/001_enrollment_requests.sql`
     `mysql -u root -p < database/migrations/002_teacher_monthly_class_rates.sql`
     `mysql -u root -p < database/migrations/003_one_class_per_student.sql`
     `mysql -u root -p < database/migrations/004_teacher_profile_and_lessons.sql`
     `mysql -u root -p < database/migrations/005_lesson_plan_week_and_unit.sql`
     `mysql -u root -p < database/migrations/006_student_tuition_payments.sql`
     `mysql -u root -p < database/migrations/007_class_tuition_catalog.sql`
     `mysql -u root -p < database/migrations/008_class_page_content.sql`
     `mysql -u root -p < database/migrations/009_weekly_class_schedule.sql`
     `mysql -u root -p < database/migrations/010_multiple_class_weekdays.sql`
     `mysql -u root -p < database/migrations/011_class_schedule_substitutions.sql`
     `mysql -u root -p < database/migrations/012_normalize_class_data.sql`
     `mysql -u root -p < database/migrations/013_student_enrollment_age.sql`
2. Server:
   ```
   cd server
   cp .env.example .env      # sửa DB_PASSWORD cho đúng máy bạn
   npm install
   npm run seed              # tạo tài khoản mẫu
   npm run dev               # API chạy ở http://localhost:4000
   ```
3. Client (cửa sổ terminal khác):
   ```
   cd client
   npm install
   npm run dev               # web chạy ở http://localhost:5173
   ```

## Tài khoản mẫu
| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| admin (quản lý) | admin | admin123 |
| user (giáo viên) | giaovienThai  | gv1abc |
| user (trợ giảng) | giaovienBinh | gv2abc |

## Đối chiếu yêu cầu BTL (phần Website)
| Yêu cầu | Nơi thực hiện |
|---|---|
| Lưu trữ bằng database | `database/schema.sql`, `server/src/db.js` |
| Đăng nhập/đăng xuất, admin/user | `server/src/routes/auth.js`, `client/src/auth.jsx`, `pages/Login.jsx` |
| Trang nội dung theo mã | `/lop/:id` → `pages/ClassDetail.jsx` |
| Form đăng ký nhập học, admin duyệt trước khi thêm học sinh vào lớp | `components/EnrollmentForm.jsx`, `routes/public.js`, `routes/admin.js` |
| Popup quảng cáo sau 1 phút + cookie | `components/PromoPopup.jsx`, `cookie.js` (đổi `AD_DELAY_MS` để thử nhanh) |
| Giới thiệu, liên hệ + form | `pages/About.jsx`, `components/ContactForm.jsx` |
| Trang quản trị: tạo/sửa lớp học, lượt xem, duyệt đăng ký và quản lý liên hệ | `pages/Admin.jsx`, `pages/admin/*`, `routes/admin.js` |
| Lịch dạy toàn trung tâm theo tuần; mỗi lớp có một hoặc nhiều thứ, giờ vào/hết tiết, phòng và trạng thái từng buổi | `pages/admin/AdminSchedule.jsx`, `pages/admin/AdminClasses.jsx`, `routes/admin.js`, `database/migrations/009_weekly_class_schedule.sql`, `database/migrations/010_multiple_class_weekdays.sql` |
| Giáo viên xem lịch tuần các lớp được phân công; mở điểm danh của từng buổi ngay trên lịch | `pages/TeacherSchedule.jsx`, `pages/Attendance.jsx`, `routes/teacher.js`, `routes/attendance.js`, `client/src/schedule.js` |
| Admin phân công dạy thay theo từng buổi; giáo viên xác nhận đã dạy/hoãn và Admin có thể chỉnh trạng thái | `pages/admin/AdminSchedule.jsx`, `pages/TeacherSchedule.jsx`, `routes/admin.js`, `routes/teacher.js`, `database/migrations/011_class_schedule_substitutions.sql` |
| Buổi học lưu chung trạng thái và giáo viên dạy thay; học phí/lớp và lớp/học sinh được chuẩn hóa trực tiếp trên `classes` / `students` | `database/schema.sql`, `database/migrations/012_normalize_class_data.sql`, `routes/admin.js`, `routes/teacher.js`, `routes/attendance.js` |
| Phiếu đăng ký lưu tuổi học sinh; Admin xem tuổi trong đăng ký chờ duyệt và danh sách lớp | `components/EnrollmentForm.jsx`, `components/PromoPopup.jsx`, `pages/admin/AdminModeration.jsx`, `pages/admin/AdminClasses.jsx`, `routes/public.js`, `routes/admin.js`, `database/migrations/013_student_enrollment_age.sql` |
| Trang giới thiệu lớp dạng bài viết với ảnh do admin tải lên | `pages/ClassDetail.jsx`, `pages/admin/AdminClasses.jsx`, `routes/public.js`, `routes/admin.js`, `database/migrations/008_class_page_content.sql` |
| Xếp nhiều học sinh và phân công giáo viên/nhân sự vào lớp từ danh sách có sẵn | `pages/admin/AdminPlacement.jsx`, `routes/admin.js` |
| Mỗi học sinh chỉ thuộc một lớp; danh sách xếp lớp đánh dấu học sinh đã được xếp | `database/schema.sql`, `database/migrations/003_one_class_per_student.sql`, `database/migrations/012_normalize_class_data.sql`, `routes/admin.js` |
| Giáo viên cập nhật hồ sơ và xem lịch dạy dạng bảng theo Tuần/Buổi/Giáo trình/Unit/Lesson; admin xem nhật ký | `pages/TeacherProfile.jsx`, `pages/TeacherLessons.jsx`, `pages/admin/AdminTeacherLessons.jsx`, `routes/teacher.js` |
| Tính tiền công theo tháng, nhân sự, lớp và số buổi điểm danh | `pages/admin/AdminPayroll.jsx`, `routes/admin.js`, `database/migrations/002_teacher_monthly_class_rates.sql` |
| Tổng hợp điểm danh và học phí từng học sinh theo tháng; xem chi tiết từng buổi và lưu trạng thái đã thu/chưa thu | `pages/admin/AdminAttendance.jsx`, `pages/admin/AdminTuition.jsx`, `routes/admin.js`, `database/migrations/006_student_tuition_payments.sql`, `database/migrations/012_normalize_class_data.sql` |
| Responsive 3 ngưỡng 800px / 1200px | `client/src/styles.css` (cuối file) |

## Phần điểm danh (đề tài nhóm)
- Giáo viên/trợ giảng: mở điểm danh theo từng buổi ngay trong `/lich-day`; lớp được Admin giao dạy thay cũng có thể điểm danh cho đúng ngày được giao.
- Đường dẫn `/diem-danh` dành cho Admin; giáo viên được chuyển về lịch dạy.
- Migration 012 gộp học phí theo lớp vào `classes`, trạng thái/dạy thay vào `class_sessions`, và lớp hiện tại của học sinh vào `students.class_id`. Các bảng bài giảng, bình luận/liên hệ và yêu cầu ghi danh vẫn tách riêng.
- Admin: tab "Điểm danh và Học phí" (điểm danh theo lớp/tháng, tính học phí từng học sinh, xem từng buổi và trạng thái thu tiền).
- Admin: tab "Tiền công giáo viên" (mức tiền cố định theo tháng cho từng nhân sự/lớp; số buổi lấy từ ngày điểm danh).

## API (dùng chung cho app mobile)
Công khai: `GET /api/classes`, `GET /api/classes/:id`, `POST /api/classes/:id/enrollment-requests`, `GET|POST /api/classes/:id/comments`, `GET /api/promo`, `POST /api/contacts`, `POST /api/stats/view`
Đăng nhập: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (gửi `Authorization: Bearer <token>`)
Điểm danh: `GET /api/attendance/classes`, `GET|PUT /api/attendance/classes/:id` (GET truyền `?date=YYYY-MM-DD`; PUT gửi `date` cùng danh sách học sinh)
Admin: `/api/admin/...` (stats, classes, schedule theo tuần và trạng thái từng buổi, placement-options, student/staff placement, enrollment-requests, payroll, tuition, comments cũ, contacts, attendance)
Giáo viên: `/api/teacher/profile`, `GET|PUT /api/teacher/schedule`, `/api/teacher/lessons`

## Cần cập nhật
- Địa chỉ, số điện thoại, email thật trong `client/src/pages/About.jsx`.
- Đổi mật khẩu các tài khoản mẫu trước khi dùng thật.
