// Industry-aware content catalog for Forge's deterministic design engine.
// Every entry shapes both copy and layout choices, so two prompts in different
// industries never look like the same template with a new colour.

const o = (t, d) => ({ t, d });

export const INDUSTRIES = {
  restaurant: {
    id: 'restaurant', label: 'restaurant', schema: 'Restaurant', tone: 'warm',
    palettes: ['ember', 'charcoal', 'sand', 'grove'],
    fonts: ['editorial', 'warm', 'classic'],
    eyebrow: 'Kitchen open today',
    headlines: ['Food worth *slowing down* for.', 'A table, a story, *a little ritual*.', 'Cooked fresh. *Poured with care.*'],
    subs: ['{name} serves seasonal plates and honest coffee in a room that feels like someone invited you over. Small menu, big flavour, no rush.'],
    nav: ['Menu', 'Our story', 'Visit'],
    offersKicker: 'On the menu',
    offersTitle: 'A short list, done properly.',
    offers: [
      o('Seasonal plates', 'Vegetables at their peak, cooked simply and plated without fuss.'),
      o('House coffee', 'Single-origin beans roasted weekly, brewed by people who care.'),
      o('Weekend brunch', 'Slow mornings with warm bread, soft eggs and something sweet.'),
      o('Private tables', 'Birthdays, launches and quiet dinners, arranged without the stress.')
    ],
    about: {
      title: 'A small room with a long memory.',
      body: 'We built {name} around one idea: cook food we want to eat, serve it the way we would to friends, and let the evening take its time. The menu changes with the market, not with a calendar.',
      points: ['Produce from growers we know', 'Bread baked each morning', 'Walk-ins always welcome']
    },
    stats: [{ v: '4.9', l: 'Average guest rating' }, { v: '18', l: 'Seats at the counter' }, { v: '7', l: 'Years on the same corner' }],
    quotes: [
      { q: 'The kind of place you plan your week around.', a: 'Meera K.', role: 'Regular since 2021' },
      { q: 'Simple food, quietly perfect. We stayed three hours.', a: 'Daniel R.', role: 'Weekend guest' }
    ],
    faq: [
      { q: 'Do you take walk-ins?', a: 'Yes. Half the room is kept for walk-ins, and the counter is always first come, first served.' },
      { q: 'Can you handle dietary needs?', a: 'Tell us when you book and the kitchen will build a plate around what you can eat.' },
      { q: 'Is there a dress code?', a: 'None. Come as you are, we only ask for patience when the room is full.' }
    ],
    gallery: [
      { t: 'The counter', d: 'Six seats, front row to the kitchen.' },
      { t: 'Morning bake', d: 'Sourdough out of the oven at seven.' },
      { t: 'Late plates', d: 'Small plates until close.' }
    ],
    marquee: ['Seasonal', 'House roasted', 'Open late', 'Walk-ins welcome', 'Baked daily'],
    contact: { title: 'Book a table, or just say hello.', body: 'Tell us the date, the number of guests and anything the kitchen should know.' },
    contactMeta: ['Tue to Sun, 9am to 11pm', 'Closed Mondays', '12 Market Lane']
  },

  saas: {
    id: 'saas', label: 'SaaS product', schema: 'SoftwareApplication', tone: 'crisp',
    palettes: ['midnight', 'harbor', 'cobalt', 'frost', 'noir'],
    fonts: ['grotesk', 'modern', 'editorial'],
    eyebrow: 'One workspace, fewer tabs',
    headlines: ['Ship the work, *not the busywork*.', 'Your team, finally *on the same page*.', 'Less admin. *More momentum.*'],
    subs: ['{name} brings your projects, notes and reporting into one calm workspace. Set it up in an afternoon, keep it for years.'],
    nav: ['Product', 'Pricing', 'Docs'],
    offersKicker: 'What it does',
    offersTitle: 'Everything you need, nothing you do not.',
    offers: [
      o('Live dashboards', 'See progress, blockers and spend in one view that updates itself.'),
      o('Automations', 'Move work forward with rules instead of reminders and status meetings.'),
      o('Shared docs', 'Notes live next to the project, so context never lives in someone\'s DMs.'),
      o('Reports that write themselves', 'Weekly summaries your leads will actually read, generated from real data.')
    ],
    about: {
      title: 'Built for teams who hate switching tabs.',
      body: '{name} started as an internal tool for a five-person studio. It stayed fast because every feature has to earn its place. No modules to bolt on, no consultant required.',
      points: ['Set up in under a day', 'Works with your existing tools', 'Data export whenever you want it']
    },
    stats: [{ v: '38', l: 'Percent less admin time', suffix: '%' }, { v: '12', l: 'Minutes to set up' }, { v: '99.9', l: 'Uptime last 12 months', suffix: '%' }],
    quotes: [
      { q: 'We cancelled three tools the month we switched. Nobody asked for them back.', a: 'Priya S.', role: 'Head of Operations' },
      { q: 'The weekly report alone saves me a Friday afternoon.', a: 'Tom A.', role: 'Engineering Lead' }
    ],
    faq: [
      { q: 'Can we migrate our existing data?', a: 'Yes. CSV import covers projects and tasks, and the team will map custom fields with you on paid plans.' },
      { q: 'How does billing work?', a: 'Per workspace, billed monthly. Cancel any time and keep access until the end of the period.' },
      { q: 'Do you offer a free trial?', a: 'The free plan has no time limit and covers two active projects, so you can test it with real work.' }
    ],
    pricing: {
      title: 'Pricing that stays boring.',
      note: 'All plans include unlimited guests and data export.',
      tiers: [
        { name: 'Starter', price: 'Free', note: 'For trying it on real work', items: ['2 active projects', '3 members', 'Core dashboards'], cta: 'Start free' },
        { name: 'Team', price: '₹799', note: 'per month, per workspace', items: ['Unlimited projects', 'Automations', 'Weekly reports', 'Priority support'], cta: 'Choose Team', highlight: true },
        { name: 'Studio', price: '₹2,499', note: 'per month, per workspace', items: ['Everything in Team', 'SSO', 'Audit log', 'Onboarding call'], cta: 'Talk to us' }
      ]
    },
    marquee: ['Fast by default', 'No setup fee', 'Cancel anytime', 'Weekly reports', 'Data export'],
    contact: { title: 'Start with a real project.', body: 'Tell us what you are trying to run and we will show you the shortest path through it.' },
    contactMeta: ['Replies within one working day', 'Onboarding included on Team', 'Remote, EU and India hours']
  },

  agency: {
    id: 'agency', label: 'design studio', schema: 'Organization', tone: 'confident',
    palettes: ['ink', 'noir', 'ember', 'cobalt'],
    fonts: ['display', 'modern', 'classic'],
    eyebrow: 'Independent design studio',
    headlines: ['Brands built to be *remembered*.', 'Strategy first. *Beautiful* second.', 'We make the *first impression* do the work.'],
    subs: ['{name} is a small studio for brands that have outgrown their old look. Positioning, identity and the website that carries it.'],
    nav: ['Work', 'Services', 'Studio'],
    offersKicker: 'How we help',
    offersTitle: 'Three ways in, one standard.',
    offers: [
      o('Brand strategy', 'The words, the position and the story, settled before anyone opens a design file.'),
      o('Visual identity', 'Logo, type, colour and the rules that keep it consistent as you grow.'),
      o('Website design', 'Fast, accessible sites that look like the brand and convert like a sales page.'),
      o('Ongoing partnership', 'A design team on call for launches, campaigns and the small things.')
    ],
    about: {
      title: 'Small on purpose.',
      body: '{name} stays deliberately small: one senior team, a handful of clients at a time. You work with the people doing the work, not an account layer in between.',
      points: ['Senior team only', 'Fixed scope, fixed price', 'Two clients per month']
    },
    stats: [{ v: '40', l: 'Brands launched' }, { v: '6', l: 'Weeks to launch' }, { v: '92', l: 'Clients return', suffix: '%' }],
    quotes: [
      { q: 'They asked better questions than our last three agencies combined.', a: 'Rohan M.', role: 'Founder, packaged goods' },
      { q: 'The site paid for itself in six weeks. No exaggeration.', a: 'Elena V.', role: 'Marketing Director' }
    ],
    faq: [
      { q: 'What does a project cost?', a: 'Identity projects start around ₹1.8L, websites around ₹2.4L. You get a fixed quote before anything begins.' },
      { q: 'How long does it take?', a: 'Most projects run four to six weeks, with one review round per stage built in.' },
      { q: 'Do you work remotely?', a: 'Yes. Two calls a week, a shared board for everything else, and no timezone drama.' }
    ],
    gallery: [
      { t: 'Northline', d: 'Identity and packaging' },
      { t: 'Atlas Health', d: 'Product site, 2026' },
      { t: 'Form & Field', d: 'Brand system' }
    ],
    pricing: {
      title: 'Packages, not hourly surprises.',
      note: 'Every engagement starts with a short paid discovery call.',
      tiers: [
        { name: 'Identity', price: '₹1.8L', note: 'from, 4 weeks', items: ['Strategy session', 'Logo and type system', 'Brand guidelines'], cta: 'Enquire' },
        { name: 'Identity + site', price: '₹3.6L', note: 'from, 6 weeks', items: ['Everything in Identity', 'Website design and build', 'Launch support'], cta: 'Enquire', highlight: true },
        { name: 'Partner', price: '₹45k', note: 'per month, 3 month minimum', items: ['Design on demand', 'Monthly improvements', 'Priority scheduling'], cta: 'Talk to us' }
      ]
    },
    marquee: ['Strategy', 'Identity', 'Web', 'Motion', 'Copy'],
    contact: { title: 'Tell us what is changing.', body: 'A short note about the brand, the timeline and the decision you are trying to make is enough to start.' },
    contactMeta: ['Studio hours, Mon to Fri', 'Remote across IST and CET', 'Currently booking next month']
  },

  portfolio: {
    id: 'portfolio', label: 'portfolio', schema: 'Person', tone: 'personal',
    palettes: ['sand', 'ink', 'bloom', 'frost'],
    fonts: ['display', 'editorial', 'modern'],
    eyebrow: 'Selected work, 2022 to 2026',
    headlines: ['I design the *quiet details* people remember.', 'Work that *explains itself*.', 'Making complex things *feel simple*.'],
    subs: ['{name} is a product designer working with small teams on interfaces, systems and the odd impossible brief.'],
    nav: ['Work', 'About', 'Contact'],
    offersKicker: 'What I do',
    offersTitle: 'A narrow set of things, done well.',
    offers: [
      o('Product design', 'Flows, screens and prototypes for products that need to ship this quarter.'),
      o('Design systems', 'Tokens, components and documentation your engineers will actually use.'),
      o('Brand and web', 'Portfolio sites and small brand systems for independent studios.'),
      o('Design review', 'A fresh pair of eyes on a flow you have stared at for too long.')
    ],
    about: {
      title: 'Ten years of shipping, in six lines.',
      body: 'I have worked in-house, in agencies and alone. The pattern is the same: understand the constraint, cut what does not earn its place, then polish what is left. My work tends to be quiet, dense and fast.',
      points: ['Available for new projects in spring', 'Based in Berlin, working remotely', 'Comfortable in Figma, code and workshops']
    },
    stats: [{ v: '48', l: 'Products shipped' }, { v: '11', l: 'Years in practice' }, { v: '9', l: 'Industries worked in' }],
    quotes: [
      { q: 'The clearest thinking we have had on this product, full stop.', a: 'Sam O.', role: 'Founder' },
      { q: 'Handed engineering a system they still use two years later.', a: 'Nadia F.', role: 'Engineering Manager' }
    ],
    faq: [
      { q: 'Are you taking new work?', a: 'One project slot is open each month. Send a note with scope and timing.' },
      { q: 'Do you work with developers?', a: 'Happily. I can hand off specs, pair on implementation, or build the front end myself.' },
      { q: 'What is your rate?', a: 'Day rate for short work, fixed price for scoped projects. Both are shared after a short call.' }
    ],
    gallery: [
      { t: 'Ledger', d: 'Finance app, 2025' },
      { t: 'Slow Studio', d: 'Brand and site' },
      { t: 'Field Notes', d: 'Editorial system' }
    ],
    marquee: ['Product', 'Systems', 'Prototypes', 'Front end', 'Workshops'],
    contact: { title: 'Have something worth building?', body: 'Tell me what you are making, who it is for and when it needs to exist. I answer every note.' },
    contactMeta: ['Remote, CET', 'One project slot per month', 'References on request']
  },

  shop: {
    id: 'shop', label: 'online store', schema: 'Store', tone: 'friendly',
    palettes: ['bloom', 'sand', 'ember', 'frost'],
    fonts: ['modern', 'warm', 'grotesk'],
    eyebrow: 'Small batch, made to last',
    headlines: ['Objects worth *keeping around*.', 'Made slowly. *Used daily.*', 'Fewer things, *better things*.'],
    subs: ['{name} makes a small range of everyday goods with materials we can name and makers we can visit.'],
    nav: ['Shop', 'Materials', 'About'],
    offersKicker: 'Why shop here',
    offersTitle: 'The short version.',
    offers: [
      o('Made in small batches', 'We produce what we can check by hand, then restock when it is right.'),
      o('Materials you can trace', 'Every product lists where it came from and how to care for it.'),
      o('Free returns for 30 days', 'If it does not fit your life, send it back. No forms, no fuss.'),
      o('Repairs, not replacements', 'We fix what we make, at cost, for as long as we are around.')
    ],
    about: {
      title: 'A shop built on restraint.',
      body: '{name} began with one product and a stubborn rule: nothing gets added until it is clearly better than what we already sell. The result is a short catalogue and a lot of repeat customers.',
      points: ['Plastic-free packaging', 'Shipping in 48 hours', 'Every order packed by hand']
    },
    stats: [{ v: '4.8', l: 'Average review' }, { v: '30', l: 'Day returns' }, { v: '12', l: 'Makers in our network' }],
    quotes: [
      { q: 'Third order this year. The quality is genuinely consistent.', a: 'Anika P.', role: 'Customer since 2023' },
      { q: 'Arrived beautifully packed, two days early.', a: 'Josh B.', role: 'First order' }
    ],
    faq: [
      { q: 'How long does delivery take?', a: 'Orders leave within 48 hours. Domestic delivery is two to four working days.' },
      { q: 'What is your return policy?', a: 'Thirty days, unused, with the original packaging. Return shipping is free domestically.' },
      { q: 'Do you restock sold-out items?', a: 'Most pieces return within a month. Join the restock list on any product page.' }
    ],
    gallery: [
      { t: 'The everyday set', d: 'Four pieces, one box' },
      { t: 'Linen series', d: 'Washed, never bleached' },
      { t: 'Gift edit', d: 'Under ₹2,000' }
    ],
    pricing: {
      title: 'Sets and bundles.',
      note: 'Prices include tax. Free shipping over ₹1,500.',
      tiers: [
        { name: 'Single', price: '₹640', note: 'one piece', items: ['One item', 'Plastic-free wrap', '30 day returns'], cta: 'Shop now' },
        { name: 'Everyday set', price: '₹2,200', note: 'four pieces, save 15%', items: ['Four bestsellers', 'Gift box', 'Free shipping'], cta: 'Add to cart', highlight: true },
        { name: 'Studio set', price: '₹4,800', note: 'eight pieces, save 20%', items: ['Eight pieces', 'Restock priority', 'Repair for life'], cta: 'Add to cart' }
      ]
    },
    marquee: ['Small batch', 'Free returns', 'Plastic free', 'Made to last', 'Ships in 48h'],
    contact: { title: 'Questions before you order?', body: 'Sizing, materials, delivery, or a gift note: write to us and a person will reply.' },
    contactMeta: ['Support, Mon to Sat', 'Free returns, 30 days', 'Ships worldwide']
  },

  education: {
    id: 'education', label: 'school', schema: 'EducationalOrganization', tone: 'encouraging',
    palettes: ['harbor', 'grove', 'sand', 'frost'],
    fonts: ['classic', 'editorial', 'modern'],
    eyebrow: 'Admissions open',
    headlines: ['Curiosity, *taught properly*.', 'A school that *makes room* for questions.', 'Learning that *stays with you*.'],
    subs: ['{name} is a small school where students are known by name, teachers have time to teach, and progress is measured in understanding, not just marks.'],
    nav: ['Programmes', 'Campus', 'Admissions'],
    offersKicker: 'Programmes',
    offersTitle: 'From first steps to final project.',
    offers: [
      o('Early years', 'Play-led learning with two teachers in every room and space to move.'),
      o('Primary', 'Reading, numbers and the habit of asking why, taught in small groups.'),
      o('Middle school', 'Projects that cross subjects, so maths means something outside a worksheet.'),
      o('Senior school', 'Board preparation with real mentoring and university guidance.')
    ],
    about: {
      title: 'Small classes, long conversations.',
      body: 'At {name} we keep classes under twenty and give teachers time to plan together. Families get a named advisor who knows the child, not just the roll number.',
      points: ['1:9 teacher to student ratio', 'Named advisor for every family', 'Transport across the city']
    },
    stats: [{ v: '1:9', l: 'Teacher to student' }, { v: '22', l: 'Years teaching' }, { v: '96', l: 'Families who recommend us', suffix: '%' }],
    quotes: [
      { q: 'Our daughter went from hiding in class to running the debate club.', a: 'Ritu A.', role: 'Parent, Grade 7' },
      { q: 'Teachers reply to email. That alone is rare.', a: 'Mark D.', role: 'Parent, Grade 3' }
    ],
    faq: [
      { q: 'When do admissions open?', a: 'Applications open in November for the following academic year, with rolling places when seats free up.' },
      { q: 'Do you provide transport?', a: 'Yes, on six routes across the city, with a staff member on every bus.' },
      { q: 'Can we visit first?', a: 'Campus tours run every Wednesday morning during term. Book a slot through the form below.' }
    ],
    gallery: [
      { t: 'The library', d: 'Open until five, every day' },
      { t: 'Maker lab', d: 'Tools, wood and a lot of glue' },
      { t: 'The field', d: 'Sport four afternoons a week' }
    ],
    pricing: {
      title: 'Fees, stated plainly.',
      note: 'Sibling and need-based support available. No hidden annual charges.',
      tiers: [
        { name: 'Early years', price: '₹68k', note: 'per term', items: ['Full day programme', 'Meals included', 'Two teachers per room'], cta: 'Ask about places' },
        { name: 'Primary', price: '₹84k', note: 'per term', items: ['Small groups', 'Books and materials', 'After-school clubs'], cta: 'Ask about places', highlight: true },
        { name: 'Senior', price: '₹96k', note: 'per term', items: ['Board preparation', 'University guidance', 'Lab access'], cta: 'Ask about places' }
      ]
    },
    marquee: ['Admissions open', 'Small classes', 'Campus tours', '1:9 ratio', 'Named advisors'],
    contact: { title: 'Come see the campus.', body: 'Book a Wednesday tour, or send a question about admissions and we will reply the same week.' },
    contactMeta: ['Tours, Wednesday 9am', 'Admissions, Mon to Fri', 'Transport on six routes']
  },

  health: {
    id: 'health', label: 'clinic', schema: 'MedicalBusiness', tone: 'calm',
    palettes: ['frost', 'grove', 'harbor', 'sand'],
    fonts: ['modern', 'classic', 'warm'],
    eyebrow: 'Accepting new patients',
    headlines: ['Care that *takes its time*.', 'Clear answers, *calm rooms*.', 'Your health, *properly explained*.'],
    subs: ['{name} is a small clinic with unhurried appointments, plain-language explanations and a plan you leave understanding.'],
    nav: ['Services', 'Team', 'Book'],
    offersKicker: 'Services',
    offersTitle: 'Care without the conveyor belt.',
    offers: [
      o('General medicine', 'Forty-minute first appointments, because history matters more than a form.'),
      o('Preventive checks', 'Annual reviews, blood work and a plan you can actually follow.'),
      o('Physiotherapy', 'Hands-on treatment for backs, knees and the desk-related aches.'),
      o('Second opinions', 'Bring your scans and questions. We will read them with you.')
    ],
    about: {
      title: 'A clinic that explains itself.',
      body: '{name} was founded by clinicians tired of six-minute consultations. Appointments are longer, notes are shared with you, and referrals come with a reason.',
      points: ['Same-week appointments', 'Notes shared after every visit', 'Wheelchair accessible rooms']
    },
    stats: [{ v: '40', l: 'Minute first visit' }, { v: '4.9', l: 'Patient rating' }, { v: '6', l: 'Clinicians on team' }],
    quotes: [
      { q: 'First doctor in years who drew a diagram instead of handing me a prescription.', a: 'Farah N.', role: 'Patient' },
      { q: 'The follow-up call two days later was unexpected and welcome.', a: 'George T.', role: 'Patient' }
    ],
    faq: [
      { q: 'Do you accept insurance?', a: 'We work with major providers and issue itemised invoices for reimbursement. Ask when you book.' },
      { q: 'How soon can I be seen?', a: 'Most appointments are available within three working days, and urgent slots are held daily.' },
      { q: 'Can I get my records?', a: 'Yes. Visit notes and test results are shared in your patient portal after each appointment.' }
    ],
    marquee: ['Same-week visits', 'Longer appointments', 'Shared notes', 'Accessible rooms', 'Plain language'],
    contact: { title: 'Book an appointment.', body: 'Tell us what is going on and when you are free. The front desk will confirm within one working day.' },
    contactMeta: ['Mon to Sat, 8am to 7pm', 'Urgent slots daily', 'Ground floor, step-free']
  },

  fitness: {
    id: 'fitness', label: 'studio', schema: 'HealthClub', tone: 'energetic',
    palettes: ['noir', 'citrus', 'ink', 'grove'],
    fonts: ['display', 'grotesk', 'modern'],
    eyebrow: 'First class is free',
    headlines: ['Stronger, *one session* at a time.', 'Train with *people who notice*.', 'Progress you can *feel on Monday*.'],
    subs: ['{name} is a small training studio with capped classes, real coaching and programmes that fit around a working week.'],
    nav: ['Classes', 'Coaches', 'Timetable'],
    offersKicker: 'Training',
    offersTitle: 'Pick your pace.',
    offers: [
      o('Strength', 'Barbell basics and progressive plans, coached in groups of eight.'),
      o('Conditioning', 'Thirty minutes of honest work for people short on time.'),
      o('Mobility', 'Slow sessions for hips, shoulders and the damage of desk work.'),
      o('One to one', 'A dedicated coach, a plan built around your calendar and history.')
    ],
    about: {
      title: 'A gym without the theatre.',
      body: '{name} keeps classes under ten, coaches on the floor and skips the mirror selfie wall. You will get a plan, a check-in every month and a room that knows your name.',
      points: ['Capped classes of eight', 'Monthly progress check', 'No lock-in contracts']
    },
    stats: [{ v: '8', l: 'People per class' }, { v: '4.9', l: 'Member rating' }, { v: '6', l: 'Sessions a day' }],
    quotes: [
      { q: 'First gym where someone corrected my form in week one.', a: 'Aisha R.', role: 'Member, 14 months' },
      { q: 'Deadlift up 40kg and my back stopped hurting.', a: 'Ben K.', role: 'Member, 8 months' }
    ],
    faq: [
      { q: 'I am a complete beginner. Is that fine?', a: 'Most members start from zero. Your first session is a private intro, not a class.' },
      { q: 'Is there a contract?', a: 'Monthly, cancel with two weeks notice. No joining fee, no annual lock-in.' },
      { q: 'Do you have showers?', a: 'Yes, plus towels and lockers. Bring shoes, we have everything else.' }
    ],
    pricing: {
      title: 'Simple memberships.',
      note: 'First class free. No joining fee.',
      tiers: [
        { name: 'Drop in', price: '₹450', note: 'per session', items: ['Any class', 'Towel and locker', 'No commitment'], cta: 'Book a class' },
        { name: 'Unlimited', price: '₹3,200', note: 'per month', items: ['All classes', 'Monthly check-in', 'Guest pass'], cta: 'Join now', highlight: true },
        { name: 'Coached', price: '₹7,500', note: 'per month', items: ['Two 1:1 sessions', 'Unlimited classes', 'Programme review'], cta: 'Talk to a coach' }
      ]
    },
    marquee: ['Capped classes', 'No lock-in', 'First class free', 'Real coaching', 'Open early'],
    contact: { title: 'Try a class this week.', body: 'Tell us your goal and what time you train. We will find the right first session.' },
    contactMeta: ['Open 6am to 9pm', 'Classes every day', 'Two minutes from the station']
  },

  realestate: {
    id: 'realestate', label: 'property agency', schema: 'RealEstateAgent', tone: 'assured',
    palettes: ['sand', 'ink', 'grove', 'frost'],
    fonts: ['classic', 'editorial', 'modern'],
    eyebrow: 'Homes, handled well',
    headlines: ['The right home, *without the noise*.', 'Local knowledge. *Honest advice.*', 'Moving made *measurably calmer*.'],
    subs: ['{name} represents a small number of homes at a time, with photography, pricing and paperwork handled by the same person who shows you around.'],
    nav: ['Listings', 'Selling', 'About'],
    offersKicker: 'How we work',
    offersTitle: 'Fewer listings, more attention.',
    offers: [
      o('Buying', 'A short list matched to how you actually live, not just your budget.'),
      o('Selling', 'Proper photography, honest pricing and viewings that respect your evenings.'),
      o('Rentals', 'Managed tenancies with one point of contact and a response time we publish.'),
      o('Valuations', 'A walk-through, a written number and the reasoning behind it.')
    ],
    about: {
      title: 'A local agency that answers the phone.',
      body: '{name} has worked the same neighbourhood for a decade. We take on a limited number of homes so that every seller gets the senior partner, and every buyer gets an answer the same day.',
      points: ['One named contact per home', 'Photography included', 'Published response times']
    },
    stats: [{ v: '18', l: 'Days average to offer' }, { v: '640', l: 'Homes matched' }, { v: '4.9', l: 'Client rating' }],
    quotes: [
      { q: 'Sold in eleven days, above asking, with one honest conversation about price.', a: 'Laura H.', role: 'Seller' },
      { q: 'They talked us out of a house. That is when we trusted them.', a: 'Vikram J.', role: 'Buyer' }
    ],
    faq: [
      { q: 'What do you charge to sell?', a: 'A fixed percentage agreed in writing before photography begins, with no marketing extras.' },
      { q: 'Can you help first-time buyers?', a: 'Yes, including mortgage introductions and a plain-English walk through every document.' },
      { q: 'Do you manage rentals?', a: 'We manage a small portfolio within a few kilometres, so repairs stay quick.' }
    ],
    gallery: [
      { t: 'Alder House', d: 'Four beds, garden office' },
      { t: 'Marlow Street', d: 'Two beds, top floor' },
      { t: 'The Old Works', d: 'Converted, three beds' }
    ],
    marquee: ['Local since 2016', 'Honest pricing', 'Same-day replies', 'Proper photography', 'Limited listings'],
    contact: { title: 'Thinking of moving?', body: 'Tell us where you are and where you would like to be. A valuation or a shortlist is a good place to start.' },
    contactMeta: ['Mon to Sat, 9am to 6pm', 'Viewings by appointment', 'Valuations, no obligation']
  },

  travel: {
    id: 'travel', label: 'travel company', schema: 'TravelAgency', tone: 'warm',
    palettes: ['harbor', 'sand', 'grove', 'midnight'],
    fonts: ['editorial', 'warm', 'display'],
    eyebrow: 'Small groups, long memories',
    headlines: ['Go further, *slowly*.', 'Trips with *room to wander*.', 'Places that *reward patience*.'],
    subs: ['{name} runs small-group journeys with local guides, real free time and none of the coach-tour choreography.'],
    nav: ['Journeys', 'Guides', 'About'],
    offersKicker: 'How a trip works',
    offersTitle: 'Planned enough, and no more.',
    offers: [
      o('Small groups', 'Twelve travellers maximum, so a village square stays a village square.'),
      o('Local guides', 'People who live there, paid properly, with the stories that matter.'),
      o('Free afternoons', 'Space in every itinerary to follow a smell, a market or a recommendation.'),
      o('Honest logistics', 'Flights, transfers and permits explained before you pay, not after.')
    ],
    about: {
      title: 'Travel at the speed of a conversation.',
      body: '{name} began with one route and a borrowed minibus. We still design trips the same way: walk it first, eat where the guide eats, and cut anything that exists only to fill a brochure.',
      points: ['Maximum twelve travellers', 'Guides paid year-round', 'Carbon cost shown per trip']
    },
    stats: [{ v: '12', l: 'Travellers per trip' }, { v: '36', l: 'Journeys run' }, { v: '4.9', l: 'Traveller rating' }],
    quotes: [
      { q: 'The free afternoon in Chefchaouen was the best four hours of the year.', a: 'Nina W.', role: 'Traveller, Morocco' },
      { q: 'Our guide grew up two streets away. It showed.', a: 'Carlos D.', role: 'Traveller, Portugal' }
    ],
    faq: [
      { q: 'Are flights included?', a: 'No. We book ground arrangements and share exact flight windows so you can choose your own carrier.' },
      { q: 'How fit do I need to be?', a: 'Each journey lists its walking level. Most days are gentle, with one longer option you can skip.' },
      { q: 'What if I travel alone?', a: 'Roughly half our travellers come alone. Single rooms are available for a supplement.' }
    ],
    gallery: [
      { t: 'Northern coast', d: '8 days, spring' },
      { t: 'Hill towns', d: '6 days, autumn' },
      { t: 'Island winter', d: '5 days, February' }
    ],
    marquee: ['Small groups', 'Local guides', 'Free afternoons', '12 travellers max', 'Walked first'],
    contact: { title: 'Which journey is calling?', body: 'Tell us the month, the pace you like and whether you are travelling alone. We will send two options.' },
    contactMeta: ['Replies within two days', 'Trips, spring to autumn', 'Guides, paid year-round']
  },

  finance: {
    id: 'finance', label: 'financial firm', schema: 'FinancialService', tone: 'steady',
    palettes: ['harbor', 'ink', 'noir', 'frost'],
    fonts: ['classic', 'modern', 'editorial'],
    eyebrow: 'Fee-only advice',
    headlines: ['Money, *explained plainly*.', 'A plan you can *actually follow*.', 'Fewer products. *Better decisions.*'],
    subs: ['{name} is a fee-only advisory practice. No commissions, no product pushing, just a written plan and a person who answers when markets get loud.'],
    nav: ['Services', 'Approach', 'Contact'],
    offersKicker: 'Advice',
    offersTitle: 'What we actually do.',
    offers: [
      o('Financial planning', 'A written plan covering cash flow, goals, insurance and retirement.'),
      o('Investment management', 'Low-cost, diversified portfolios, rebalanced on rules not headlines.'),
      o('Tax coordination', 'Planning that works with your accountant instead of duplicating them.'),
      o('Annual reviews', 'One long meeting a year, plus a call whenever life changes.')
    ],
    about: {
      title: 'Paid by clients, not by products.',
      body: '{name} charges a flat fee so the advice has no hidden incentive. We manage a limited number of households, which is why the person who builds the plan is the person you call.',
      points: ['Fee-only, no commissions', 'Fiduciary standard', 'One adviser per household']
    },
    stats: [{ v: '240', l: 'Households advised' }, { v: '0', l: 'Commissions taken' }, { v: '14', l: 'Years in practice' }],
    quotes: [
      { q: 'The first adviser who told us to buy less, not more.', a: 'Deepa V.', role: 'Client since 2019' },
      { q: 'I finally understand where the money goes each month.', a: 'Alan P.', role: 'Client since 2022' }
    ],
    faq: [
      { q: 'How are you paid?', a: 'A fixed annual fee based on complexity, agreed in writing. No commissions or product payments.' },
      { q: 'Is there a minimum?', a: 'We work with households from ₹25L in investable assets, and offer a one-off plan for those below.' },
      { q: 'Do you custody assets?', a: 'No. Your money stays with your own broker or bank, so we never hold client funds.' }
    ],
    marquee: ['Fee only', 'No commissions', 'Written plans', 'Fiduciary', 'Flat fee'],
    contact: { title: 'Start with a conversation.', body: 'Tell us roughly where you are and what is keeping you up. The first call is thirty minutes and free.' },
    contactMeta: ['Mon to Fri, 9am to 6pm', 'First call free', 'Video or in person']
  },

  event: {
    id: 'event', label: 'conference', schema: 'Event', tone: 'bold',
    palettes: ['noir', 'cobalt', 'midnight', 'citrus'],
    fonts: ['display', 'grotesk', 'modern'],
    eyebrow: 'One day, one track',
    headlines: ['One room. *Twelve good talks.*', 'The conference that *skips the filler*.', 'Ideas worth *a train ticket*.'],
    subs: ['{name} is a single-day, single-track event for people who build things. No sponsor keynotes, no parallel sessions, no badge-scanning maze.'],
    nav: ['Programme', 'Speakers', 'Tickets'],
    offersKicker: 'The format',
    offersTitle: 'Why one track works.',
    offers: [
      o('Twelve talks, no overlap', 'You will not miss the one you came for because of a scheduling clash.'),
      o('Twenty-five minute slots', 'Enough for a real idea, short enough to stay sharp.'),
      o('Long breaks', 'Forty minutes between blocks, because the hallway is the point.'),
      o('Recorded properly', 'Every talk filmed and published free within a month.')
    ],
    about: {
      title: 'Built by attendees, not sponsors.',
      body: '{name} is run by a small volunteer team. Ticket money covers the room, the filming and the speakers\' travel. Nobody buys a keynote slot, and the programme is chosen by a review panel.',
      points: ['Single track, all day', 'Talks published free', 'Volunteer run']
    },
    stats: [{ v: '12', l: 'Talks' }, { v: '400', l: 'Seats' }, { v: '1', l: 'Stage' }],
    quotes: [
      { q: 'The only conference where I stayed for the last talk.', a: 'Iris M.', role: 'Attendee 2025' },
      { q: 'Met three future collaborators in one coffee break.', a: 'Owen L.', role: 'Attendee 2024' }
    ],
    faq: [
      { q: 'Is it recorded?', a: 'Yes. Talks are filmed and published free, usually within four weeks.' },
      { q: 'Are tickets refundable?', a: 'Full refund up to two weeks before, and you can transfer the ticket to anyone at any time.' },
      { q: 'Is the venue accessible?', a: 'Step-free access, hearing loop, and reserved seating near the front on request.' }
    ],
    pricing: {
      title: 'Tickets.',
      note: 'Prices include lunch, coffee and the recording archive.',
      tiers: [
        { name: 'Early', price: '₹1,900', note: 'limited, until sold out', items: ['Full day', 'Lunch and coffee', 'Talk recordings'], cta: 'Get a ticket' },
        { name: 'Standard', price: '₹2,800', note: 'regular price', items: ['Full day', 'Lunch and coffee', 'Talk recordings', 'After party'], cta: 'Get a ticket', highlight: true },
        { name: 'Student', price: '₹900', note: 'with valid ID', items: ['Full day', 'Lunch and coffee', 'Talk recordings'], cta: 'Get a ticket' }
      ]
    },
    marquee: ['Single track', '12 talks', 'One stage', 'Talks free online', 'Volunteer run'],
    contact: { title: 'Questions, or a talk idea?', body: 'Suggestions for the programme and practical questions both land in the same inbox, read by a human.' },
    contactMeta: ['Doors at 9am', 'Single day, single track', 'Step-free venue']
  },

  nonprofit: {
    id: 'nonprofit', label: 'charity', schema: 'NGO', tone: 'warm',
    palettes: ['grove', 'harbor', 'sand', 'bloom'],
    fonts: ['classic', 'modern', 'warm'],
    eyebrow: 'Community funded',
    headlines: ['Small acts, *steady change*.', 'Closer than you *think*.', 'Help that *stays local*.'],
    subs: ['{name} works with neighbourhood groups on food, shelter and schooling, funded by people who live nearby.'],
    nav: ['Our work', 'Impact', 'Donate'],
    offersKicker: 'Where the money goes',
    offersTitle: 'Three programmes, one neighbourhood.',
    offers: [
      o('Community kitchen', 'Hot meals five days a week, cooked and served by volunteers.'),
      o('Homework club', 'A quiet room, two teachers and a lift home after dark.'),
      o('Winter shelter', 'Forty beds from November to March, with casework support.'),
      o('Emergency grants', 'Small, fast payments for rent, medicine and school costs.')
    ],
    about: {
      title: 'Run by the people it serves.',
      body: '{name} is governed by a board that includes four people who use our services. Every programme has a local lead, and our accounts are published in full each quarter.',
      points: ['Accounts published quarterly', 'Local board majority', 'Volunteers, not contractors']
    },
    stats: [{ v: '48k', l: 'Meals served' }, { v: '180', l: 'Volunteers' }, { v: '91', l: 'Paise per rupee to programmes' }],
    quotes: [
      { q: 'They paid the rent in four days. No forms in triplicate.', a: 'Sunita B.', role: 'Grant recipient' },
      { q: 'I volunteer Saturdays. It is the best two hours of my week.', a: 'Peter N.', role: 'Volunteer' }
    ],
    faq: [
      { q: 'How much goes to programmes?', a: 'Ninety-one paise of every rupee reaches a programme. The rest covers audit, insurance and a part-time coordinator.' },
      { q: 'Can I volunteer?', a: 'Yes, Saturdays and weekday evenings. No experience needed, and we pay your travel.' },
      { q: 'Are donations tax deductible?', a: 'We are registered for local tax relief and issue receipts for every donation.' }
    ],
    marquee: ['Community funded', 'Local board', 'Accounts public', 'Five days a week', 'Volunteer led'],
    contact: { title: 'Give an hour, or a blanket.', body: 'Tell us how you would like to help. Donations, supplies and time are all useful, and all logged.' },
    contactMeta: ['Office, Mon to Fri', 'Kitchen, 9am to 6pm', 'Donations, any amount']
  },

  beauty: {
    id: 'beauty', label: 'salon', schema: 'BeautySalon', tone: 'warm',
    palettes: ['bloom', 'sand', 'noir', 'frost'],
    fonts: ['warm', 'display', 'editorial'],
    eyebrow: 'Appointments open',
    headlines: ['Good hair, *quiet hours*.', 'A chair, *a ritual*.', 'Look like *yourself*, only rested.'],
    subs: ['{name} is a small salon with unhurried appointments, honest advice about what your hair will actually do, and no upsell at the basin.'],
    nav: ['Services', 'Team', 'Book'],
    offersKicker: 'Services',
    offersTitle: 'A menu without the mystery.',
    offers: [
      o('Cut and finish', 'A consultation first, then a cut that works with your routine.'),
      o('Colour', 'From a gloss to a full change, priced by time and explained up front.'),
      o('Treatments', 'Scalp and bond treatments for hair that has had enough.'),
      o('Occasion styling', 'Weddings, shoots and the one event a year you dress for.')
    ],
    about: {
      title: 'A salon with a waiting list and no rush.',
      body: '{name} books longer slots than most salons because good hair takes time. We will also tell you when not to colour, which is why people come back.',
      points: ['Consultation with every booking', 'Pricing by hair length', 'Fragrance-free products available']
    },
    stats: [{ v: '4.9', l: 'Client rating' }, { v: '6', l: 'Stylists' }, { v: '11', l: 'Years on the street' }],
    quotes: [
      { q: 'First cut in years where I did not have to fix it at home.', a: 'Leah T.', role: 'Client' },
      { q: 'They talked me out of the bleach. I am grateful.', a: 'Noor S.', role: 'Client' }
    ],
    faq: [
      { q: 'Do I need a consultation first?', a: 'For colour, yes. It is fifteen minutes, free, and we patch test at the same visit.' },
      { q: 'How is pricing set?', a: 'By service and hair length, listed on the menu. Your stylist confirms before starting.' },
      { q: 'Can I book evenings?', a: 'Wednesday and Thursday until eight, and Saturday until six.' }
    ],
    pricing: {
      title: 'The menu.',
      note: 'Final price confirmed at consultation, based on length and time.',
      tiers: [
        { name: 'Cut and finish', price: '₹1,800', note: 'from', items: ['Consultation', 'Wash and cut', 'Finish and advice'], cta: 'Book' },
        { name: 'Colour', price: '₹4,200', note: 'from, includes toner', items: ['Patch test', 'Full colour', 'Bond treatment'], cta: 'Book', highlight: true },
        { name: 'Occasion', price: '₹3,000', note: 'from, per person', items: ['Trial option', 'Styled on the day', 'Travel within 5km'], cta: 'Enquire' }
      ]
    },
    marquee: ['Unhurried', 'Honest advice', 'Consultation first', 'Evening slots', 'Fragrance free'],
    contact: { title: 'Book a chair.', body: 'Tell us the service, your preferred day and whether you are new. We will confirm by message.' },
    contactMeta: ['Tue to Sat', 'Late nights, Wed and Thu', 'Two minutes from the market']
  },

  business: {
    id: 'business', label: 'business', schema: 'Organization', tone: 'confident',
    palettes: ['harbor', 'ink', 'sand', 'grove', 'midnight', 'ember'],
    fonts: ['modern', 'classic', 'grotesk', 'editorial'],
    eyebrow: 'Built on referrals',
    headlines: ['Good work, *plainly done*.', 'A partner, *not a vendor*.', 'Serious about *the details*.'],
    subs: ['{name} helps growing teams with the work that matters, handled by senior people and priced without surprises.'],
    nav: ['Services', 'About', 'Contact'],
    offersKicker: 'Services',
    offersTitle: 'What we do, in plain terms.',
    offers: [
      o('Advice that is specific', 'No decks built to impress. A short diagnosis, then the plan.'),
      o('Senior people only', 'The person who scopes the work is the person who does it.'),
      o('Fixed scope', 'Agreed in writing, reviewed weekly, no quiet additions.'),
      o('Handover included', 'Documentation and training so you are not dependent on us.')
    ],
    about: {
      title: 'Small enough to care, old enough to deliver.',
      body: '{name} has worked with teams from two to two hundred. The approach has not changed: understand the constraint, agree the outcome, then do the work without drama.',
      points: ['Senior team only', 'Weekly written updates', 'Fixed, agreed scope']
    },
    stats: [{ v: '120', l: 'Projects delivered' }, { v: '14', l: 'Years in business' }, { v: '96', l: 'Clients return', suffix: '%' }],
    quotes: [
      { q: 'They found the real problem in the first meeting.', a: 'Sarah L.', role: 'Operations Director' },
      { q: 'On time, on budget, and the handover was actually useful.', a: 'Arun C.', role: 'Founder' }
    ],
    faq: [
      { q: 'How do projects start?', a: 'A short paid diagnostic, then a written proposal with scope, price and dates.' },
      { q: 'What do you charge?', a: 'Fixed price per project, agreed before work begins. Day rates for ongoing support.' },
      { q: 'Who will we work with?', a: 'The senior lead from the first call through delivery, with specialists added only when needed.' }
    ],
    marquee: ['Senior team', 'Fixed scope', 'Weekly updates', 'No surprises', 'Referral built'],
    contact: { title: 'Tell us what is stuck.', body: 'A short note about the problem and the deadline is enough. We will reply with next steps.' },
    contactMeta: ['Mon to Fri, 9am to 6pm', 'Replies within one day', 'Remote and on site']
  },

  blog: {
    id: 'blog', label: 'blog', schema: 'Blog', tone: 'personal',
    palettes: ['sand', 'bloom', 'frost', 'ink'],
    fonts: ['editorial', 'classic', 'warm'],
    eyebrow: 'Weekly essays on craft',
    headlines: ['Words that *stay with you*.', 'Thinking *out loud*, in public.', 'Ideas worth *bookmarking*.'],
    subs: ['{name} is a small blog about design, technology and the quiet work behind making things. New essays every week.'],
    nav: ['Essays', 'Archive', 'About'],
    offersKicker: 'Recent writing',
    offersTitle: 'From the notebook.',
    offers: [
      o('The myth of the blank page', 'Starting is the hardest part — here is how to make it easier.'),
      o('Why good design takes time', 'Fast is easy. Thoughtful takes longer and lasts longer.'),
      o('Building in public', 'What we are learning as we ship, in real time.'),
      o('Tools that disappear', 'The best software is the kind you stop noticing.')],
    about: {
      title: 'A room for longer thoughts.',
      body: '{name} started as a place to write things down so they would stop looping in my head. It turned into something people actually read. No algorithms, no growth hacks, just writing.',
      points: ['New essay every Monday', 'No ads, no tracking', 'Written by one person']},
    stats: [{ v: '52', l: 'Essays this year' }, { v: '3', l: 'Years running' }, { v: '0', l: 'Trackers on this site' }],
    quotes: [
      { q: 'The kind of writing that makes you close the tab and do something.', a: 'Mira K.', role: 'Reader' }, { q: 'Finally, a blog that respects my attention.', a: 'Omar D.', role: 'Reader' }],
    faq: [
      { q: 'Do you accept guest posts?', a: 'Rarely. If you have something that genuinely fits, send a note.' }, { q: 'Can I subscribe?', a: 'Yes, by email. One note per week, no spam.' }, { q: 'Is there an archive?', a: 'Everything since day one is still here.' }],
    gallery: null,
    pricing: null,
    marquee: ['New every Monday', 'No ads', 'Written by hand', 'Archived forever'],
    contact: { title: 'Have a thought?', body: 'Reply to any essay or send a note directly. I read every message.' },
    contactMeta: ['One person behind it', 'Replies within a week', 'No newsletter spam']},
  documentation: {
    id: 'documentation', label: 'docs', schema: 'Documentation', tone: 'calm',
    palettes: ['frost', 'harbor', 'sand', 'ink'],
    fonts: ['modern', 'classic', 'grotesk'],
    eyebrow: 'Docs that answer before you ask',
    headlines: ['Documentation that *actually helps*.', 'Clear answers, *fast*.', 'Spend less time reading, *more time building*.'],
    subs: ['{name} is a documentation site for developers who just want to get to work. Setup guides, API references, and examples you can copy-paste.'],
    nav: ['Getting Started', 'API Reference', 'Examples'],
    offersKicker: 'Inside the docs',
    offersTitle: 'What you will find.',
    offers: [
      o('Setup in five minutes', 'From install to your first working example, step by step.'),
      o('API reference', 'Every endpoint, every parameter, with real request and response examples.'),
      o('Copy-paste examples', 'Working code you can drop into your project and adapt.'),
      o('Troubleshooting', 'Common errors and how to fix them, without the runaround.')],
    about: {
      title: 'Written for the person who is stuck.',
      body: '{name} exists because most documentation assumes you already know the answer. These pages assume you do not — and walk you through it anyway.',
      points: ['Search that works', 'Examples you can run', 'No jargon without an explanation']},
    stats: [{ v: '200+', l: 'Pages of docs' }, { v: '5 min', l: 'Average time to first call' }, { v: '0', l: 'Paywalls' }],
    quotes: [
      { q: 'The first docs I actually finished reading.', a: 'Dev R.', role: 'Engineer' }, { q: 'Copy-paste and it worked. That is rare.', a: 'Lena P.', role: 'Developer' }],
    faq: [
      { q: 'Is this free?', a: 'Yes. All documentation is open and free to read.' }, { q: 'Can I contribute?', a: 'Issues and pull requests are welcome on GitHub.' }, { q: 'How often is it updated?', a: 'With every release, the same day.' }],
    gallery: null,
    pricing: null,
    marquee: ['Free and open', 'Search that works', 'Copy-paste examples', 'No paywalls'],
    contact: { title: 'Found a gap?', body: 'If something is missing or unclear, open an issue or send a note. We will fix it.' },
    contactMeta: ['Open source docs', 'Community maintained', 'Updated with every release']},
  booking: {
    id: 'booking', label: 'booking', schema: 'LocalBusiness', tone: 'energetic',
    palettes: ['citrus', 'noir', 'grove', 'bloom'],
    fonts: ['display', 'modern', 'grotesk'],
    eyebrow: 'Book your spot',
    headlines: ['One click, *confirmed*.', 'No phone tag. *Just book*.', 'Your calendar, *finally sane*.'],
    subs: ['{name} makes appointments simple — for you and your clients. Pick a time, confirm, and show up.'],
    nav: ['Services', 'Book', 'About'],
    offersKicker: 'How it works',
    offersTitle: 'Booking, without the back-and-forth.',
    offers: [
      o('Real-time availability', 'See open slots and book instantly. No waiting for a reply.'),
      o('Automatic reminders', 'Clients get a reminder before their appointment, so no-shows go down.'),
      o('Online payments', 'Take deposits or full payment at booking time, securely.'),
      o('Calendar sync', 'Appointments flow straight into your calendar. No double-booking.')],
    about: {
      title: 'Built so you can focus on the work.',
      body: '{name} started because scheduling ate half the day. Now it takes thirty seconds, and the day goes to what actually matters.',
      points: ['Works on any device', 'No setup fee', 'Cancel or reschedule in two taps']},
    stats: [{ v: '10k+', l: 'Appointments booked' }, { v: '4.9', l: 'Client rating' }, { v: '0', l: 'Phone tag required' }],
    quotes: [
      { q: 'Clients actually book now instead of asking “are you free Tuesday?”', a: 'Samir J.', role: 'Trainer' }, { q: 'The reminders alone saved my calendar.', a: 'Elena M.', role: 'Consultant' }],
    faq: [
      { q: 'Can clients pay online?', a: 'Yes, deposits or full payment at the time of booking.' }, { q: 'Can I block off time?', a: 'Yes, mark yourself unavailable whenever you need.' }, { q: 'Does it sync with my calendar?', a: 'Google Calendar and Outlook sync are included.' }],
    gallery: null,
    pricing: {
      title: 'Simple plans.',
      note: 'Start free, grow as you book more.',
      tiers: [
        { name: 'Starter', price: '₹0', note: 'forever', items: ['Up to 50 bookings/month', 'Email reminders', 'Basic calendar sync'], cta: 'Start free' },
        { name: 'Growth', price: '₹899', note: 'per month', items: ['Unlimited bookings', 'Online payments', 'SMS reminders', 'Custom branding'], cta: 'Choose Growth', highlight: true },
        { name: 'Team', price: '₹2,499', note: 'per month', items: ['Everything in Growth', 'Multiple staff members', 'Group classes', 'Priority support'], cta: 'Talk to us' }]},
    marquee: ['Real-time availability', 'Automatic reminders', 'Online payments', 'Calendar sync'],
    contact: { title: 'Ready to stop the email ping-pong?', body: 'Set up your booking page in minutes. First 50 bookings are free.' },
    contactMeta: ['Setup in under 10 minutes', 'Works on phone and desktop', 'Support by email']},
  community: {
    id: 'community', label: 'community', schema: 'SocialGroup', tone: 'warm',
    palettes: ['bloom', 'harbor', 'sand', 'grove'],
    fonts: ['warm', 'display', 'classic'],
    eyebrow: 'Come as you are',
    headlines: ['A place that *feels like home*.', 'People who *actually show up*.', 'Belonging, *not just networking*.'],
    subs: ['{name} is a neighborhood community space — events, shared resources, and people looking out for each other.'],
    nav: ['Events', 'Resources', 'Join'],
    offersKicker: 'What happens here',
    offersTitle: 'More than a meeting place.',
    offers: [
      o('Weekly gatherings', 'Open to everyone. Coffee, conversation, and the occasional shared meal.'),
      o('Skill swaps', 'Teach what you know, learn what you need — no money changes hands.'),
      o('Shared resources', 'Tools, books, and space available to members at no cost.'),
      o('Mutual aid', 'When someone needs help, the community answers.')],
    about: {
      title: 'Started on a porch, still small.',
      body: '{name} began with a few neighbors who wanted to know each other by name. It is still small by design — big enough to matter, small enough to care.',
      points: ['Everyone is welcome', 'No membership fee', 'Decisions made together']},
    stats: [{ v: '200', l: 'Members' }, { v: '12', l: 'Events per month' }, { v: '0', l: 'Entry fee' }],
    quotes: [
      { q: 'The first place I felt like I belonged after moving here.', a: 'Amina R.', role: 'Member' }, { q: 'I learned to fix my bike here. Then I taught someone else.', a: 'Dev P.', role: 'Member' }],
    faq: [
      { q: 'Do I have to live nearby?', a: 'Most members do, but anyone is welcome to join online events.' }, { q: 'Is there a cost?', a: 'No. Events and resources are free, and we share costs when something is needed.' }, { q: 'Can I host an event?', a: 'Yes. If it fits the spirit of the space, we will help you spread the word.' }],
    gallery: null,
    pricing: null,
    marquee: ['Everyone welcome', 'Free to join', 'Skill swaps weekly', 'Mutual aid'],
    contact: { title: 'Want to join?', body: 'Come to the next open event, or send a note. No application, no interview — just show up.' },
    contactMeta: ['Open events, every Thursday', 'No membership fee', 'All ages welcome']}
};

const KEYWORD_MAP = [
  ['restaurant', ['restaurant', 'cafe', 'coffee', 'bakery', 'bistro', 'pizza', 'sushi', 'food truck', 'diner', 'bar and grill', 'menu', 'chef', 'kitchen', 'catering']],
  ['saas', ['saas', 'app', 'platform', 'software', 'dashboard', 'crm', 'analytics', 'tool', 'workspace', 'startup product', 'api', 'automation']],
  ['business', ['consultancy', 'consulting', 'operations', 'strategy', 'advisory', 'professional services', 'b2b services']],
  ['agency', ['agency', 'studio', 'branding', 'design studio', 'creative', 'marketing agency', 'advertising', 'web design']],
  ['portfolio', ['portfolio', 'freelancer', 'personal site', 'photographer', 'illustrator', 'designer', 'developer portfolio', 'resume', 'cv']],
  ['shop', ['shop', 'store', 'ecommerce', 'e-commerce', 'products', 'brand store', 'boutique', 'furniture', 'clothing', 'jewellery', 'jewelry']],
  ['education', ['school', 'college', 'university', 'academy', 'course', 'learning', 'education', 'tuition', 'institute', 'coaching']],
  ['health', ['clinic', 'doctor', 'dental', 'dentist', 'hospital', 'therapy', 'medical', 'health', 'physio', 'psychologist']],
  ['fitness', ['gym', 'fitness', 'yoga', 'pilates', 'training', 'crossfit', 'personal trainer', 'studio classes', 'workout']],
  ['realestate', ['real estate', 'property', 'realtor', 'estate agent', 'homes', 'apartments', 'rentals', 'architecture firm', 'interior design']],
  ['travel', ['travel', 'tour', 'hotel', 'resort', 'trip', 'holiday', 'journey', 'itinerary', 'homestay', 'adventure', 'trek', 'safari']],
  ['finance', ['finance', 'financial', 'accounting', 'investment', 'wealth', 'insurance', 'advisor', 'tax', 'fintech', 'bank']],
  ['event', ['event', 'conference', 'summit', 'festival', 'meetup', 'wedding planner', 'expo', 'workshop series']],
  ['nonprofit', ['charity', 'nonprofit', 'non-profit', 'ngo', 'foundation', 'community', 'volunteer', 'donate', 'social impact']],
  ['beauty', ['salon', 'spa', 'beauty', 'hair', 'barber', 'nails', 'makeup', 'skincare', 'wellness studio']],
  ['blog', ['blog', 'writing', 'essay', 'personal site', 'journal', 'column', 'opinion', 'articles', 'thoughts']],
  ['documentation', ['documentation', 'docs', 'api', 'developer', 'guide', 'tutorial', 'reference', 'knowledge base']],
  ['booking', ['booking', 'appointment', 'schedule', 'reserve', 'calendar', 'slot', 'availability', 'book a']],
  ['community', ['community', 'neighborhood', 'collective', 'group', 'members', 'mutual aid', 'skill share', 'gathering']]
];

const TYPE_DEFAULTS = { portfolio: 'portfolio', business: 'business', showcase: 'agency', interactive: 'saas', landing: 'business' };

export function detectIndustry(prompt, type) {
  const p = ` ${(prompt || '').toLowerCase()} `;
  let best = null;
  let bestScore = 0;
  for (const [id, words] of KEYWORD_MAP) {
    let score = 0;
    for (const w of words) if (p.includes(w)) score += w.includes(' ') ? 3 : 2;
    if (score > bestScore) { bestScore = score; best = id; }
  }
  if (best && bestScore >= 2) return INDUSTRIES[best];
  const fallback = TYPE_DEFAULTS[type] || 'business';
  return INDUSTRIES[fallback] || INDUSTRIES.business;
}

export function buildContent({ industry, prompt, name, rng }) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  const raw = (prompt || '').trim();
  const topic = raw.length > 8 ? raw.replace(/\s+/g, ' ').replace(/[<>]/g, '') : '';

  const headline = fill(pick(industry.headlines), { name });
  const sub = fill(pick(industry.subs), { name }) + (topic && topic.length < 160 ? ` Built around: ${topic.replace(/[.]$/, '')}.` : '');

  return {
    eyebrow: pick([industry.eyebrow, industry.eyebrow, topic ? topic.slice(0, 44).replace(/^\w/, c => c.toUpperCase()) : industry.eyebrow]),
    headline,
    sub,
    cta: industry.id === 'shop' ? 'Browse the shop'
      : industry.id === 'restaurant' ? 'Book a table'
      : industry.id === 'saas' ? 'Start free'
      : industry.id === 'event' ? 'Get a ticket'
      : industry.id === 'nonprofit' ? 'Support the work'
      : industry.id === 'portfolio' ? 'See the work'
      : 'Start a conversation',
    cta2: industry.nav[0] === 'Menu' ? 'See the menu' : 'Explore ' + industry.nav[0].toLowerCase(),
    nav: industry.nav,
    offersKicker: industry.offersKicker,
    offersTitle: industry.offersTitle,
    offers: industry.offers,
    about: { ...industry.about, body: fill(industry.about.body, { name }) },
    stats: industry.stats,
    quotes: industry.quotes,
    faq: industry.faq,
    gallery: industry.gallery || null,
    pricing: industry.pricing || null,
    marquee: industry.marquee,
    contact: { ...industry.contact, body: fill(industry.contact.body, { name }) },
    contactMeta: industry.contactMeta,
    schema: industry.schema,
    industry: industry.id
  };
}

export function fill(text, vars) {
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
}
