import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { asset, clock, rupees } from '../lib.js'
import { useSite } from '../site.jsx'
import { waLink } from './Layout.jsx'

function getSessionId() {
  try {
    let id = sessionStorage.getItem('pz_chat_sid')
    if (!id) {
      id = `pz-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      sessionStorage.setItem('pz_chat_sid', id)
    }
    return id
  } catch { return `pz-${Date.now().toString(36)}` }
}

const QUICK = [
  'Membership prices',
  'Full address & landmark',
  'HYROX',
  'Timings & 24/7',
  'Personal Training',
  'Women’s trainer',
  'Weight loss',
  'Discounts & offers',
  'Supplements',
  'Book a trial',
]

function buildIntents(site) {
  const s = site.settings
  const gymPlans = site.plans.filter((p) => p.kind === 'gym')
  const ptPlans = site.plans.filter((p) => p.kind === 'pt')
  const tiers = [...new Set(gymPlans.map((p) => p.tier))]
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Power Zone Gym, ${s.address}`)}`
  const priceSummary = tiers.map((tier) => {
    const list = gymPlans.filter((p) => p.tier === tier).sort((a, b) => a.months - b.months)
    return `• ${tier}: ${list.map((p) => `${p.months}m ${rupees(p.price)}`).join(' · ')}`
  }).join('\n')
  const ptSummary = ptPlans.map((p) => `• ${p.tier}: ${rupees(p.price)} (${p.sessions} sessions/mo, ${rupees(Math.round(p.price / p.sessions))}/session)`).join('\n')
  const trainerSummary = site.trainers.map((t) => `• ${t.name} — ${t.role}`).join('\n')
  const cats = [...new Set(site.products.map((p) => p.category).filter(Boolean))].join(', ')

  return [
    {
      id: 'ask-prompt',
      keys: [
        'ask something', 'want to ask', 'can i ask', 'may i ask', 'have a question', 'a question', 'one question',
        'ek sawal', 'ek question', 'sawal hai', 'puchna hai', 'puchna tha', 'poochhna', 'pochhna',
        'need help', 'can you help', 'help me', 'tell me', 'batao', 'bata do', 'batana', 'suno',
        'excuse me', 'are you there', 'anyone there', 'koi hai', 'info', 'information', 'details', 'detail',
        'know more', 'more info', 'what can you do', 'what do you know',
      ],
      reply: {
        text: 'Sure, go ahead! What would you like to ask? 😊\n\nI can help with membership prices, exact address & landmarks, HYROX, 24/7 timings, trainers, diet plans, parking, discounts, or supplements.',
        links: [{ label: 'Book a free trial', to: '/contact#enquiry' }],
      },
    },
    {
      id: 'identity',
      keys: ['who are you', 'what are you', 'your name', 'are you human', 'real person', 'are you a bot', 'chatbot', 'virtual assistant'],
      reply: {
        text: 'I’m the Power Zone Gym Assistant! I can give you instant info on prices, address, HYROX, trainers, timings, diet, and more. For anything specific, I’ll connect you straight to our team on WhatsApp.',
      },
    },
    {
      id: 'howru',
      keys: ['how are you', 'kaise ho', 'kaisa hai', 'kya haal', 'whats up', 'what is up', 'all good', 'how r u'],
      reply: {
        text: 'Doing great and ready to help you get stronger! What can I help you with today?',
      },
    },
    {
      id: 'affirm',
      keys: ['yes', 'yeah', 'yep', 'haan', 'ha', 'ok', 'okay', 'sure', 'alright', 'theek hai', 'thik hai', 'accha', 'achha'],
      exactOnly: true,
      reply: {
        text: 'Awesome! Go ahead and type your question, or tap any quick topic button below.',
      },
    },
    {
      id: 'deny',
      keys: ['no', 'nope', 'nahi', 'nothing', 'kuch nahi', 'never mind', 'no thanks', 'thats all', 'that is all'],
      exactOnly: true,
      reply: {
        text: 'No problem at all! I’m right here whenever you have a question. Have an awesome day!',
      },
    },
    {
      id: 'greet',
      keys: ['hi', 'hii', 'hello', 'hey', 'namaste', 'hlo', 'yo', 'good morning', 'good evening', 'good afternoon', 'salaam', 'helo'],
      exactOnly: true,
      reply: {
        text: 'Hey! Welcome to Power Zone Gym — Orlem’s newly renovated 3,000 sq. ft. fitness center, open 24/7. Ask me anything about prices, exact address, HYROX, trainers, timings, diet, or trials!',
        links: [{ label: 'Book a free trial', to: '/contact#enquiry' }],
      },
    },
    {
      id: 'thanks',
      keys: ['thanks', 'thank you', 'thx', 'ty', 'shukriya', 'dhanyawad', 'ok thanks', 'bye', 'see you', 'cool', 'great', 'nice', 'awesome'],
      reply: {
        text: `You’re welcome! Looking forward to seeing you at Power Zone Gym in Orlem. Need anything else? Call ${s.phone} anytime.`,
        links: [{ label: 'Book a free trial', to: '/contact#enquiry' }],
      },
    },
    {
      id: 'address',
      keys: [
        'address', 'location', 'where', 'kaha', 'kahan', 'kidhar', 'direction', 'directions', 'map', 'maps',
        'landmark', 'near', 'nearby', 'opposite', 'road', 'marve', 'dominic', 'sumati', 'sadan', 'orchid', 'hdfc',
        'orlem', 'malad', 'pincode', 'pin code', '400064', 'reach', 'route', 'station', 'distance', 'locate', 'pata',
      ],
      reply: {
        text: `Exact address:\n${s.address}\n\nNearby landmarks:\n• Sumati Sadan, Dominic Colony\n• Near Orchid International School\n• Opposite HDFC Bank Road, Marve Road, Orlem\n• Easy access from Malad West Station\n\nFree two- & four-wheeler parking is right outside.`,
        links: [
          { label: 'Open Google Maps', href: mapsUrl },
          { label: 'Contact page', to: '/contact' },
        ],
      },
    },
    {
      id: 'contact',
      keys: ['phone', 'number', 'call', 'mobile', 'contact', 'whatsapp', 'email', 'mail', 'instagram', 'insta', 'facebook', 'fb', 'social', 'reach out', 'talk', 'speak'],
      reply: {
        text: `Reach Power Zone Gym directly:\n• Phone / WhatsApp: ${s.phone}\n• Email: ${s.email}\n• Instagram & Facebook links are below!`,
        links: [
          { label: `Call ${s.phone}`, href: `tel:+${s.whatsapp}` },
          { label: 'WhatsApp chat', href: waLink(s, 'Hi, I have a question about Power Zone Gym.') },
          ...(s.instagram ? [{ label: 'Instagram', href: s.instagram }] : []),
        ],
      },
    },
    {
      id: 'hyrox',
      keys: ['hyrox', 'high rock', 'high rocks', 'highrocks', 'functional race', 'sled', 'skierg', 'wall ball', 'endurance', 'race training', 'rowing'],
      reply: {
        text: 'Yes! Our newly added HYROX zone combines SkiErg, sled push/pull, wall balls, rowing, and functional endurance intervals — great for race-ready stamina, core power, and burning 550–800 kcal/hr with safe trainer-guided progressions.',
        links: [
          { label: 'Explore HYROX', to: '/training' },
          { label: 'Try HYROX', to: '/contact#enquiry', state: { interest: 'HYROX training' } },
        ],
      },
    },
    {
      id: 'pt',
      keys: ['personal training', 'personal trainer', 'pt', '1 on 1', '1-on-1', 'one to one', 'one-to-one', 'private trainer', 'private coach', 'dedicated coach', 'platinum', 'sessions', 'pt price', 'pt fees', 'pt charge'],
      reply: {
        text: `Our 1-to-1 Personal Training packages include a dedicated coach, functional training, and a custom Indian diet plan:\n${ptSummary}`,
        links: [
          { label: 'See PT packages', to: '/personal-training' },
          { label: 'Enquire about PT', to: '/contact#enquiry', state: { interest: 'Personal training' } },
        ],
      },
    },
    {
      id: 'pricing',
      keys: [
        'price', 'prices', 'pricing', 'cost', 'fee', 'fees', 'charge', 'charges', 'kitna', 'kitne', 'paisa',
        'membership', 'gold', 'silver', 'plan', 'plans', 'monthly', 'quarterly', 'half yearly', 'yearly', 'annual',
        '1 month', '3 month', '6 month', '12 month', 'rate', 'rates', 'budget', 'affordable', 'cheap', 'expensive', 'difference',
        'day pass', '1 day', 'one day', 'single day', 'daily', 'drop in', 'drop-in', 'opt',
      ],
      reply: {
        text: `Here are our current membership rates (3,000 sq. ft. newly renovated floor, open 24/7):\n${priceSummary}\n\n• OPT: ₹3,000\n• 1 Day Pass: ₹500\n\n• Gold includes full floor, HYROX, CrossFit, Zumba, yoga, steam & lockers.\n• Silver covers full strength/cardio floor, trainers, lockers & parking.\nLonger plans unlock huge savings vs monthly!`,
        links: [
          { label: 'Compare Gold vs Silver', to: '/membership' },
          { label: 'Book a free trial', to: '/contact#enquiry', state: { interest: 'Gym membership' } },
        ],
      },
    },
    {
      id: 'discount',
      keys: ['discount', 'offer', 'offers', 'promo', 'coupon', 'deal', 'deals', 'buddy', 'friend', 'couple', 'group', 'student', 'referral', 'refer', 'sasta', 'kam', 'negotiate'],
      reply: {
        text: 'Yes! Longer plans (6 & 12 months) give you massive savings vs monthly rates. Bring a friend, spouse, or buddy — ask at the front desk about special joining/buddy discounts!',
        links: [
          { label: 'Ask about offers on WhatsApp', href: waLink(s, 'Hi, are there any current joining or buddy discounts at Power Zone Gym?') },
          { label: 'See all prices', to: '/membership' },
        ],
      },
    },
    {
      id: 'timings',
      keys: ['time', 'timing', 'timings', 'open', 'close', 'closing', 'opening', 'hours', 'hour', '24', '24/7', '24x7', 'night', 'midnight', 'late', 'morning', 'early', 'sunday', 'holiday', 'weekend', 'kab', 'khulta', 'band', 'schedule'],
      reply: {
        text: `Power Zone Gym is newly renovated (3,000 sq. ft.) and Open 24/7 — come train anytime, day or night!\n\nFront desk & support hours:\n• Monday – Saturday: ${clock(s.weekdayOpen)} – ${clock(s.weekdayClose)}\n• Sunday: ${clock(s.sundayOpen)} – ${clock(s.sundayClose)}`,
        links: [{ label: 'Book a visit', to: '/contact#enquiry' }],
      },
    },
    {
      id: 'crowd',
      keys: ['crowd', 'crowded', 'rush', 'peak', 'busy', 'empty', 'best time', 'quiet', 'bheed'],
      reply: {
        text: 'Because we are newly renovated (3,000 sq. ft.) and Open 24/7, you can beat peak rush easily! Peak hours are typically 6–9 AM and 6:30–9:30 PM; late mornings, afternoons, and late nights are super spacious and quiet.',
        links: [{ label: 'Visit the gym', to: '/contact' }],
      },
    },
    {
      id: 'women',
      keys: ['women', 'woman', 'female', 'lady', 'ladies', 'girl', 'girls', 'mahila', 'safrine', 'safe', 'safety', 'comfortable', 'women trainer', 'female trainer', 'lady trainer'],
      reply: {
        text: 'Yes! Power Zone Gym is super welcoming and safe for women:\n• Safrine is our dedicated women’s trainer (strength, toning, fat loss & form help).\n• CCTV-monitored floor, clean changing/shower areas & supportive vibe.\n• Members personally recommend Power Zone for girls!',
        links: [
          { label: 'Meet Safrine & team', to: '/trainers' },
          { label: 'Book trial with Safrine', to: '/contact#enquiry', state: { interest: 'Training with Safrine' } },
        ],
      },
    },
    {
      id: 'trainers',
      keys: ['trainer', 'trainers', 'coach', 'coaches', 'staff', 'anthony', 'moses', 'emmanue', 'certified', 'guide', 'help', 'form', 'spot', 'spotter'],
      reply: {
        text: `Meet our floor coaching team (available on shift for form checks & guidance):\n${trainerSummary}`,
        links: [
          { label: 'Meet all trainers', to: '/trainers' },
          { label: 'Book a trial', to: '/contact#enquiry' },
        ],
      },
    },
    {
      id: 'owner',
      keys: ['owner', 'founder', 'raj', 'who owns', 'who runs', 'malik', 'about', 'history', 'years', 'old', 'renovated', 'size', 'sqft', 'sq ft', 'area', 'floor', 'big'],
      reply: {
        text: 'Power Zone Gym is owned by Raj and has been serving Orlem, Malad West for 5+ years. We recently renovated into a spacious 3,000 sq. ft. fitness center — open 24/7 with modern equipment, HYROX, trainers, and honest neighbourhood pricing.',
        links: [{ label: 'Read our story', to: '/about' }],
      },
    },
    {
      id: 'facilities',
      keys: ['facility', 'facilities', 'amenity', 'amenities', 'parking', 'park', 'bike', 'car', 'scooter', 'locker', 'lockers', 'steam', 'sauna', 'shower', 'bath', 'washroom', 'toilet', 'changing', 'cctv', 'ac', 'air condition', 'music', 'ventilation', 'water', 'drinking', 'machine', 'equipment', 'dumbbell', 'treadmill'],
      reply: {
        text: 'Included in our newly renovated 3,000 sq. ft. gym:\n• Modern strength machines, squat racks, cables, dumbbells & cardio\n• HYROX & functional CrossFit rig\n• Steam & shower room\n• Secure lockers & changing area\n• Free two- & four-wheeler parking\n• CCTV security & well-ventilated floor',
        links: [{ label: 'See all training & facilities', to: '/training' }],
      },
    },
    {
      id: 'classes',
      keys: ['zumba', 'yoga', 'bollywood', 'arabic', 'crossfit', 'kickboxing', 'kick boxing', 'boxing', 'cardio', 'strength', 'class', 'classes', 'batch', 'group', 'dance', 'mobility', 'stretch', 'stretching', 'flexibility', 'functional', 'hiit', 'program', 'programs'],
      reply: {
        text: 'We offer 10+ programs plus dedicated Group Fitness Classes:\n• Yoga — ₹2,999 (12 sessions · 1 month)\n• Zumba (+ Bollywood + Arabic) — ₹2,999 (12 sessions · 1 month)\n\nAlso available: HYROX, Strength & Weight Training, Cardio & HIIT, CrossFit, Kick Boxing, Personal Training & Nutrition Consulting.',
        links: [
          { label: 'Explore all programs', to: '/training' },
          { label: 'Ask class timings', href: waLink(s, 'Hi, please share Zumba, Yoga and Kick Boxing batch timings.') },
        ],
      },
    },
    {
      id: 'goals',
      keys: ['fat loss', 'weight loss', 'lose weight', 'belly', 'slim', 'lean', 'cut', 'vajan kam', 'patla', 'weight gain', 'gain weight', 'bulk', 'muscle', 'build muscle', 'bodybuilding', 'transformation', 'six pack', 'abs', 'tone', 'toning', 'stamina', 'fitness'],
      reply: {
        text: 'Yes! Whether your goal is fat loss, muscle gain, toning, or stamina, we combine structured strength workouts, HYROX/cardio conditioning, and practical Indian nutrition guidance.\n\nTry our interactive BMI, Calorie, Water & Weekly Routine Planner right on the home page!',
        links: [
          { label: 'Book a goal assessment', to: '/contact#enquiry', state: { interest: 'Fat loss / Muscle building' } },
          { label: 'View PT packages', to: '/personal-training' },
        ],
      },
    },
    {
      id: 'diet',
      keys: ['diet', 'nutrition', 'meal', 'food', 'veg', 'vegetarian', 'non veg', 'vegan', 'keto', 'calorie', 'calories', 'macro', 'protein intake', 'chart', 'khana'],
      reply: {
        text: 'Yes! Our trainers offer practical Indian nutrition consulting (veg & non-veg friendly — dal, paneer, eggs, chicken, etc.). Custom diet plans are included with all Personal Training packages!',
        links: [
          { label: 'See PT with diet plan', to: '/personal-training' },
          { label: 'Use Calorie Calculator', to: '/' },
        ],
      },
    },
    {
      id: 'supplements',
      keys: ['supplement', 'supplements', 'whey', 'protein', 'isolate', 'creatine', 'gainer', 'mass gainer', 'bcaa', 'glutamine', 'amino', 'pre workout', 'shop', 'store', 'buy', 'sell', 'authentic', 'original', 'fake', 'nitro', 'optimum', 'dymatize', 'isopure', 'wellcore', 'gnc', 'labrada'],
      reply: {
        text: `Yes, we stock ${site.products.length} authentic supplements right at the front desk (${cats}) from brands like Optimum Nutrition, MuscleTech, Dymatize, Isopure, Ultimate Nutrition, Wellcore, GNC, Labrada & Xtend.\n\nMessage us on WhatsApp for today’s price & flavour availability!`,
        links: [
          { label: 'Browse supplements', to: '/supplements' },
          { label: 'Check stock on WhatsApp', href: waLink(s, 'Hi, please share supplement prices and flavours in stock.') },
        ],
      },
    },
    {
      id: 'beginner',
      keys: ['beginner', 'new', 'first time', 'never', 'no experience', 'start', 'starting', 'shy', 'nervous', 'scared', 'shuru', 'pehle baar', 'help me'],
      reply: {
        text: '100% beginner friendly! Most members start with zero gym experience. On Day 1 our trainers walk you through every machine, safe posture, and a simple starter split so you feel confident from your very first workout.',
        links: [{ label: 'Book a beginner trial', to: '/contact#enquiry', state: { interest: 'Beginner gym trial' } }],
      },
    },
    {
      id: 'age',
      keys: ['age', 'minimum age', 'old', 'teen', 'teenager', 'kid', 'school', 'college', 'senior', '50', '60', '16', '15', '18', 'umar'],
      reply: {
        text: 'We welcome adults, college students, and active seniors! Teens (under 18) can train safely with trainer-supervised light/form-focused workouts and parental permission. Seniors benefit from mobility, strength & low-impact cardio.',
        links: [{ label: 'Ask about your age group', href: waLink(s, 'Hi, I wanted to check age eligibility and beginner training at Power Zone Gym.') }],
      },
    },
    {
      id: 'injury',
      keys: ['injury', 'injured', 'pain', 'back pain', 'knee', 'shoulder', 'slip disc', 'hernia', 'doctor', 'medical', 'pregnant', 'pregnancy', 'thyroid', 'pcos', 'diabetes', 'bp', 'heart', 'surgery', 'health'],
      reply: {
        text: 'Please check with your doctor first if you have an injury, surgery, pregnancy, or medical condition. Once cleared, let our trainers know — we customize safe, low-impact exercises and form cues around your body.',
        links: [{ label: 'Discuss with a trainer', to: '/contact#enquiry', state: { interest: 'Injury-safe guided training' } }],
      },
    },
    {
      id: 'bring',
      keys: ['bring', 'carry', 'shoes', 'towel', 'bottle', 'clothes', 'wear', 'dress', 'outfit', 'gear', 'gloves', 'belt', 'bag', 'kya lana', 'what to wear'],
      reply: {
        text: 'For your workout just bring:\n• Clean indoor sports shoes\n• Comfortable gym clothes\n• A small sweat towel\n• A water bottle\n• Optional: padlock for lockers, lifting gloves/wraps',
      },
    },
    {
      id: 'trial',
      keys: ['trial', 'free trial', 'demo', 'try', 'test', 'visit', 'tour', 'walk in', 'walkin', 'join', 'joining', 'admission', 'register', 'registration', 'sign up', 'signup', 'book', 'appointment'],
      reply: {
        text: `Booking a trial is super easy! Submit the short trial form online (takes 30 seconds) or walk into our Orlem gym during open hours. We’ll give you a full tour of the 3,000 sq. ft. floor and help pick the right plan.`,
        links: [
          { label: 'Book free trial →', to: '/contact#enquiry' },
          { label: 'WhatsApp to schedule', href: waLink(s, 'Hi, I want to book a free trial at Power Zone Gym.') },
        ],
      },
    },
    {
      id: 'payment',
      keys: ['upi', 'cash', 'card', 'credit', 'debit', 'bank', 'transfer', 'pay', 'payment', 'gpay', 'google pay', 'phonepe', 'paytm', 'emi', 'installment', 'part payment', 'split', 'online'],
      reply: {
        text: 'We accept UPI (GPay / PhonePe / Paytm), Cash, Card, and Bank transfer at the front desk. Ask the desk team if you need flexible payment options for longer packages.',
        links: [
          { label: 'Ask payment options', href: waLink(s, 'Hi, I wanted to ask about payment / installment options for membership.') },
          { label: 'See membership rates', to: '/membership' },
        ],
      },
    },
    {
      id: 'policy',
      keys: ['freeze', 'pause', 'hold', 'stop', 'travel', 'refund', 'cancel', 'transfer', 'shift', 'extend', 'extension', 'renew', 'renewal', 'policy', 'rules', 'rule', 'etiquette', 'deodorant', 'jeans', 'slippers', 'flip flops', 'instalment', 'installment policy'],
      reply: {
        text: 'Key Gym Rules:\n• Return weights after use & do not drop weights on the floor\n• Use a towel, wipe equipment & use deodorant\n• Wear workout gear (no jeans, dresses, shirts or flip-flops)\n• Give advice only when asked & let others work in between sets\n\nInstalment Policy: If an instalment remains unpaid for 1 month, the gym deducts 1 month from your membership and closes the plan (e.g., pay ₹2,000 on a ₹5,000 plan and miss the next ₹2,000 for a month → plan closes after 1 month).',
        links: [
          { label: 'View rules & plans', to: '/membership' },
          { label: 'WhatsApp front desk', href: waLink(s, 'Hi, I have a question about membership / instalment policy.') },
        ],
      },
    },
    {
      id: 'reviews',
      keys: ['review', 'reviews', 'rating', 'ratings', 'stars', 'feedback', 'good', 'best', 'worth', 'recommended', 'kaisa hai', 'experience'],
      reply: {
        text: 'Power Zone Gym is rated 4.8★ on Google by Orlem members! People love our friendly trainers (especially Safrine for women’s coaching), clean renovated 3,000 sq. ft. floor, 24/7 convenience, and honest pricing.',
        links: [
          { label: 'Read member reviews', to: '/' },
          { label: 'Book a free trial', to: '/contact#enquiry' },
        ],
      },
    },
    {
      id: 'jobs',
      keys: ['job', 'hiring', 'vacancy', 'career', 'work here', 'apply', 'salary', 'trainer job', 'internship'],
      reply: {
        text: `Interested in joining the Power Zone Gym team? Email your resume to ${s.email} or drop by the front desk in Orlem.`,
        links: [{ label: 'Email resume', href: `mailto:${s.email}` }],
      },
    },
  ]
}

function scoreIntent(query, intent) {
  const tokens = query.split(/\s+/).filter(Boolean)
  let score = 0
  for (const key of intent.keys) {
    if (key.includes(' ')) {
      if (query.includes(key)) score += 4
    } else if (intent.exactOnly) {
      if (tokens.includes(key)) score += 3
    } else {
      const re = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i')
      if (re.test(query)) score += 2
      else if (key.length >= 4 && query.includes(key)) score += 1
    }
  }
  return score
}

function replyFor(raw, site) {
  const q = raw.toLowerCase().replace(/[^\w\s/-]/g, ' ').replace(/\s+/g, ' ').trim()
  const s = site.settings
  const intents = buildIntents(site)

  const scored = intents
    .map((intent) => ({ intent, score: scoreIntent(q, intent) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)

  if (!scored.length) {
    return {
      topic: 'general',
      text: 'Could you share a bit more detail? You can ask me about membership prices, exact address & landmarks, HYROX, 24/7 timings, trainers, diet, parking, discounts, or supplements — or reach our front desk directly below.',
      links: [
        { label: 'Ask on WhatsApp', href: waLink(s, `Hi Power Zone Gym, ${raw}`) },
        { label: `Call ${s.phone}`, href: `tel:+${s.whatsapp}` },
      ],
    }
  }

  // If the user asked two distinct things in one message (e.g. "address and fees"), combine top 2 answers!
  const top = scored[0]
  const second = scored[1]
  const conversational = new Set(['greet', 'thanks', 'ask-prompt', 'identity', 'howru', 'affirm', 'deny'])
  if (second && second.score >= 2 && !conversational.has(top.intent.id) && !conversational.has(second.intent.id)) {
    const mergedLinks = [...(top.intent.reply.links || [])]
    for (const l of (second.intent.reply.links || [])) {
      if (!mergedLinks.some((x) => x.label === l.label) && mergedLinks.length < 3) mergedLinks.push(l)
    }
    return {
      topic: `${top.intent.id}+${second.intent.id}`,
      text: `${top.intent.reply.text}\n\n${second.intent.reply.text}`,
      links: mergedLinks,
    }
  }

  return { topic: top.intent.id, ...top.intent.reply }
}

const VISITOR_KEY = 'pz_chat_visitor'
function loadVisitor() {
  try {
    const raw = JSON.parse(localStorage.getItem(VISITOR_KEY) || 'null')
    if (raw && raw.name && raw.mobile) return raw
  } catch {}
  return null
}

export default function ChatBot() {
  const site = useSite()
  const { pathname } = useLocation()
  const titleId = useId()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [visitor, setVisitor] = useState(() => loadVisitor())
  const [showContactForm, setShowContactForm] = useState(() => !loadVisitor())
  const [contactName, setContactName] = useState('')
  const [contactMobile, setContactMobile] = useState('')
  const [contactError, setContactError] = useState('')
  const [savingContact, setSavingContact] = useState(false)
  const [messages, setMessages] = useState(() => {
    const saved = loadVisitor()
    return [
      {
        id: 1,
        from: 'bot',
        text: `${saved ? `Hi ${saved.name}!` : 'Hi!'} I’m the Power Zone Gym assistant. Ask me anything — membership fees, exact address & landmarks, HYROX, 24/7 timings, trainers, diet, parking, discounts, or supplements!`,
        links: [{ label: 'Book a free trial', to: '/contact#enquiry' }],
      },
    ]
  })
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => {
    if (open && !showContactForm) {
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }))
      inputRef.current?.focus()
    }
  }, [open, messages, typing, showContactForm])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => () => clearTimeout(timerRef.current), [])

  async function saveVisitor(e) {
    e.preventDefault()
    const name = contactName.trim()
    const mobile = contactMobile.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '')
    if (!name) { setContactError('Please enter your name'); return }
    if (!/^[6-9]\d{9}$/.test(mobile)) { setContactError('Enter a valid 10-digit mobile number'); return }
    setSavingContact(true)
    setContactError('')
    try {
      const res = await fetch('/api/chat-logs/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: getSessionId(),
          name,
          mobile,
          page: pathname,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Could not save details')
      const saved = { name, mobile }
      setVisitor(saved)
      try { localStorage.setItem(VISITOR_KEY, JSON.stringify(saved)) } catch {}
      setShowContactForm(false)
      setMessages((prev) => {
        if (prev.length === 1 && prev[0].id === 1) {
          return [{
            ...prev[0],
            text: `Hi ${name}! I’m the Power Zone Gym assistant. Ask me anything — membership fees, exact address & landmarks, HYROX, 24/7 timings, trainers, diet, parking, discounts, or supplements!`,
          }]
        }
        return [...prev, {
          id: Date.now(),
          from: 'bot',
          text: `Thanks ${name}! We’ve noted your number (${mobile}) so our team can help you anytime. What would you like to know?`,
        }]
      })
    } catch (err) {
      setContactError(err.message)
    } finally {
      setSavingContact(false)
    }
  }

  function send(text) {
    const clean = text.trim()
    if (!clean) return
    setMessages((prev) => [...prev, { id: Date.now(), from: 'user', text: clean }])
    setInput('')
    setTyping(true)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      const reply = replyFor(clean, site)
      setMessages((prev) => [...prev, { id: Date.now() + 1, from: 'bot', ...reply }])
      setTyping(false)
      // Automatically logs to MySQL AND silently pushes to owner alerts (if configured in server/.env).
      fetch('/api/chat-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: getSessionId(),
          visitorName: visitor?.name || '',
          visitorMobile: visitor?.mobile || '',
          message: clean.slice(0, 500),
          reply: (reply.text || '').slice(0, 1500),
          topic: reply.topic || 'general',
          page: pathname,
        }),
      }).catch(() => {})
    }, 380)
  }

  function resetChat() {
    clearTimeout(timerRef.current)
    setTyping(false)
    setMessages([
      {
        id: Date.now(),
        from: 'bot',
        text: `Chat cleared!${visitor ? ` Hi ${visitor.name}, ask` : ' Ask'} me anything about Power Zone Gym.`,
        links: [{ label: 'Book a free trial', to: '/contact#enquiry' }],
      },
    ])
  }

  return (
    <div className="pz-chat-wrap">
      {open && (
        <section className="pz-chat-win" role="dialog" aria-labelledby={titleId} aria-modal="false">
          <header className="pz-chat-head">
            <div className="pz-chat-brand">
              <img src={asset('/img/mark.png')} alt="" width="34" height="34" />
              <div>
                <h2 id={titleId}>Power Zone Assistant</h2>
                <span><i className="pz-online-dot" aria-hidden="true" />Online · 25+ topics covered</span>
              </div>
            </div>
            <div className="pz-chat-hacts">
              <button type="button" onClick={resetChat} title="Restart chat" aria-label="Restart chat">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
              </button>
              <button type="button" onClick={() => setOpen(false)} title="Close chat" aria-label="Close chat">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
          </header>

          {showContactForm ? (
            <form className="pz-chat-lead" onSubmit={saveVisitor}>
              <h3>Before we start 👋</h3>
              <p>Share your name and WhatsApp number so our trainer can follow up with fees, offers, or a free trial slot.</p>
              <label>
                Your name
                <input
                  type="text"
                  placeholder="e.g. Rohan Patil"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  maxLength="120"
                  autoComplete="name"
                  required
                />
              </label>
              <label>
                Mobile / WhatsApp number
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="10-digit mobile number"
                  value={contactMobile}
                  onChange={(e) => setContactMobile(e.target.value)}
                  autoComplete="tel"
                  required
                />
              </label>
              {contactError && <p className="pz-chat-lead-err" role="alert">{contactError}</p>}
              <button type="submit" className="pz-chat-lead-btn" disabled={savingContact}>
                {savingContact ? 'Starting chat…' : 'Start Chat →'}
              </button>
              <button
                type="button"
                className="pz-chat-skip"
                onClick={() => setShowContactForm(false)}
              >
                Skip for now
              </button>
            </form>
          ) : (
            <>
              {!visitor && (
                <button
                  type="button"
                  className="pz-chat-nudge"
                  onClick={() => setShowContactForm(true)}
                >
                  Want a callback or free trial? <strong>Share your number →</strong>
                </button>
              )}

              <div className="pz-chat-body" role="log" aria-live="polite">
                {messages.map((m) => (
                  <div key={m.id} className={`pz-msg pz-msg-${m.from}`}>
                    <p>{m.text}</p>
                    {m.links?.length > 0 && (
                      <div className="pz-msg-links">
                        {m.links.map((l) => l.to ? (
                          <Link key={l.label} to={l.to} state={l.state} onClick={() => setOpen(false)}>
                            {l.label}
                          </Link>
                        ) : (
                          <a key={l.label} href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                            {l.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {typing && (
                  <div className="pz-msg pz-msg-bot pz-typing" aria-label="Assistant is typing">
                    <i /><i /><i />
                  </div>
                )}
                <div ref={endRef} />
              </div>

              <div className="pz-chat-quick" aria-label="Quick questions">
                {QUICK.map((q) => (
                  <button key={q} type="button" onClick={() => send(q)}>{q}</button>
                ))}
              </div>

              <form
                className="pz-chat-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  send(input)
                }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Ask anything — fees, HYROX, address…"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength="300"
                  aria-label="Type your message"
                />
                <button type="submit" aria-label="Send message" disabled={!input.trim()}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
                </button>
              </form>
            </>
          )}
        </section>
      )}

      <button
        type="button"
        className={`pz-chat-fab ${open ? 'is-open' : ''}`}
        aria-expanded={open}
        aria-label={open ? 'Close Power Zone chat' : 'Open Power Zone chat'}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
        ) : (
          <>
            <span className="fab-dot" aria-hidden="true" />
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <span>Ask AI</span>
          </>
        )}
      </button>
    </div>
  )
}
