export const DEMO_PASSWORD = 'HustleHub!2026';

export const DEMO_ACCOUNTS = [
  { role: 'client', email: 'n.khumalo@gmail.com', name: 'Nomsa K.' },
  { role: 'freelancer', email: 'lerato.mokoena@outlook.com', name: 'Lerato M.' },
  { role: 'admin', email: 'admin@hustlehub.test', name: 'Admin' },
];

const px = (id, ext = 'jpeg') => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.${ext}`;
const SAST = '+02:00';
const at = (date, time = '09:00') => `${date}T${time}:00${SAST}`;

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
const user = (id, fullName, email, role, joined, extra = {}) => ({
  id,
  fullName,
  email,
  role,
  status: 'active',
  headline: '',
  city: '',
  joinedAt: at(joined, '08:00'),
  notificationsSeenAt: at('2026-10-09', '08:00'),
  ...extra,
});

export const seedUsers = [
  // The first six appear in the admin "Users" design, in this order.
  user('usr_nomsa', 'Nomsa Khumalo', 'n.khumalo@gmail.com', 'client', '2026-09-02', { tone: 1, city: 'Johannesburg', notificationsSeenAt: at('2026-10-09', '12:00') }),
  user('usr_lerato', 'Lerato Mokoena', 'lerato.mokoena@outlook.com', 'freelancer', '2026-08-28', { tone: 0, headline: 'Brand designer', city: 'Johannesburg' }),
  user('usr_sipho', 'Sipho Dlamini', 'sipho.dlamini@gmail.com', 'freelancer', '2026-08-30', { tone: 2, headline: 'Front-end developer', city: 'Durban' }),
  user('usr_sizwe', 'Sizwe Mthembu', 's.mthembu@icloud.com', 'client', '2026-10-01', { tone: 3, city: 'Pretoria' }),
  user('usr_unknown', 'Unknown Growth', 'promo.deals@mail.ru', 'freelancer', '2026-10-07', { tone: 4, status: 'suspended', headline: 'Growth hacker' }),
  user('usr_admin', 'Admin', 'admin@hustlehub.test', 'admin', '2026-08-20', { tone: 5 }),

  // Freelancers
  user('usr_amara', 'Amara Nwosu', 'amara.nwosu@gmail.com', 'freelancer', '2026-08-24', { headline: 'CV writer', city: 'Cape Town' }),
  user('usr_jaco', 'Jaco Venter', 'jaco.venter@gmail.com', 'freelancer', '2026-08-22', { headline: 'Product photographer', city: 'Pretoria' }),
  user('usr_thandi', 'Thandi Khoza', 'thandi.khoza@gmail.com', 'freelancer', '2026-08-25', { tone: 6, headline: 'Maths tutor', city: 'Soweto' }),
  user('usr_zanele', 'Zanele Buthelezi', 'zanele.b@outlook.com', 'freelancer', '2026-08-23', { headline: 'Social media manager', city: 'Johannesburg' }),
  user('usr_pieter', 'Pieter Smit', 'pieter.smit@gmail.com', 'freelancer', '2026-08-21', { headline: 'Audio engineer', city: 'Stellenbosch' }),
  user('usr_kayla', 'Kayla Reddy', 'kayla.reddy@gmail.com', 'freelancer', '2026-08-26', { headline: 'Motion designer', city: 'Cape Town' }),
  user('usr_ayanda', 'Ayanda Mkhize', 'ayanda.mkhize@gmail.com', 'freelancer', '2026-08-24', { headline: 'Android developer', city: 'Pietermaritzburg' }),
  user('usr_nadia', 'Nadia Fortuin', 'nadia.fortuin@gmail.com', 'freelancer', '2026-08-22', { headline: 'Stationery designer', city: 'Gqeberha' }),
  user('usr_musa', 'Musa Tshabalala', 'musa.t@gmail.com', 'freelancer', '2026-08-21', { headline: 'SEO specialist', city: 'Polokwane' }),
  user('usr_elna', 'Elna Pretorius', 'elna.pretorius@gmail.com', 'freelancer', '2026-08-23', { headline: 'Translator', city: 'Bloemfontein' }),
  user('usr_lwazi', 'Lwazi Hadebe', 'lwazi.hadebe@gmail.com', 'freelancer', '2026-08-21', { headline: 'Event photographer', city: 'Cape Town' }),
  user('usr_priya', 'Priya Govender', 'priya.govender@gmail.com', 'freelancer', '2026-08-22', { headline: 'Excel consultant', city: 'Durban' }),
  user('usr_bongani', 'Bongani Zulu', 'bongani.zulu@gmail.com', 'freelancer', '2026-08-21', { headline: 'Voice artist', city: 'Johannesburg' }),
  user('usr_chloe', 'Chloe Adams', 'chloe.adams@gmail.com', 'freelancer', '2026-08-21', { headline: 'Presentation designer', city: 'Cape Town' }),

  // Clients
  user('usr_lindiwe', 'Lindiwe Sithole', 'lindiwe.sithole@gmail.com', 'client', '2026-08-29', { city: 'Johannesburg' }),
  user('usr_thabo', 'Thabo Radebe', 'thabo.radebe@gmail.com', 'client', '2026-08-29', { city: 'Johannesburg' }),
  user('usr_mia', 'Mia Louw', 'mia.louw@gmail.com', 'client', '2026-08-30', { city: 'Cape Town' }),
  user('usr_kagiso', 'Kagiso Phiri', 'kagiso.phiri@gmail.com', 'client', '2026-08-31', { city: 'Pretoria' }),
];

// ---------------------------------------------------------------------------
// Gigs
// ---------------------------------------------------------------------------
// Prices are written here in rand for readability but stored in whole cents, like the real backend.
const pkg = (id, price, deliveryDays, revisions, features = []) => ({
  id,
  name: id[0].toUpperCase() + id.slice(1),
  price: price * 100,
  deliveryDays,
  revisions, // null = unlimited
  features,
});

const gig = (id, ownerId, category, title, description, { created, ratio, images, packages, tags = [], status = 'live' }) => ({
  id,
  ownerId,
  category,
  title,
  description,
  tags,
  status,
  coverRatio: ratio,
  images,
  packages,
  createdAt: created,
  updatedAt: created,
});

const img = (src, alt) => ({ src, alt });

// Explore feed, newest first — the order of the first 16 matches the design.
export const seedGigs = [
  gig('gig_logo', 'usr_lerato', 'design', 'Logo & brand identity for small businesses',
    'A complete starter identity: a primary logo, alternate marks, a colour palette and type pairing, delivered as print and web-ready files. Ideal for new shops, cafés and side hustles.',
    {
      created: at('2026-08-31', '10:00'), ratio: 0.9, tags: ['logo', 'branding', 'identity'],
      images: [
        img(px(2324808), 'A hand sketching a detailed design in a sketchbook with a mechanical pencil'),
        img(px(24357551, 'png'), 'A metal pen resting on an open notebook with geometric logo sketches'),
        img(px(3850224), 'A designer’s desk with a drawing tablet, smartphone and notes'),
      ],
      packages: [
        pkg('basic', 1200, 5, 1, ['1 logo concept', 'Colour palette', 'Print and web files']),
        pkg('standard', 2400, 7, 3, ['3 logo concepts', 'Alternate marks and favicon', 'Palette and type pairing']),
        pkg('premium', 4500, 10, null, ['5 logo concepts', 'Brand guide (12 pages)', 'Social media kit', 'Business card design']),
      ],
    }),
  gig('gig_react', 'usr_sipho', 'development', 'Responsive React landing page',
    'A fast, accessible single-page site built in React, with a contact form, a mobile-first layout and the SEO basics set up. You send the copy and images, I handle the rest.',
    {
      created: at('2026-08-30', '17:20'), ratio: 1.2, tags: ['react', 'website', 'landing page'],
      images: [
        img(px(34803986), 'An open laptop showing code on a wooden desk'),
        img(px(574073), 'A laptop with a code editor open next to a notebook and pen'),
        img(px(18096283), 'A laptop with a website open on a wooden table near a window'),
      ],
      packages: [
        pkg('basic', 3500, 7, 2, ['Up to 4 sections', 'Mobile-first layout', 'Contact form']),
        pkg('standard', 6000, 10, 3, ['Up to 8 sections', 'CMS-ready content', 'Speed and SEO basics']),
        pkg('premium', 9500, 14, 5, ['Up to 12 sections', 'Animations', 'Analytics set-up', '30 days of support']),
      ],
    }),
  gig('gig_cv', 'usr_amara', 'writing', 'CV and LinkedIn profile rewrite',
    'I’ll rewrite your CV so it reads clearly and gets through applicant tracking systems, then line up your LinkedIn headline and About section with it.',
    {
      created: at('2026-08-30', '12:05'), ratio: 1.03, tags: ['cv', 'resume', 'linkedin'],
      images: [
        img(px(4101343), 'A clipboard holding a CV beside a pen and laptop on a marble desk'),
        img(px(590044), 'A desk with a CV, a cup of coffee and a laptop'),
        img(px(12199407), 'A vintage typewriter with a job application inserted'),
      ],
      packages: [
        pkg('basic', 450, 3, 1, ['CV rewrite (up to 2 pages)', 'ATS-friendly layout']),
        pkg('standard', 850, 4, 2, ['CV rewrite', 'LinkedIn headline and About', 'Cover letter template']),
        pkg('premium', 1400, 5, 3, ['Everything in Standard', '30-minute call', 'Interview prep notes']),
      ],
    }),
  gig('gig_product', 'usr_jaco', 'photography', 'Product photography on a white background',
    'Clean, evenly lit e-commerce photos on pure white, edited and sized for Takealot, Shopify and Instagram. Courier your products to me or drop them off in Pretoria.',
    {
      created: at('2026-08-30', '09:40'), ratio: 0.9, tags: ['product', 'e-commerce', 'studio'],
      images: [
        img(px(4841343), 'Skincare bottles with natural packaging on a white background'),
        img(px(34159010), 'Three skincare bottles on a white surface'),
        img(px(9992431), 'A camera on a stabiliser in a clean studio set-up'),
      ],
      packages: [
        pkg('basic', 900, 4, 1, ['5 products', '1 angle each', 'White background']),
        pkg('standard', 1800, 5, 2, ['10 products', '3 angles each', 'Shadow retouching']),
        pkg('premium', 3200, 7, 3, ['20 products', '3 angles each', '2 lifestyle shots']),
      ],
    }),
  gig('gig_maths', 'usr_thandi', 'tutoring', 'Grade 12 maths tutoring, online',
    'One-hour online sessions focused on the CAPS Grade 12 syllabus: calculus, trigonometry, functions and past exam papers. Sessions are recorded so you can rewatch them.',
    {
      created: at('2026-08-29', '19:15'), ratio: 1.31, tags: ['maths', 'matric', 'caps'],
      images: [
        img(px(6238026), 'Someone taking notes while solving maths equations'),
        img(px(4778424), 'Students working through notes, textbooks and a calculator'),
        img(px(8798898), 'A learner getting help with homework'),
      ],
      packages: [
        pkg('basic', 250, 1, 0, ['1 one-hour session', 'Session recording']),
        pkg('standard', 900, 7, 0, ['4 sessions', 'A worked past paper']),
        pkg('premium', 2000, 30, 0, ['10 sessions', 'Exam strategy plan', 'WhatsApp homework help']),
      ],
    }),
  gig('gig_instagram', 'usr_zanele', 'marketing', 'Instagram content calendar — 30 posts',
    'A month of on-brand Instagram posts planned, written and designed for you: captions, hashtags and a posting schedule that suits your audience.',
    {
      created: at('2026-08-29', '15:30'), ratio: 0.96, tags: ['instagram', 'social media', 'content'],
      images: [
        img(px(15505437), 'A laptop and a whiteboard with a social media schedule'),
        img(px(16037848), 'A handwritten social media plan on paper'),
        img(px(7668396), 'A content plan open on a laptop screen'),
      ],
      packages: [
        pkg('basic', 1500, 7, 1, ['30 post ideas and captions', 'Posting schedule']),
        pkg('standard', 2800, 10, 2, ['30 designed posts', 'Captions and hashtags', 'Canva files']),
        pkg('premium', 4500, 14, 3, ['30 designed posts', '8 reel scripts', 'Monthly insights report']),
      ],
    }),
  gig('gig_podcast', 'usr_pieter', 'music-audio', 'Podcast editing and mixing per episode',
    'Noise clean-up, levelling, mixing and mastering for episodes up to 60 minutes, with your intro and outro music added. Delivered as broadcast-ready MP3 and WAV.',
    {
      created: at('2026-08-29', '11:00'), ratio: 1.18, tags: ['podcast', 'audio', 'mixing'],
      images: [
        img(px(7383469), 'A podcast studio with microphones, an audio mixer and acoustic panels'),
        img(px(38493054), 'Dynamic microphones set up for a podcast recording'),
        img(px(32007691), 'A dimly lit podcast studio with microphones and headphones'),
      ],
      packages: [
        pkg('basic', 600, 3, 1, ['Up to 30 minutes', 'Noise clean-up and mastering']),
        pkg('standard', 1000, 3, 2, ['Up to 60 minutes', 'Intro and outro added', 'Show notes']),
        pkg('premium', 1800, 5, 3, ['Up to 90 minutes', 'Video podcast edit', '3 social clips']),
      ],
    }),
  gig('gig_animation', 'usr_kayla', 'video-animation', '60-second 2D explainer animation',
    'A 60-second animated explainer from script to final render: storyboard, custom characters, voice-over sync and background music.',
    {
      created: at('2026-08-28', '20:10'), ratio: 0.86, tags: ['animation', 'explainer', 'motion'],
      images: [
        img(px(8250889), 'A pencil resting on a storyboard sketch template'),
        img(px(33568904), 'A colourful cartoon character sketch with coloured pencils'),
        img(px(28608026), 'Someone drawing digital art on a tablet with a stylus'),
      ],
      packages: [
        pkg('basic', 4200, 10, 2, ['Script and storyboard', '60-second animation']),
        pkg('standard', 6500, 14, 3, ['Custom characters', 'Voice-over sync', 'Licensed music']),
        pkg('premium', 9800, 21, 4, ['Everything in Standard', '3 social cut-downs', 'Subtitles']),
      ],
    }),
  gig('gig_android', 'usr_ayanda', 'development', 'Android app bug fixes in Kotlin',
    'I’ll find and fix crashes, ANRs and UI bugs in your Kotlin or Java Android app, then send a short report of what changed and why.',
    {
      created: at('2026-08-28', '16:45'), ratio: 1.25, tags: ['android', 'kotlin', 'bug fixes'],
      images: [
        img(px(6901037), 'A hand holding a smartphone running Android'),
        img(px(48606), 'A laptop showing code next to a smartphone on a wooden table'),
        img(px(11780441), 'A smartphone held over app design sketches'),
      ],
      packages: [
        pkg('basic', 800, 2, 1, ['1 bug fix', 'Short change report']),
        pkg('standard', 2000, 4, 2, ['Up to 3 bug fixes', 'Crash log review']),
        pkg('premium', 4500, 7, 3, ['Up to 8 bug fixes', 'Performance pass', 'Play Store release build']),
      ],
    }),
  gig('gig_wedding', 'usr_nadia', 'design', 'Wedding stationery suite',
    'Matching invitations, RSVP cards and save-the-dates designed around your colours and theme, with print-ready files for any local printer.',
    {
      created: at('2026-08-28', '14:20'), ratio: 0.8, tags: ['wedding', 'invitations', 'print'],
      images: [
        img(px(11503476), 'Ornate wedding invitations and envelopes with floral accents'),
        img(px(31039955), 'A floral wedding invitation in soft pastel colours'),
        img(px(20074173), 'Peach envelopes sealed with wax and addressed in calligraphy'),
      ],
      packages: [
        pkg('basic', 1100, 5, 2, ['Invitation design', 'Print-ready PDF']),
        pkg('standard', 2200, 7, 3, ['Invitation', 'RSVP card', 'Save-the-date']),
        pkg('premium', 3800, 10, null, ['Full suite with menus and place cards', 'Welcome sign']),
      ],
    }),
  gig('gig_seo', 'usr_musa', 'marketing', 'SEO audit for WordPress sites',
    'A practical audit of your WordPress site’s speed, structure, keywords and Search Console data, with a prioritised fix list you can hand to any developer.',
    {
      created: at('2026-08-28', '13:00'), ratio: 1.2, tags: ['seo', 'wordpress', 'audit'],
      images: [
        img(px(139387), 'A laptop showing website analytics in a modern workspace'),
        img(px(12969403), 'A laptop displaying an analytics dashboard'),
        img(px(669619), 'A business report with colourful charts next to a laptop'),
      ],
      packages: [
        pkg('basic', 950, 3, 1, ['Up to 10 pages audited', 'Prioritised fix list']),
        pkg('standard', 1800, 5, 1, ['Up to 30 pages', 'Keyword research', 'Competitor check']),
        pkg('premium', 3500, 7, 2, ['Up to 100 pages', 'Fixes implemented', '1-month follow-up']),
      ],
    }),
  gig('gig_translation', 'usr_elna', 'writing', 'Afrikaans ↔ English translation, per 1 000 words',
    'Natural, accurate translation between Afrikaans and English for documents, websites and marketing copy, checked by a second native speaker.',
    {
      created: at('2026-08-28', '12:30'), ratio: 1.2, tags: ['translation', 'afrikaans', 'english'],
      images: [
        img(px(13752245), 'An open bilingual dictionary on a table'),
        img(px(226612), 'An open dictionary with a pen marking the page'),
        img(px(13745412), 'A stack of old dictionaries'),
      ],
      packages: [
        pkg('basic', 350, 2, 1, ['1 000 words', 'Native-speaker check']),
        pkg('standard', 650, 3, 2, ['2 000 words', 'Proofreading']),
        pkg('premium', 1500, 5, 2, ['5 000 words', 'Proofreading', 'Formatting kept']),
      ],
    }),
  gig('gig_event', 'usr_lwazi', 'photography', 'Event photography in Cape Town',
    'Relaxed, candid coverage of birthdays, launches and corporate events anywhere in the Cape Town metro, with edited photos in a private online gallery.',
    {
      created: at('2026-08-28', '12:15'), ratio: 0.93, tags: ['events', 'cape town', 'photography'],
      images: [
        img(px(38220700), 'A traditional dance performance at an outdoor event in Cape Town'),
        img(px(33714938), 'A photographer holding a professional camera at an outdoor event'),
        img(px(3821984), 'Camps Bay beachfront in Cape Town on a sunny day'),
      ],
      packages: [
        pkg('basic', 2800, 5, 1, ['2 hours of coverage', '80 edited photos']),
        pkg('standard', 4800, 7, 1, ['4 hours of coverage', '180 edited photos']),
        pkg('premium', 7500, 10, 2, ['8 hours of coverage', '400 edited photos', 'Same-day highlights']),
      ],
    }),
  gig('gig_excel', 'usr_priya', 'development', 'Excel dashboards and automation',
    'Turn messy spreadsheets into a clean, automated dashboard with pivot tables, charts and formulas that update when you paste in new data.',
    {
      created: at('2026-08-28', '12:10'), ratio: 1.2, tags: ['excel', 'dashboards', 'automation'],
      images: [
        img(px(6120209), 'A laptop showing data analysis charts'),
        img(px(5717072), 'A workspace with business charts and a laptop'),
        img(px(6694560), 'Printed analytics sheets beside a laptop'),
      ],
      packages: [
        pkg('basic', 1300, 3, 2, ['1 dashboard sheet', 'Up to 3 charts']),
        pkg('standard', 2400, 5, 3, ['Dashboard with 6 charts', 'Automated data clean-up']),
        pkg('premium', 4200, 7, 4, ['Multi-sheet dashboard', 'Power Query automation', 'Handover video']),
      ],
    }),
  gig('gig_voice', 'usr_bongani', 'music-audio', 'South African English voice-over',
    'A warm, clear South African English voice for adverts, explainers, e-learning and IVR, recorded in a treated home studio.',
    {
      created: at('2026-08-28', '12:05'), ratio: 1.0, tags: ['voice-over', 'audio', 'south african'],
      images: [
        img(px(6860630), 'A studio microphone with a pop filter'),
        img(px(3587475), 'A condenser microphone and headphones in a studio'),
        img(px(10854606), 'A recording room with a microphone, ring light and speakers'),
      ],
      packages: [
        pkg('basic', 700, 2, 1, ['Up to 100 words', 'Broadcast-quality WAV']),
        pkg('standard', 1400, 3, 2, ['Up to 300 words', 'Music bed added']),
        pkg('premium', 2600, 4, 3, ['Up to 800 words', 'Music and sound effects', 'Commercial use rights']),
      ],
    }),
  gig('gig_pitch', 'usr_chloe', 'design', 'Pitch deck design, 12 slides',
    'A clean, investor-ready pitch deck in PowerPoint or Google Slides, with charts and icons that make your numbers easy to follow.',
    {
      created: at('2026-08-28', '12:00'), ratio: 0.9, tags: ['pitch deck', 'presentation', 'slides'],
      images: [
        img(px(7413913), 'A founder presenting growth charts during a startup pitch'),
        img(px(7414310), 'A startup plan sketched on a whiteboard'),
        img(px(7414211), 'Someone reviewing business charts on paper'),
      ],
      packages: [
        pkg('basic', 1800, 4, 2, ['12 slides', 'Your content laid out']),
        pkg('standard', 3000, 6, 3, ['12 slides', 'Custom charts and icons', 'Speaker notes']),
        pkg('premium', 4800, 8, null, ['20 slides', 'Story and copy edit', 'Editable template']),
      ],
    }),

  // Lerato's other live gigs — older, so they appear on the second page of the feed.
  gig('gig_brand_refresh', 'usr_lerato', 'design', 'Brand refresh for existing logos',
    'Keep the recognition you’ve built and modernise the rest: a cleaned-up logo, updated colours and type, and before-and-after mockups.',
    {
      created: at('2026-08-28', '11:00'), ratio: 1.0, tags: ['rebrand', 'logo', 'branding'],
      images: [
        img(px(7598007), 'Branding elements with colour palettes and planning documents'),
        img(px(7598019), 'A branding moodboard with a colour palette'),
        img(px(27668992), 'Blue colour swatches arranged on a white background'),
      ],
      packages: [
        pkg('basic', 1600, 5, 2, ['Logo clean-up', 'Updated palette']),
        pkg('standard', 2800, 7, 3, ['Logo refresh', 'Palette and type', 'Mockups']),
        pkg('premium', 4200, 10, null, ['Everything in Standard', 'Mini brand guide', 'Social kit']),
      ],
    }),
  gig('gig_business_cards', 'usr_lerato', 'design', 'Business cards + letterhead',
    'Print-ready business cards and a matching letterhead that use your existing logo and colours.',
    {
      created: at('2026-08-28', '10:40'), ratio: 1.2, tags: ['business cards', 'print', 'stationery'],
      images: [
        img(px(5706015), 'Blank white business cards on a pastel orange background'),
        img(px(9878733), 'A stack of business cards on marble'),
        img(px(5420976), 'Business cards and a pen on a grey surface'),
      ],
      packages: [
        pkg('basic', 500, 3, 2, ['Double-sided business card']),
        pkg('standard', 900, 4, 3, ['Business card', 'Letterhead']),
        pkg('premium', 1500, 5, null, ['Card and letterhead', 'Email signature', 'Compliments slip']),
      ],
    }),
  gig('gig_social_templates', 'usr_lerato', 'design', 'Social media templates for Canva',
    'Editable Canva templates for posts and stories in your brand style, so you can publish consistently without starting from scratch.',
    {
      created: at('2026-08-28', '10:20'), ratio: 0.9, tags: ['canva', 'templates', 'social media'],
      images: [
        img(px(3850246), 'A phone showing creative social media images on an organiser'),
        img(px(7970812), 'Social media strategy documents on a desk with a laptop'),
        img(px(19458859), 'Yellow sticky notes with hashtag symbols'),
      ],
      packages: [
        pkg('basic', 700, 4, 2, ['6 post templates']),
        pkg('standard', 1200, 5, 3, ['10 post templates', '5 story templates']),
        pkg('premium', 2000, 7, null, ['20 post templates', '10 story templates', 'Highlight covers']),
      ],
    }),
  gig('gig_packaging', 'usr_lerato', 'design', 'Packaging design for food brands',
    'Shelf-ready packaging for sauces, snacks and baked goods: label layout, nutritional panel and print-ready dielines.',
    {
      created: at('2026-08-28', '10:00'), ratio: 1.2, tags: ['packaging', 'labels', 'food'],
      images: [
        img(px(15807279), 'Three white boxes of confectionery displayed outdoors'),
        img(px(4254008), 'Someone packing a paper bag at a kitchen counter'),
        img(px(9213886), 'A packaged meal in a clear container'),
      ],
      packages: [
        pkg('basic', 2200, 7, 2, ['1 label design', 'Print-ready file']),
        pkg('standard', 3800, 10, 3, ['Label and box design', '3D mockup']),
        pkg('premium', 6500, 14, null, ['Range of 3 products', '3D mockups', 'Printer liaison']),
      ],
    }),

  // Lerato's draft (no cover yet — matches the "Create a gig" design)
  gig('gig_menu', 'usr_lerato', 'design', 'Restaurant menu design',
    'Print-ready menus for cafés and restaurants, with a matching social post to announce the new menu.',
    {
      created: at('2026-10-09', '11:31'), ratio: 0.8, status: 'draft', tags: ['menu', 'print'], images: [],
      packages: [pkg('basic', 850, 5, 2)],
    }),

  // Gigs from the suspended account — hidden from clients, reported to admins.
  gig('gig_followers', 'usr_unknown', 'marketing', 'Guaranteed 10k followers',
    'Grow your Instagram fast with 10 000 guaranteed followers in 24 hours. 100% safe, no password needed.',
    {
      created: at('2026-10-07', '13:00'), ratio: 1.0, tags: ['instagram', 'followers'],
      images: [
        img(px(9822668), 'Social media icons floating over a smartphone'),
        img(px(11681097), 'A smartphone with social media icons on a wooden background'),
      ],
      packages: [pkg('basic', 300, 1, 0)],
    }),
  gig('gig_essay', 'usr_unknown', 'writing', 'Essay writing, any subject',
    'Any essay, any subject, written for you within 48 hours. Plagiarism-free and ready to submit.',
    {
      created: at('2026-10-07', '13:20'), ratio: 1.0, tags: ['essay', 'assignments'],
      images: [
        img(px(9052139), 'Someone writing in a notebook'),
        img(px(5390688), 'A hand writing notes with a ballpoint pen'),
      ],
      packages: [pkg('basic', 400, 2, 0)],
    }),
];

// ---------------------------------------------------------------------------
// Bookings (each one gets a matching transaction record when the DB is built)
// ---------------------------------------------------------------------------
const booking = (id, txnId, gigId, packageId, clientId, booked, startDate, status, brief) => ({
  id,
  txnId,
  gigId,
  packageId,
  clientId,
  createdAt: booked,
  startDate,
  status,
  brief,
  phone: '',
});

export const seedBookings = [
  // Lerato M. — the six rows shown in "Bookings received"
  booking('BKG-7Q4M2X', 'TXN-K8D3F2', 'gig_logo', 'standard', 'usr_nomsa', at('2026-10-09', '11:24'), '2026-10-14', 'confirmed',
    'Coffee cart called "Bean There" — warm, friendly, works on cups and a small sign.'),
  booking('BKG-3HN8VR', 'TXN-P2W9LC', 'gig_brand_refresh', 'basic', 'usr_sizwe', at('2026-10-08', '15:02'), '2026-10-16', 'confirmed',
    'Our plumbing business logo is 10 years old. Keep the tap icon, modernise the rest.'),
  booking('BKG-9TZ5KB', 'TXN-M4R7QX', 'gig_business_cards', 'basic', 'usr_lindiwe', at('2026-10-08', '10:18'), '2026-10-22', 'pending',
    'Cards for my hair salon, using the logo and colours I will send.'),
  booking('BKG-2LW6PD', 'TXN-B9H2ZN', 'gig_business_cards', 'basic', 'usr_thabo', at('2026-10-06', '09:41'), '2026-10-07', 'completed',
    'Business cards for my landscaping company.'),
  booking('BKG-8FC3MJ', 'TXN-T6K4WA', 'gig_social_templates', 'basic', 'usr_mia', at('2026-10-03', '14:27'), '2026-10-04', 'completed',
    'Instagram templates for my bakery, pastel colours please.'),
  booking('BKG-5RV9GH', 'TXN-Z3N8DE', 'gig_logo', 'basic', 'usr_kagiso', at('2026-09-28', '16:50'), '2026-10-01', 'completed',
    'Logo for a mobile car wash called Shine On.'),

  // Lerato M. — earlier completed work (all Basic) that makes up "Total earned"
  booking('BKG-4KD7TW', 'TXN-H5Q2RM', 'gig_logo', 'basic', 'usr_thabo', at('2026-09-01', '10:05'), '2026-09-03', 'completed', 'Logo for a garden service.'),
  booking('BKG-6PX2NE', 'TXN-W8C5JT', 'gig_logo', 'basic', 'usr_mia', at('2026-09-04', '13:12'), '2026-09-08', 'completed', 'Logo for a home bakery.'),
  booking('BKG-1MJ8QA', 'TXN-D7V3KP', 'gig_packaging', 'basic', 'usr_lindiwe', at('2026-09-05', '11:30'), '2026-09-10', 'completed', 'Label for a chilli sauce.'),
  booking('BKG-7WB4CZ', 'TXN-R2F9XG', 'gig_brand_refresh', 'basic', 'usr_kagiso', at('2026-09-07', '09:15'), '2026-09-09', 'completed', 'Refresh for a tutoring centre logo.'),
  booking('BKG-3NT9HU', 'TXN-L6M4BS', 'gig_business_cards', 'basic', 'usr_mia', at('2026-09-09', '15:45'), '2026-09-10', 'completed', 'Cards for the bakery.'),
  booking('BKG-9GE5LY', 'TXN-F3T8NW', 'gig_logo', 'basic', 'usr_lindiwe', at('2026-09-11', '12:00'), '2026-09-15', 'completed', 'Logo for a salon.'),
  booking('BKG-2VR7FK', 'TXN-Y9P2HD', 'gig_social_templates', 'basic', 'usr_thabo', at('2026-09-14', '08:50'), '2026-09-15', 'completed', 'Facebook templates for the garden service.'),
  booking('BKG-5HQ3XM', 'TXN-C4J7VR', 'gig_packaging', 'basic', 'usr_kagiso', at('2026-09-16', '14:22'), '2026-09-22', 'completed', 'Packaging for rusks.'),
  booking('BKG-8ZK6DB', 'TXN-N5X3QF', 'gig_logo', 'basic', 'usr_thabo', at('2026-09-18', '10:40'), '2026-09-21', 'completed', 'Logo for a second business.'),
  booking('BKG-4CY2WP', 'TXN-V7L9MB', 'gig_brand_refresh', 'basic', 'usr_mia', at('2026-09-21', '16:05'), '2026-09-24', 'completed', 'Refresh for a craft market stall.'),
  booking('BKG-6LU8RT', 'TXN-G2D6ZK', 'gig_business_cards', 'basic', 'usr_kagiso', at('2026-09-23', '11:11'), '2026-09-24', 'completed', 'Cards for the car wash.'),
  booking('BKG-1XF4JN', 'TXN-S8B3WE', 'gig_logo', 'basic', 'usr_lindiwe', at('2026-09-25', '13:37'), '2026-09-29', 'completed', 'Logo for a nail bar.'),

  // Nomsa K. — the client in the designs (3 upcoming, 2 completed)
  booking('BKG-4MP9ZS', 'TXN-Q3H7CV', 'gig_podcast', 'basic', 'usr_nomsa', at('2026-10-07', '18:02'), '2026-10-20', 'confirmed',
    'Episode 12 of our small-business podcast, about 28 minutes.'),
  booking('BKG-7DN2HW', 'TXN-E6R4TY', 'gig_cv', 'basic', 'usr_nomsa', at('2026-10-08', '20:15'), '2026-11-03', 'pending',
    'Two-page CV for marketing roles, plus a LinkedIn tidy-up if possible.'),
  booking('BKG-3JS8KQ', 'TXN-U2G5NA', 'gig_maths', 'basic', 'usr_nomsa', at('2026-09-05', '17:30'), '2026-09-08', 'completed',
    'Revision session on calculus for my younger brother.'),
  booking('BKG-9BW5ME', 'TXN-J8K2PL', 'gig_product', 'basic', 'usr_nomsa', at('2026-09-12', '10:48'), '2026-09-17', 'completed',
    'Five candle products for my online shop.'),
];

// ---------------------------------------------------------------------------
// Reports (admin "Reported gigs")
// ---------------------------------------------------------------------------
export const seedReports = [
  { id: 'rpt_1', gigId: 'gig_followers', reporterId: 'usr_sizwe', reason: 'Misleading claims', details: '', status: 'open', reportedAt: at('2026-10-08', '14:10') },
  { id: 'rpt_2', gigId: 'gig_essay', reporterId: 'usr_mia', reason: 'Academic dishonesty', details: '', status: 'open', reportedAt: at('2026-10-07', '16:45') },
];