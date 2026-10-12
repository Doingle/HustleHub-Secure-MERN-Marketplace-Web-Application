//-----------------------------------------------------------
//Logo.jsx
//-----------------------------------------------------------

import { Link } from 'react-router-dom';
import logoUrl from '../../assets/logo.png';

// ----------------------------------------------------------------//
// The Hustle logo is a 3:2 oval; `size` is its height.
export function LogoMark({ size = 40 })
{
  return <img src={logoUrl} alt="" className="logo__img" width={Math.round(size * 1.5)} height={size} />;
}



// ----------------------------------------------------------------//
// The HustleHub+ logo, linking to the home page.
export function Logo({ to = '/', size = 44, label = 'HustleHub+ home' })
{
  return (
    <Link to={to} className="logo" aria-label={label}>
      <LogoMark size={size} />
      <span className="logo__word">HustleHub+</span>
    </Link>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
