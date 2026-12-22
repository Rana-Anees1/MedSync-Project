import { useRef, useState } from 'react';
import { Camera, Trash2, Save, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROLE_LABELS } from '../../config/constants';
import { resizePhoto } from '../../services/image';
import { PageHeader, Panel, Field, Input, Button, Avatar } from '../../components/ui';

/** Every signed-in user can change their own photo, name, job title and mobile number. */
export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const isStaff = user.role !== 'patient';
  const fileRef = useRef(null);
  const [f, setF] = useState({ name: user.name, title: user.title || '', phone: user.phone || '' });
  const [photo, setPhoto] = useState(user.photo || null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const changed = f.name !== user.name || f.title !== (user.title || '') || f.phone !== (user.phone || '') || photo !== (user.photo || null);

  const choose = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setPhoto(await resizePhoto(file)); setErrors((x) => ({ ...x, photo: '' })); } catch (err) { setErrors((x) => ({ ...x, photo: err.message })); }
  };

  const save = async (e) => {
    e.preventDefault();
    const err = {};
    if (f.name.trim().length < 3) err.name = 'Enter your full name';
    if (f.phone.trim() && !/^03\d{2}-?\d{7}$/.test(f.phone.trim())) err.phone = 'Use a mobile number like 0300-1234567';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      await updateProfile({ name: f.name.trim(), phone: f.phone.trim(), photo, ...(isStaff ? { title: f.title.trim() } : {}) });
      toast('Your profile has been saved.');
    } catch (ex) {
      toast(ex.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="My profile">Your photo and details are shown to the care team next to your name.</PageHeader>
      <form className="grid grid--detail" onSubmit={save} noValidate>
        <Panel title="Details">
          <div className="form-grid">
            <Field label="Full name" error={errors.name} className="span-2">{(id) => <Input id={id} value={f.name} onChange={set('name')} autoComplete="name" />}</Field>
            {isStaff && <Field label="Job title" className="span-2">{(id) => <Input id={id} value={f.title} onChange={set('title')} placeholder="e.g. Consultant General Surgeon" />}</Field>}
            <Field label="Mobile number" error={errors.phone} hint="Optional">{(id) => <Input id={id} inputMode="tel" value={f.phone} onChange={set('phone')} placeholder="0300-1234567" />}</Field>
            <Field label="Role">{(id) => <Input id={id} value={ROLE_LABELS[user.role] || user.role} disabled />}</Field>
            <Field label="E-mail address" hint="Contact the administrator to change your e-mail." className="span-2">{(id) => <Input id={id} value={user.email} disabled />}</Field>
          </div>
          <p className="profile-note"><Mail size={14} aria-hidden /> One-time sign-in codes are sent to this e-mail.</p>
          <p className="profile-note"><ShieldCheck size={14} aria-hidden /> Only the administrator can change your role.</p>
          <div className="form-actions"><Button type="submit" icon={Save} disabled={busy || !changed}>{busy ? 'Saving…' : 'Save changes'}</Button></div>
        </Panel>
        <Panel title="Profile photo">
          <div className="profile-photo">
            <Avatar name={f.name} src={photo} size={112} />
            <div className="profile-photo__actions">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choose} aria-label="Choose a profile photo" />
              <Button type="button" variant="secondary" icon={Camera} onClick={() => fileRef.current?.click()}>{photo ? 'Change photo' : 'Upload photo'}</Button>
              {photo && <Button type="button" variant="ghost" icon={Trash2} onClick={() => setPhoto(null)}>Remove photo</Button>}
              {errors.photo ? <p className="field__error">{errors.photo}</p> : <p className="field__hint">JPG, PNG or WebP up to 5 MB. It is cropped to a square.</p>}
            </div>
          </div>
        </Panel>
      </form>
    </>
  );
}
