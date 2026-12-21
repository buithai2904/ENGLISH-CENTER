import { useEffect, useState } from 'react';
import EnrollmentForm from './EnrollmentForm.jsx';
import { api } from '../api.js';
import { getCookie, setCookie } from '../cookie.js';
import popupBackground from '../../../figures/pop_up_home.png';

const AD_DELAY_MS = 0;
const PROMO_COOKIE = 'home_promo_seen';

export default function PromoPopup() {
  const [open, setOpen] = useState(false);
  const [classOptions, setClassOptions] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (getCookie(PROMO_COOKIE)) return undefined;

    const timer = window.setTimeout(async () => {
      try {
        const [featuredClass, classes] = await Promise.all([api('/promo'), api('/classes')]);
        if (!featuredClass) return;
        setClassOptions([
          featuredClass,
          ...classes.filter((classItem) => Number(classItem.id) !== Number(featuredClass.id)),
        ]);
        setCookie(PROMO_COOKIE, '1', 1);
        setOpen(true);
      } catch (e) {
        setError(e.message);
        setOpen(true);
      }
    }, AD_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setCookie(PROMO_COOKIE, '1', 1);
        setOpen(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  if (!open) return null;
  return (
    <div className="overlay registration-overlay">
      <section className="home-popup" role="dialog" aria-modal="true" aria-label="Đăng ký học thử">
        <div
          className="popup-art"
          aria-hidden="true"
          style={{ backgroundImage: `url("${popupBackground}")` }}
        />
        <button
          className="popup-close"
          type="button"
          onClick={() => {
            setCookie(PROMO_COOKIE, '1', 1);
            setOpen(false);
          }}
          aria-label="Đóng cửa sổ"
        >×</button>
        <div className="registration-popup-form">
          {error
            ? <p className="notice error" role="status">{error}</p>
            : <EnrollmentForm classOptions={classOptions} compact />}
        </div>
      </section>
    </div>
  );
}
