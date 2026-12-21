import ContactForm from '../components/ContactForm.jsx';

const CONTACTS = [
  { label: 'Địa chỉ', value: 'Ứng Hòa, Hà Nội' },
  { label: 'Điện thoại', value: '09xx xxx xxx' },
  { label: 'Email', value: 'lienhe@example.com' },
  { label: 'Giờ làm việc', value: 'Thứ 7 và Chủ nhật, 8:00 – 17:30' },
];

export default function About() {
  return (
    <div className="container section">
      <p className="eyebrow on-paper">Về trung tâm</p>
      <div className="about">
        <div>
          <h1>Dạy đều, theo sát từng em</h1>
          <p className="prose lead-tight">
            Trung tâm Anh ngữ cô Thu dạy tiếng Anh cho học sinh tiểu học và THCS tại Ứng Hòa, Hà Nội.
            Các lớp học vào cuối tuần, mỗi lớp có giáo viên và trợ giảng theo sát để các em học đều và không bị hổng kiến thức.
          </p>
          <p className="prose">
            Mỗi tháng, trung tâm gửi phụ huynh bảng tổng hợp số buổi con đã đi học, nghỉ và nghỉ có phép.
          </p>
          <ul className="contact-cards">
            {CONTACTS.map((item) => (
              <li key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <h2>Gửi ý kiến cho trung tâm</h2>
          <p className="muted">Điền họ tên, email và nội dung. Trung tâm phản hồi qua email bạn để lại.</p>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
