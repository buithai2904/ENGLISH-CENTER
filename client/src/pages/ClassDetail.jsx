import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, formatMoney } from '../api.js';
import EnrollmentForm from '../components/EnrollmentForm.jsx';

export default function ClassDetail() {
  const { id } = useParams();
  const [cls, setCls] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setCls(null);
    setError('');
    Promise.all([api(`/classes/${id}`), api(`/classes/${id}/images`)])
      .then(([classInfo, images]) => {
        if (active) setCls({ ...classInfo, images });
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, [id]);

  if (error) return <div className="container section"><p className="notice error">{error}</p><Link to="/">Về trang chủ</Link></div>;
  if (!cls) return <div className="container section">Đang tải...</div>;

  const paragraphs = cls.description.split(/\r?\n\s*\r?\n/).map((text) => text.trim()).filter(Boolean);
  const galleryColumns = [2, 3, 4].includes(Number(cls.gallery_columns)) ? Number(cls.gallery_columns) : 3;

  return (
    <div className="class-page">
      <div className="container class-page-inner">
        <Link className="back-link" to="/">Tất cả lớp</Link>
        <header className="class-news-header">
          <p className="class-news-kicker">Chương trình học</p>
          <h1>{cls.name}</h1>
          <p className="class-news-byline">Cùng {cls.teacher_name} khám phá lớp học</p>
        </header>

        <dl className="facts class-news-facts">
          <div><dt>Lịch học</dt><dd>{cls.schedule}</dd></div>
          <div><dt>Học phí</dt><dd>{formatMoney(cls.fee)} / buổi</dd></div>
          <div><dt>Giáo viên</dt><dd>{cls.teacher_name}</dd></div>
        </dl>

        {cls.images.length > 0 && (
          <section className={`class-photo-gallery class-photo-gallery-${galleryColumns}`} aria-label={`Hình ảnh lớp ${cls.name}`}>
            {cls.images.map((image, index) => (
              <figure key={image.id}>
                <img src={image.url} alt={`Học sinh trong lớp ${cls.name}, ảnh ${index + 1}`} />
              </figure>
            ))}
          </section>
        )}

        <article className="class-news-content">
          <h2>Giới thiệu về lớp</h2>
          {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </article>

        <section className="class-page-enrollment" aria-label="Đăng ký lớp học">
          <EnrollmentForm classId={cls.id} />
        </section>
      </div>
    </div>
  );
}
