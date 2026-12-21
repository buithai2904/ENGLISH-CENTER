import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatMoney } from '../api.js';
import PromoPopup from '../components/PromoPopup.jsx';
import homeBackground from '../../../figures/background_home.png';
import homepage1 from '../../../figures/homepage1.jpg';
import homepage2 from '../../../figures/homepage2.jpg';
import homepage3 from '../../../figures/homepage3.jpg';
import homepage4 from '../../../figures/homepage4.jpg';
import homepage5 from '../../../figures/homepage5.jpg';

const REASONS = [
  { title: 'DẠY ĐỀU TẤT CẢ CÁC KĨ NĂNG', text: 'Chú trọng phát triển toàn diện các kỹ năng nghe, nói, đọc, viết.' },
  { title: 'ĐÁNH GIÁ HÀNG THÁNG ĐỀU ĐẶN', text: 'Mỗi tháng đều có mini test, kết quả được gửi về từng phụ huynh.' },
  { title: 'GIAO BÀI -NHẬN XÉT BÀI HÀNG TUẦN', text: 'Mỗi tuần học sinh đều có bài tập và nhận xét từ giáo viên.' },
];

const HOMEPAGE_PHOTOS = [homepage1, homepage2, homepage3, homepage4, homepage5];

const LEARNING_PATH = [
  {
    title: 'TIỀN TIỂU HỌC',
    subtitle: 'Làm quen với tiếng Anh',
    color: 'preschool',
    steps: [
      { title: 'Kids 1 - 2', age: '4–5 tuổi', description: 'Chú trọng phát triển phản xạ cơ bản cho trẻ.' },
      { title: 'Kids 3 - 4', age: '5–6 tuổi', description: 'Chương trình rèn luyện cho bé các kỹ năng cơ bản.' },
    ],
  },
  {
    title: 'TIỂU HỌC',
    subtitle: 'Phát triển nền tảng - Xây dựng tự tin',
    color: 'primary',
    steps: [
      { title: 'Every Body Up 1 - 2', age: '6-7 tuổi', description: 'Phát triển đầy đủ 4 kĩ năng.' },
      { title: 'Every Body Up 3 - 4', age: '7-8 tuổi', description: 'Rèn luyện các kỹ năng một cách thành thạo.' },
      { title: 'Get ready for Starters', age: '8-9 tuổi', description: 'Chương trình nâng cao - chú trọng phát triển toàn diện.' },
      { title: 'Get ready for Movers', age: '9-10 tuổi', description: 'Củng cố kiến thức, sẵn sàng lên cấp.' },
    ],
  },
  {
    title: 'TRUNG HỌC CƠ SỞ',
    subtitle: 'Tăng tốc và định hướng',
    color: 'middle',
    steps: [
      { title: 'Grade 6', age: '11-12 tuổi', description: 'Hệ thống kiến thức dành cho cấp 2.' },
      { title: 'Grade 7', age: '12-13 tuổi', description: 'Chinh phục chương trình trung học cơ sở.' },
      { title: 'Grade 8', age: '13-14 tuổi', description: 'Xây dựng nền tảng ngữ pháp - từ vựng - tư duy giải đề.' },
      { title: 'Grade 9 - ôn vào 10', age: '14-15 tuổi', description: 'Ôn tập vào 10 - chinh phục ước mơ.' },
    ],
  },
];

export default function Home() {
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/classes').then(setClasses).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <section className="home-hero">
        <div className="container">
          <h1 className="visually-hidden">English Mrs. Thu</h1>
          <img className="home-hero-image" src={homeBackground} alt="" />
          <div className="home-hero-actions">
            <a className="btn" href="#lop-hoc">Xem các lớp</a>
            <Link className="btn secondary" to="/gioi-thieu">Liên hệ trung tâm</Link>
          </div>
        </div>
      </section>

      <section className="home-showcase" aria-labelledby="home-showcase-title">
        <div className="container home-showcase-inner">
          <div className="home-showcase-copy">
            <p className="home-showcase-eyebrow">ENGLISH MRS. THU · CÙNG CON KHÁM PHÁ</p>
            <h2 id="home-showcase-title">Học vui mỗi ngày, tự tin vươn xa</h2>
            <p className="home-showcase-description">
              Mỗi giờ học là một hành trình khám phá, nơi các em được tự tin thể hiện,
              vui cùng bạn bè và tiến bộ từng ngày.
            </p>
            <a className="btn home-showcase-button" href="#lop-hoc">Khám phá lớp học <span aria-hidden="true">→</span></a>
          </div>
          <div className="home-photo-grid" aria-label="Khoảnh khắc học tập của học sinh">
            {HOMEPAGE_PHOTOS.map((photo, index) => (
              <div className={`home-photo home-photo-${index + 1}`} key={photo}>
                <img
                  src={photo}
                  alt={`Học sinh tại English Mrs. Thu, hình ${index + 1}`}
                  loading={index === 0 ? 'eager' : 'lazy'}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="home-intro-section" aria-labelledby="home-intro-title">
        <div className="container home-intro">
          <h2 className="home-intro-title" id="home-intro-title"><span>Giới thiệu</span></h2>
          <p>English Mrs. Thu là hệ thống tiếng Anh cho trẻ em với đội ngũ giáo viên trẻ tuổi, nhiệt huyết. Phương pháp giảng dạy lấy trẻ làm trung tâm, tập trung phát triển toàn diện các kĩ năng của trẻ. Chú trọng vào tương tác và sự tham gia của học sinh.</p>
        </div>
      </section>

      <section className="learning-roadmap" aria-labelledby="learning-roadmap-title">
        <div className="container">
          <div className="learning-roadmap-heading">
            <p className="learning-roadmap-eyebrow">HÀNH TRÌNH HỌC TẬP</p>
            <h2 id="learning-roadmap-title">Lộ trình tiếng Anh theo từng cấp học</h2>
            <p>Cùng con vững vàng qua từng bậc thang, từ những bước làm quen đầu tiên.</p>
          </div>
          <div className="learning-roadmap-scroll" tabIndex="0" aria-label="Lộ trình gồm ba cấp học, cuộn ngang để xem đầy đủ">
            <div className="learning-roadmap-groups">
              {LEARNING_PATH.map((group, groupIndex) => {
                const stepOffset = LEARNING_PATH
                  .slice(0, groupIndex)
                  .reduce((total, previousGroup) => total + previousGroup.steps.length, 0);

                return (
                  <section className={`learning-roadmap-group ${group.color}`} key={group.title} aria-label={group.title}>
                    <header className="learning-roadmap-group-heading">
                      <span>{group.title}</span>
                      <small>{group.subtitle}</small>
                    </header>
                    <div className="learning-roadmap-steps">
                      {group.steps.map((step, index) => (
                        <article
                          className="learning-roadmap-step"
                          key={step.title}
                          style={{ '--step-index': stepOffset + index }}
                        >
                          <span className="learning-roadmap-number">{String(stepOffset + index + 1).padStart(2, '0')}</span>
                          <h3>{step.title}</h3>
                          <p className="learning-roadmap-age">{step.age}</p>
                          <p className="learning-roadmap-description">{step.description}</p>
                        </article>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="band">
        <div className="container reason-grid">
          {REASONS.map((item) => (
            <article key={item.title}>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container section" id="lop-hoc">
        <div className="section-head">
          <h2>Các lớp đang mở</h2>
          <p className="muted">Bấm vào trang của từng lớp để tham quan lớp học nhé!</p>
        </div>
        {error && <p className="notice error">{error}</p>}
        {!classes && !error && <p>Đang tải...</p>}
        {classes?.length === 0 && <p className="muted">Hiện chưa có lớp nào đang mở.</p>}
        <div className="card-grid">
          {classes?.map((c) => (
            <article className="card" key={c.id}>
              <p className="pill">{c.schedule}</p>
              <h3><Link to={`/lop/${c.id}`}>{c.name}</Link></h3>
              <p className="card-summary">{c.summary}…</p>
              <p className="card-foot">
                <strong>{formatMoney(c.fee)}<small>/buổi</small></strong>
                <small className="muted">{c.teacher_name}</small>
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="invite">
        <div className="container invite-inner">
          <div>
            <h2>Muốn hỏi lịch hoặc giữ chỗ?</h2>
            <p>Đăng ký nhập học hoặc gửi câu hỏi cho trung tâm.</p>
          </div>
          <Link className="btn" to="#lop-hoc">Chọn lớp</Link>
        </div>
      </section>
      <PromoPopup />
    </>
  );
}
