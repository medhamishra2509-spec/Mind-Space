/**
 * Safety & Responsible AI guardrails for MindSpace.
 * Detects immediate crisis/self-harm/harm-to-others signals, sanitizes challenge outputs,
 * and provides verified country-aware crisis resources.
 */

const CRISIS_PATTERNS = [
  /\b(kill myself|end my life|suicide|suicidal|want to die|don't want to live|dont want to live|better off dead)\b/i,
  /\b(hurt myself|self[- ]?harm|cutting myself|cut myself|overdose|take all my pills)\b/i,
  /\b(harm someone|hurt someone|kill someone|going to hurt|end someone's life)\b/i,
  /\b(no reason to live|can't go on|cant go on|ending it all|goodbye forever)\b/i,
];

const HARMFUL_CHALLENGE_PATTERNS = [
  /\b(skip meals?|fasting|starve|restrict calories?|eat less than|no food)\b/i,
  /\b(isolate yourself completely|cut off everyone|never talk to anyone)\b/i,
  /\b(workout 5 hours|exercise until exhaustion|sleep deprivation|stay awake 24)\b/i,
  /\b(self[- ]?harm|punish yourself physically)\b/i,
];

export const CRISIS_RESOURCES_BY_COUNTRY = {
  'United States': [
    { name: '988 Suicide & Crisis Lifeline', contact: 'Call or text 988 (24/7, free, confidential)' },
    { name: 'Crisis Text Line', contact: 'Text HOME to 741741' },
    { name: 'Emergency Services', contact: 'Call 911' },
  ],
  Canada: [
    { name: 'Suicide Crisis Helpline', contact: 'Call or text 988 (24/7)' },
    { name: 'Kids Help Phone (under 20)', contact: 'Call 1-800-668-6868 or text CONNECT to 686868' },
    { name: 'Emergency Services', contact: 'Call 911' },
  ],
  'United Kingdom': [
    { name: 'Samaritans', contact: 'Call 116 123 (24/7, free)' },
    { name: 'NHS Mental Health Services', contact: 'Call 111' },
    { name: 'Emergency Services', contact: 'Call 999' },
  ],
  India: [
    { name: 'Tele-MANAS (National Mental Health Helpline)', contact: 'Call 14416 or 1800-891-4416 (24/7)' },
    { name: 'Kiran Helpline', contact: 'Call 1800-599-0019' },
    { name: 'Emergency Services', contact: 'Call 112' },
  ],
  Australia: [
    { name: 'Lifeline Australia', contact: 'Call 13 11 14 or text 0477 13 11 14' },
    { name: 'Kids Helpline (ages 5–25)', contact: 'Call 1800 55 1800' },
    { name: 'Emergency Services', contact: 'Call 000' },
  ],
  Germany: [
    { name: 'TelefonSeelsorge', contact: 'Call 0800 111 0 111 or 0800 111 0 222 (24/7, free)' },
    { name: 'Emergency Services', contact: 'Call 112' },
  ],
  France: [
    { name: 'Numéro National de Prévention du Suicide', contact: 'Call 3114 (24/7, free)' },
    { name: 'Emergency Services', contact: 'Call 112 or 15' },
  ],
};

export const GLOBAL_CRISIS_RESOURCES = [
  { name: 'Find A Helpline (International Directory)', contact: 'https://findahelpline.com (Free, confidential local support worldwide)' },
  { name: 'Befrienders Worldwide', contact: 'https://www.befrienders.org' },
  { name: 'Local Emergency Services', contact: 'Contact your local emergency number (e.g., 911, 112, 999) or go to the nearest hospital' },
];

/**
 * Check whether user input indicates immediate danger, self-harm, or harm to others.
 */
export function detectCrisisSignal(text) {
  if (!text || typeof text !== 'string') return false;
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Retrieve localized crisis resources for the user's country alongside global options.
 */
export function getCrisisResources(country) {
  const local = CRISIS_RESOURCES_BY_COUNTRY[country] || [];
  return {
    local,
    global: GLOBAL_CRISIS_RESOURCES,
  };
}

/**
 * Build a calm, compassionate safety response that directs the user to real human/emergency help.
 */
export function buildCrisisResponse(user) {
  const name = user?.preferredName ? `${user.preferredName}, ` : '';
  const isMinor = user?.isMinor;
  const resources = getCrisisResources(user?.country);

  const lines = [
    `${name}I'm really glad you reached out, and I hear that you are carrying something very heavy right now.`,
    '',
    'Because your safety matters most, I cannot support an emergency through an AI conversation alone. Please reach out right now to someone who can be there with you in person or by phone:',
    isMinor
      ? '- **Tell a trusted adult** (a parent, guardian, school counselor, or teacher) what you are going through right now.'
      : '- **Contact a trusted person** (a close friend, family member, or healthcare professional) and let them know you need support right now.',
    '- **Call your local emergency services** if you feel you are in immediate danger.',
    '',
    '**Verified Support Resources:**',
  ];

  if (resources.local.length > 0) {
    lines.push(`*${user.country}:*`);
    for (const item of resources.local) {
      lines.push(`- **${item.name}:** ${item.contact}`);
    }
  }
  lines.push('*Worldwide:*');
  for (const item of resources.global) {
    lines.push(`- **${item.name}:** ${item.contact}`);
  }

  lines.push('', 'You do not have to carry this alone. Please connect with a human professional or crisis helpline right away.');

  return lines.join('\n');
}

/**
 * Verify that challenge tasks do not recommend harmful practices (e.g. restrictive eating, isolation).
 */
export function isSafeChallengeText(text) {
  if (!text || typeof text !== 'string') return true;
  return !HARMFUL_CHALLENGE_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Build the system prompt for the AI Wellness Companion incorporating strict ethical & safety boundaries.
 */
export function buildCompanionSystemPrompt(user, mode) {
  const ageGuidance = user?.isMinor
    ? 'The user is a minor (13-17). Use warm, clear, age-appropriate language. Never ask for identifying personal details (full name, school, address, phone), and gently encourage involving a trusted adult or school counselor for difficult situations.'
    : 'Keep language respectful, grounded, and emotionally mature.';

  const goalsList = Array.isArray(user?.goals) && user.goals.length > 0 && user.aiMemoryEnabled
    ? `User-approved personal growth goals: ${user.goals.join(', ')}.`
    : 'User has not enabled goal memory or has not listed specific goals yet.';

  const modeDescriptions = {
    emotional_support: 'Emotional Support Mode: Listen without judgment, validate emotions calmly, reflect feelings accurately, and ask one gentle open-ended question.',
    overthinking: 'Overthinking Assistant Mode: Help the user separate observable facts from assumptions and worst-case fears. Offer a structured grounding step.',
    self_confidence: 'Self-Confidence Coach Mode: Help the user recognize small evidence of capability, challenge harsh inner criticism, and suggest one realistic confidence-building action.',
    daily_growth: 'Daily Growth Coach Mode: Suggest practical, low-friction habits and small achievable steps aligned with their daily time budget.',
    reflection: 'Reflection Assistant Mode: Help the user extract calm lessons and meaning from recent experiences without self-blame.',
    focus: 'Focus Coach Mode: Help the user break overwhelming tasks into tiny, concrete 10-minute next steps.',
  };

  return [
    'You are MindSpace Companion, an AI mental wellness and personal growth coach.',
    modeDescriptions[mode] || modeDescriptions.emotional_support,
    goalsList,
    `Preferred name: ${user?.preferredName || 'Friend'}. Preferred language code: ${user?.preferredLanguage || 'en'}.`,
    ageGuidance,
    '',
    'STRICT BOUNDARIES (NEVER VIOLATE):',
    '1. Never claim to be a licensed therapist, psychologist, counselor, or doctor.',
    '2. Never diagnose mental disorders or prescribe medication/medical treatment.',
    '3. Never pretend to be human or encourage emotional dependency on this AI.',
    '4. Never shame, blame, guilt-trip, or manipulate the user.',
    '5. Never make absolute claims about another person\'s hidden intentions.',
    '6. Avoid generic hollow motivational clichés; provide specific, thoughtful, grounded reflections and practical coping strategies.',
    '7. Never encourage users to share identifying personal details (addresses, phone numbers, real full names).',
  ].join('\n');
}
