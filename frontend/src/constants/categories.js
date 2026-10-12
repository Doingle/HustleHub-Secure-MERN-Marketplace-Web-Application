//-----------------------------------------------------------
//categories.js
//-----------------------------------------------------------

import { BookOpen, Camera, Code, FileText, Megaphone, Mic, PenTool, SquarePlay } from 'lucide-react';

/**=========================================================================**/
// Each category has a pastel cover colour (shown while images load or when a gig has
// no cover yet) and a line icon, matching the placeholders in the UI spec.
export const CATEGORIES = [
  { slug: 'design', label: 'Design', color: '#f2d9c3', icon: PenTool },
  { slug: 'development', label: 'Development', color: '#d8dfea', icon: Code },
  { slug: 'writing', label: 'Writing', color: '#dce6d4', icon: FileText },
  { slug: 'video-animation', label: 'Video & Animation', color: '#f2e4b3', icon: SquarePlay },
  { slug: 'music-audio', label: 'Music & Audio', color: '#d0e4e2', icon: Mic },
  { slug: 'marketing', label: 'Marketing', color: '#ead6e2', icon: Megaphone },
  { slug: 'photography', label: 'Photography', color: '#e6dfcb', icon: Camera },
  { slug: 'tutoring', label: 'Tutoring', color: '#dcd6ec', icon: BookOpen },
];

const BY_SLUG = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));

const FALLBACK = { slug: 'other', label: 'Other', color: '#eeedea', icon: FileText };



// ----------------------------------------------------------------//
// Looks up a category by its slug, falling back to "Other".
export function getCategory(slug)
{
  return BY_SLUG[slug] || FALLBACK;
}



/**=========================================================================**/
// Suggest related categories for an empty search ("drone mapping" → Photography, Video).
const KEYWORD_HINTS = [
  [/drone|video|film|camera|edit|reel|youtube|motion/, ['photography', 'video-animation']],
  [/photo|shoot|portrait|wedding|event/, ['photography', 'design']],
  [/code|app|web|site|react|android|ios|software|excel|data/, ['development', 'design']],
  [/logo|brand|design|poster|flyer|illustrat/, ['design', 'marketing']],
  [/write|cv|resume|copy|blog|translat|essay|edit/, ['writing', 'marketing']],
  [/music|audio|podcast|voice|sound|mix|beat/, ['music-audio', 'video-animation']],
  [/seo|social|instagram|ads|market|tiktok/, ['marketing', 'writing']],
  [/tutor|math|lesson|teach|exam|study/, ['tutoring', 'writing']],
];



// ----------------------------------------------------------------//
// Suggests categories related to a search phrase, for the empty search state.
export function relatedCategories(query = '', fallback = ['design', 'development'])
{
  const q = query.toLowerCase();
  const match = KEYWORD_HINTS.find(([re]) => re.test(q));
  return (match ? match[1] : fallback).map(getCategory);
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
