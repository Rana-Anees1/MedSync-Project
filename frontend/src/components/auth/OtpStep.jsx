import { useEffect, useRef, useState } from 'react';
import { ShieldCheck, ArrowLeft, RotateCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui';

const LENGTH = 6;

/**
 * Second step of sign-in and registration: the user types the 6-digit one-time code that was
 * sent to their e-mail address. `challenge` comes from /auth/login or /auth/register.
 */
export default function OtpStep({ challenge: first, onVerified, onBack }) {
  const { verifyOtp, resendOtp } = useAuth();
  const [challenge, setChallenge] = useState(first);
  const [digits, setDigits] = useState(Array(LENGTH).fill(''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(first.resendInSec ?? 60);
  const boxes = useRef([]);

  useEffect(() => { boxes.current[0]?.focus(); }, []);
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const setAt = (i, v) => {
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    return next;
  };

  const onChange = (i) => (e) => {
    const v = e.target.value.replace(/\D/g, '');
    if (!v) { setAt(i, ''); return; }
    if (v.length > 1) { paste(v, i); return; }
    const next = setAt(i, v);
    if (i < LENGTH - 1) boxes.current[i + 1]?.focus();
    if (next.every(Boolean)) submit(next.join(''));
  };

  const onKeyDown = (i) => (e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft' && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < LENGTH - 1) boxes.current[i + 1]?.focus();
  };

  const paste = (text, start = 0) => {
    const v = text.replace(/\D/g, '').slice(0, LENGTH - start).split('');
    const next = [...digits];
    v.forEach((d, k) => { next[start + k] = d; });
    setDigits(next);
    boxes.current[Math.min(start + v.length, LENGTH - 1)]?.focus();
    if (next.every(Boolean)) submit(next.join(''));
  };

  const submit = async (code = digits.join('')) => {
    if (code.length !== LENGTH) { setError('Enter all 6 digits of the code.'); return; }
    setBusy(true); setError('');
    try {
      const result = await verifyOtp(challenge.challengeId, code);
      onVerified(result);
    } catch (err) {
      setError(err.message);
      setDigits(Array(LENGTH).fill(''));
      boxes.current[0]?.focus();
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError('');
    try {
      const next = await resendOtp(challenge.challengeId);
      setChallenge(next);
      setWait(next.resendInSec ?? 60);
      setDigits(Array(LENGTH).fill(''));
      boxes.current[0]?.focus();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="otp">
      <span className="otp__icon"><ShieldCheck size={26} aria-hidden /></span>
      <h1 className="auth__title">Enter your code</h1>
      <p className="muted">
        We sent a 6-digit code to <b>{challenge.sentTo}</b>. It expires in {Math.round((challenge.expiresInSec ?? 300) / 60)} minutes.
      </p>
      {challenge.devCode && (
        <p className="callout callout--info" role="status">
          Demo account: these e-mail addresses cannot receive mail, so the code is shown here: <b className="otp__dev">{challenge.devCode}</b>
        </p>
      )}
      <form className="auth__form" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
        <div className="otp__boxes" onPaste={(e) => { e.preventDefault(); paste(e.clipboardData.getData('text')); }}>
          {digits.map((d, i) => (
            <input key={i} ref={(el) => { boxes.current[i] = el; }} className="otp__box" inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={LENGTH} value={d} onChange={onChange(i)} onKeyDown={onKeyDown(i)} aria-label={`Digit ${i + 1}`} />
          ))}
        </div>
        {error && <p className="callout callout--bad" role="alert">{error}</p>}
        <Button type="submit" size="lg" icon={ShieldCheck} disabled={busy} className="btn--block">{busy ? 'Checking…' : 'Verify and continue'}</Button>
      </form>
      <div className="otp__links">
        <button type="button" className="link-btn" onClick={onBack}><ArrowLeft size={14} aria-hidden /> Back</button>
        {wait > 0
          ? <span className="muted small">Send a new code in {wait} s</span>
          : <button type="button" className="link-btn" onClick={resend}><RotateCw size={14} aria-hidden /> Send a new code</button>}
      </div>
    </div>
  );
}
