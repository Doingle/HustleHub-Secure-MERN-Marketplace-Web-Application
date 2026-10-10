import { useId, useState } from 'react';
import { usersApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Field } from '../../components/ui/Field';
import { Modal, ModalClose } from '../../components/ui/Modal';
import { fieldErrorsFromApi, validateFullName, validateSafeText } from '../../utils/validation';

export function EditProfileModal({ onClose }) {
  const titleId = useId();
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ fullName: user.fullName || '', headline: user.headline || '', city: user.city || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const next = {
      fullName: validateFullName(form.fullName),
      headline: validateSafeText(form.headline, { label: 'headline', max: 40, required: false }),
      city: validateSafeText(form.city, { label: 'city', max: 40, required: false }),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setSaving(true);
    try {
      const { user: updated } = await usersApi.updateMe({
        fullName: form.fullName.trim(),
        headline: form.headline.trim(),
        city: form.city.trim(),
      });
      updateUser(updated);
      toast.show('Profile saved.', { tone: 'success' });
      onClose();
    } catch (err) {
      if (err.status === 400) setErrors(fieldErrorsFromApi(err));
      else toast.show(err.message, { tone: 'error' });
      setSaving(false);
    }
  }

  return (
    <Modal onClose={onClose} labelledBy={titleId} size="sm">
      <form onSubmit={onSubmit} noValidate>
        <div className="modal__head">
          <h2 id={titleId} className="modal__title">
            Edit profile
          </h2>
          <ModalClose onClick={onClose} />
        </div>
        <div className="stack">
          <Field id="profile-name" label="Full name" hint="Clients see your first name and last initial." error={errors.fullName}>
            {(a11y) => <input {...a11y} className="input" maxLength={30} value={form.fullName} onChange={set('fullName')} autoComplete="name" />}
          </Field>
          <Field id="profile-headline" label="Headline" labelExtra="(optional)" error={errors.headline}>
            {(a11y) => (
              <input {...a11y} className="input" maxLength={40} placeholder="Brand designer" value={form.headline} onChange={set('headline')} />
            )}
          </Field>
          <Field id="profile-city" label="City" labelExtra="(optional)" error={errors.city}>
            {(a11y) => (
              <input {...a11y} className="input" maxLength={40} placeholder="Johannesburg" value={form.city} onChange={set('city')} autoComplete="address-level2" />
            )}
          </Field>
        </div>
        <div className="modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </Modal>
  );
}