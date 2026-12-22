import { initials } from '../../utils/format';

/** Profile photo when the user has one, otherwise their initials. */
export default function Avatar({ name, src, size = 36, tone = 'brand' }) {
  if (src) return <img className="avatar avatar--photo" src={src} alt="" width={size} height={size} style={{ width: size, height: size }} />;
  return (
    <span className={`avatar avatar--${tone}`} style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initials(name)}
    </span>
  );
}
