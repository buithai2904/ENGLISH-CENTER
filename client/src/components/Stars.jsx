export default function Stars({ value, label }) {
  const n = Math.round(value || 0);
  return (
    <span className="stars" role="img" aria-label={label || `${value} trên 5 sao`}>
      {'★'.repeat(n)}<span className="stars-off">{'★'.repeat(5 - n)}</span>
    </span>
  );
}
