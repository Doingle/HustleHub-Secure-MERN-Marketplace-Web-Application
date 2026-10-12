//-----------------------------------------------------------
//Avatar.jsx
//-----------------------------------------------------------

import { initials } from '../../utils/format';

// Pastel avatar backgrounds from the designs (LM cream, NK blue, SD sage, SM pink, UG teal, AD lilac, TK peach)
const TONES = ['#efe6c8', '#dce3ee', '#dce8dc', '#f1dce6', '#d3e7e5', '#e1ddf1', '#f3dcc9'];



// ----------------------------------------------------------------//
// Picks a background colour from the name, so the same person always gets the same colour.
function toneFor(name = '')
{
  let h = 0;

  for (let i = 0; i < name.length; i += 1)
    h = (h * 31 + name.charCodeAt(i)) >>> 0;

  return h % TONES.length;
}



// ----------------------------------------------------------------//
// Round badge with a person's initials on a pastel background.
export function Avatar({ name, tone, size = 32, className = '' })
{
  const index = Number.isInteger(tone) ? tone % TONES.length : toneFor(name);

  return (
    <span
      className={`avatar ${className}`}
      style={{ width: size, height: size, background: TONES[index], fontSize: Math.max(10, Math.round(size * 0.36)) }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
