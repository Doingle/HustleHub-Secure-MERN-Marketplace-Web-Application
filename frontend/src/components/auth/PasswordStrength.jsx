//-----------------------------------------------------------
//PasswordStrength.jsx
//-----------------------------------------------------------

import { Check, Circle } from 'lucide-react';
import { passwordStrength } from '../../utils/validation';

const TONE = ['muted', 'weak', 'fair', 'good', 'good'];



// ----------------------------------------------------------------//
// Strength meter and rule checklist shown under the password field while signing up.
export function PasswordStrength({ value, id })
{
  const { score, label, rules } = passwordStrength(value);
  const tone = TONE[score];

  return (
    <div className="strength" id={id}>
      <div className="strength__meter">
        <div className="strength__bars" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`strength__bar ${i < score ? `strength__bar--${tone}` : ''}`} />
          ))}
        </div>
        <span className={`strength__label strength__label--${tone}`} aria-live="polite">
          {value ? `Strength: ${label}` : 'Strength'}
        </span>
      </div>
      <ul className="strength__rules">
        {rules.map((rule) => (
          <li key={rule.id} className={`strength__rule ${rule.met ? 'strength__rule--met' : ''}`}>
            {rule.met ? <Check size={15} strokeWidth={2.6} aria-hidden="true" /> : <Circle size={13} aria-hidden="true" />}
            <span>
              {rule.label}
              <span className="sr-only">{rule.met ? ' (met)' : ' (not met yet)'}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
