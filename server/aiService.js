import {
  buildCompanionSystemPrompt,
  buildCrisisResponse,
  detectCrisisSignal,
  isSafeChallengeText,
} from './safety.js';

/**
 * Check if external AI credentials are configured in environment variables.
 */
export function getAiStatus() {
  const apiKey = (process.env.AI_API_KEY || '').trim();
  const provider = (process.env.AI_PROVIDER || 'openai').trim().toLowerCase();
  const model = (process.env.AI_MODEL || defaultModelForProvider(provider)).trim();
  return {
    connected: Boolean(apiKey),
    mode: apiKey ? 'live' : 'demo',
    provider: apiKey ? provider : 'demo',
    model: apiKey ? model : 'MindSpace Demo Engine',
  };
}

function defaultModelForProvider(provider) {
  if (provider === 'gemini') return 'gemini-2.0-flash';
  if (provider === 'anthropic') return 'claude-3-5-sonnet-latest';
  return 'gpt-4o-mini';
}

/**
 * Execute a chat completion against the configured external AI provider.
 * Throws if credentials are missing or the upstream request fails.
 */
async function callExternalAI({ systemPrompt, messages, temperature = 0.7, maxTokens = 900 }) {
  const status = getAiStatus();
  if (!status.connected) {
    throw new Error('AI_API_KEY_NOT_CONFIGURED');
  }

  const apiKey = process.env.AI_API_KEY.trim();
  const provider = status.provider;
  const model = status.model;

  if (provider === 'gemini') {
    const baseUrl =
      process.env.AI_BASE_URL?.trim() ||
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const url = `${baseUrl}?key=${encodeURIComponent(apiKey)}`;
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini API');
    return text.trim();
  }

  if (provider === 'anthropic') {
    const baseUrl = process.env.AI_BASE_URL?.trim() || 'https://api.anthropic.com/v1/messages';
    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Anthropic API error (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data?.content?.[0]?.text;
    if (!text) throw new Error('Empty response from Anthropic API');
    return text.trim();
  }

  // Default: OpenAI-compatible chat completions endpoint
  const baseUrl = (process.env.AI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from AI API');
  return text.trim();
}

/**
 * Generate a thoughtful AI Companion reply with crisis screening and transparent demo fallback.
 */
export async function generateCompanionReply({ user, mode, history, userMessage }) {
  // Mandatory safety check before any AI call
  if (detectCrisisSignal(userMessage)) {
    return {
      reply: buildCrisisResponse(user),
      isSafetyAlert: true,
      aiMode: getAiStatus().mode,
    };
  }

  const status = getAiStatus();
  const systemPrompt = buildCompanionSystemPrompt(user, mode);
  const recentHistory = [...history.slice(-10), { role: 'user', content: userMessage }];

  if (status.connected) {
    try {
      const reply = await callExternalAI({
        systemPrompt,
        messages: recentHistory,
        temperature: 0.7,
        maxTokens: 700,
      });
      return { reply, isSafetyAlert: false, aiMode: 'live' };
    } catch (err) {
      // Fall back gracefully to clearly labeled demo mode if upstream API fails
      console.warn('AI upstream unavailable, falling back to demo mode:', err.message);
      const demoReply = buildDemoCompanionReply(user, mode, userMessage);
      return {
        reply: `${demoReply}\n\n*(Note: Live AI connection failed temporarily, so this reply was generated using MindSpace Demo Mode.)*`,
        isSafetyAlert: false,
        aiMode: 'demo',
      };
    }
  }

  return {
    reply: buildDemoCompanionReply(user, mode, userMessage),
    isSafetyAlert: false,
    aiMode: 'demo',
  };
}

function buildDemoCompanionReply(user, mode, userMessage) {
  const name = user?.preferredName || 'there';
  const snippet = userMessage.trim().slice(0, 90);
  const goalHint =
    user?.aiMemoryEnabled && Array.isArray(user?.goals) && user.goals.length > 0
      ? ` Keeping your goal of **${user.goals[0]}** in mind,`
      : '';

  const lower = userMessage.toLowerCase();
  const mentionsPeople = /\b(friend|partner|boss|colleague|parent|they|he|she|someone)\b/i.test(lower);
  const mentionsTired = /\b(tired|exhausted|drained|burnout|overwhelmed|too much)\b/i.test(lower);

  switch (mode) {
    case 'overthinking':
      return [
        `Thank you for putting that into words, ${name}. When our mind loops on "${snippet}${userMessage.length > 90 ? '...' : ''}", everything can feel urgent at once.`,
        '',
        'Let\'s slow down and sort what you\'re carrying into three clear buckets:',
        '1. **Observable Facts:** What actually happened, stripped of predictions?',
        '2. **Assumptions:** What story is your mind filling in about what it means or what others are thinking?',
        '3. **What You Can Control Today:** One small step within the next 2 hours.',
        mentionsPeople
          ? '\n*Gentle reminder:* We can notice how someone\'s actions affect us without assuming we know their hidden motives.'
          : '',
        '\nWhich single piece of this situation feels like an **assumption** rather than a confirmed fact right now?',
      ]
        .filter(Boolean)
        .join('\n');

    case 'self_confidence':
      return [
        `It takes honesty to share that, ${name}.${goalHint} self-confidence rarely appears before action — it usually grows from keeping small promises to yourself.`,
        '',
        '**A practical 5-minute confidence reset:**',
        '- Name **one thing** you handled recently that felt uncomfortable at first.',
        '- Notice any harsh label you\'re putting on yourself, and rewrite it as a neutral observation (e.g., *"I am still learning this"* instead of *"I am bad at this"*).',
        '- Choose **one tiny independent decision** today that reflects your own preference.',
        '',
        'What is one small win from this past week that you might be overlooking right now?',
      ].join('\n');

    case 'daily_growth':
      return [
        `Let's make this practical and realistic for today, ${name}.${goalHint} sustainable growth works best when the bar is low enough to clear even on low-energy days.`,
        '',
        mentionsTired
          ? 'Since your energy sounds stretched right now, let\'s protect your baseline first rather than adding pressure:'
          : 'Here is a simple 10-minute structure you can try today:',
        '- **Anchor (3 mins):** Step away from screens, take 6 slow breaths, and decide your single top priority.',
        '- **Action (7 mins):** Work on just the opening step — stop when the timer ends unless you genuinely want to continue.',
        '',
        'How many minutes feels realistic for you today without feeling forced?',
      ].join('\n');

    case 'reflection':
      return [
        `Sitting with what happened is a meaningful skill, ${name}. Looking back without judging yourself is how experiences turn into clarity.`,
        '',
        'Consider these three reflection questions at your own pace:',
        '1. What emotion showed up most strongly during that moment, and what boundary or value was asking for attention?',
        '2. If a close friend described this exact situation to you, what compassionate observation would you offer them?',
        '3. What is **one small lesson** you want to carry forward — and what can you gently set down?',
        '',
        'Which of those three questions stands out most to you right now?',
      ].join('\n');

    case 'focus':
      return [
        `Let's shrink the friction, ${name}. Overwhelm usually comes from holding an entire project in your head instead of just the first physical step.`,
        '',
        '**The 10-Minute Focus Protocol:**',
        '- **Pick 1 target:** What is the single task that would give you the most relief once started?',
        '- **Shrink the entry:** Define a 2-minute starting move (e.g., *"open the document and write 3 bullet points"*).',
        '- **Clear one distraction:** Silence notifications or move your phone out of arm\'s reach for just 10 minutes.',
        '',
        'What is the very first 2-minute action you could take right now?',
      ].join('\n');

    case 'emotional_support':
    default:
      return [
        `I hear you, ${name}. What you\'re feeling makes sense given what you\'re navigating right now, and you don\'t have to rush to "fix" the feeling immediately.`,
        '',
        mentionsTired
          ? 'When everything feels heavy at once, narrowing your focus to just the next hour — rather than the whole week — can take some pressure off your nervous system.'
          : 'Sometimes simply naming what is present (*"I feel stretched, uncertain, or unheard"*) creates a little breathing room between you and the emotion.',
        '',
        '**Gentle check-in:**',
        '- What does your mind or body need most in the next 30 minutes — rest, clarity, reassurance, or space?',
        '- Is there a small boundary or pause you can give yourself today?',
      ].join('\n');
  }
}

/**
 * Generate a structured multi-day wellness challenge (live AI if configured, otherwise curated template engine).
 */
export async function generateChallengePlan({ user, goalCategory, durationDays, customFocus }) {
  const safeDays = Math.max(3, Math.min(60, Number(durationDays) || 7));
  const status = getAiStatus();

  if (status.connected) {
    try {
      const prompt = [
        `Create a safe, practical ${safeDays}-day personal growth challenge for the goal "${goalCategory}".`,
        customFocus ? `Specific user focus: ${customFocus}.` : '',
        `Daily time budget: around ${user?.dailyTimeMinutes || 15} minutes per day.`,
        'IMPORTANT: Never include restrictive eating, fasting, excessive exercise, social isolation, or medical/clinical claims.',
        'Return STRICT valid JSON only with this exact shape:',
        '{',
        '  "title": "string",',
        '  "description": "string",',
        '  "weeklyMilestones": ["string", ...],',
        '  "tasks": [',
        '    { "dayNumber": 1, "title": "string", "explanation": "string", "estimatedMinutes": 10, "reflectionQuestion": "string" }',
        '  ]',
        '}',
      ].join('\n');

      const raw = await callExternalAI({
        systemPrompt: 'You design supportive, realistic personal wellness challenges. Respond with valid JSON only, no markdown fences.',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        maxTokens: 2500,
      });

      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
        const sanitizedTasks = parsed.tasks.slice(0, safeDays).map((t, idx) => {
          const title = isSafeChallengeText(t.title) ? String(t.title) : `Mindful Practice Day ${idx + 1}`;
          const explanation = isSafeChallengeText(t.explanation)
            ? String(t.explanation)
            : 'Take a few calm minutes to reflect on your progress today.';
          return {
            dayNumber: idx + 1,
            title,
            explanation,
            estimatedMinutes: Math.max(5, Math.min(60, Number(t.estimatedMinutes) || 10)),
            reflectionQuestion: String(t.reflectionQuestion || 'What did you notice about yourself during this activity?'),
          };
        });
        return {
          title: String(parsed.title || `${goalCategory} Challenge`),
          description: String(parsed.description || `A ${safeDays}-day guided practice for ${goalCategory}.`),
          weeklyMilestones: Array.isArray(parsed.weeklyMilestones) ? parsed.weeklyMilestones.map(String) : [],
          tasks: sanitizedTasks,
          aiMode: 'live',
        };
      }
    } catch (err) {
      console.warn('AI challenge generation fallback to demo mode:', err.message);
    }
  }

  return buildDemoChallengePlan({ goalCategory, durationDays: safeDays, dailyMinutes: user?.dailyTimeMinutes || 15, customFocus });
}

const CHALLENGE_BLUEPRINTS = {
  'Emotional independence': {
    title: 'Grounded Within: Emotional Independence Challenge',
    description: 'Strengthen your inner anchor, identify emotional triggers, and enjoy your own company with confidence.',
    seeds: [
      { title: 'Intentional Solo Break', explanation: 'Spend 15 minutes doing something pleasant entirely for yourself without checking messages.', reflection: 'How did it feel to be present with yourself without external validation?' },
      { title: 'Spot an Emotional Trigger', explanation: 'Notice one moment today where your mood shifted sharply and name the underlying need.', reflection: 'Was your reaction about the present moment or a familiar past worry?' },
      { title: 'Make One Independent Choice', explanation: 'Choose what you eat, read, or do in your free time based purely on your own preference.', reflection: 'What helped you trust your own preference today?' },
      { title: 'Build a Personal Anchor Routine', explanation: 'Create a calming 10-minute morning or evening ritual that belongs solely to you.', reflection: 'How does having a self-led routine change the tone of your day?' },
      { title: 'Reassurance Audit', explanation: 'Before asking someone else for reassurance today, pause for 5 minutes and write down your own balanced perspective first.', reflection: 'What answer were you able to give yourself before seeking outside input?' },
      { title: 'Respect Your Own Boundary', explanation: 'Say a polite, clear "not right now" to one small non-urgent request that drains your energy.', reflection: 'What felt freeing or challenging about protecting your time?' },
      { title: 'Celebrate Self-Reliance', explanation: 'Write down 3 moments this week where you calmed or supported yourself effectively.', reflection: 'Which internal strength surprised you most this week?' },
    ],
  },
  'Overthinking management': {
    title: 'Clear Mind: Overthinking Management Challenge',
    description: 'Train your attention to distinguish observable facts from assumptions and reduce mental loops.',
    seeds: [
      { title: 'Facts vs. Assumptions Split', explanation: 'Take one nagging worry and draw two columns: verified facts vs. unverified stories.', reflection: 'Which column held more weight once written down?' },
      { title: 'Scheduled 10-Minute Worry Window', explanation: 'Postpone repetitive thoughts to a dedicated 10-minute reflection slot later in the day.', reflection: 'Did the worry feel smaller when you revisited it on your own schedule?' },
      { title: 'Sensory Grounding Reset', explanation: 'Use the 5-4-3-2-1 sensory check whenever you notice rumination starting.', reflection: 'How quickly did shifting to physical senses interrupt the thought loop?' },
      { title: 'Notice "What If" Loops', explanation: 'Catch one "what if" thought today and gently replace it with "what is true right now".', reflection: 'What changed in your body when you returned to the present?' },
      { title: 'Single-Step Action', explanation: 'Convert one abstract worry into a 5-minute concrete next step — or mark it outside your control.', reflection: 'What happens when you focus only on the controllable part?' },
      { title: 'Digital Mind Quieting', explanation: 'Take a 30-minute break from news or social feeds before sleep to lower mental noise.', reflection: 'How did your mind feel with fewer inputs tonight?' },
      { title: 'Weekly Thought Review', explanation: 'Look back at worries from earlier this week and note how many actually happened.', reflection: 'What does this teach you about trusting your predictions vs. reality?' },
    ],
  },
  'Building self-confidence': {
    title: 'Quiet Confidence: Self-Trust Challenge',
    description: 'Build authentic confidence through small kept promises, self-respect, and balanced self-talk.',
    seeds: [
      { title: 'Evidence Log of 3 Wins', explanation: 'Record three everyday things you handled well today, no matter how small.', reflection: 'Why do we tend to overlook small daily capabilities?' },
      { title: 'Reframe Harsh Self-Talk', explanation: 'Catch one self-critical sentence and rewrite it in the tone you would use for a good friend.', reflection: 'How did shifting your inner tone affect your motivation?' },
      { title: 'Keep One Micro-Promise', explanation: 'Pick one tiny 5-minute commitment this morning and follow through completely.', reflection: 'How does keeping small promises build self-trust?' },
      { title: 'Acknowledge a Core Strength', explanation: 'Identify one character strength you used this week (patience, curiosity, reliability, kindness).', reflection: 'Where else in your life can you lean on this strength?' },
      { title: 'Voice an Honest Preference', explanation: 'Share a genuine opinion or preference kindly in a low-stakes conversation.', reflection: 'What happened when you allowed yourself to take up space?' },
      { title: 'Posture & Presence Check', explanation: 'Take 3 slow breaths with relaxed shoulders before starting an intimidating task.', reflection: 'How did your physical state influence your sense of steadiness?' },
      { title: 'Confidence Milestones', explanation: 'Review every small action you took this week and note one area where you felt steadier.', reflection: 'What does healthy confidence look like for you going forward?' },
    ],
  },
  'Improving concentration': {
    title: 'Deep Attention: Concentration Challenge',
    description: 'Strengthen calm focus, reduce digital friction, and complete meaningful tasks without burnout.',
    seeds: [
      { title: 'One-Tab Focus Block', explanation: 'Close extra tabs and work on a single priority for 15 uninterrupted minutes.', reflection: 'What distracted your attention most during those 15 minutes?' },
      { title: 'Morning Top-2 Priorities', explanation: 'Write down only two meaningful priorities before checking messages.', reflection: 'How did defining priorities early affect your mental clarity?' },
      { title: 'Notification Silence Hour', explanation: 'Turn off non-essential notifications for one full hour during your peak focus time.', reflection: 'Did anything urgent actually break while notifications were paused?' },
      { title: 'Brain Dump Before Work', explanation: 'Spend 3 minutes writing stray thoughts on paper before starting a focused session.', reflection: 'Did offloading stray thoughts help you stay with one task?' },
      { title: 'Intentional Rest Break', explanation: 'Take a 5-minute screen-free stretch break between focus blocks instead of scrolling.', reflection: 'How did your energy feel in the second session compared to scrolling?' },
      { title: 'Break Down One Big Task', explanation: 'Split an intimidating task into 3 concrete 10-minute micro-steps.', reflection: 'Which micro-step felt easiest to begin?' },
      { title: 'Focus Pattern Reflection', explanation: 'Identify the time of day and environment where your concentration felt steadiest this week.', reflection: 'How can you protect that focus window next week?' },
    ],
  },
};

function buildDemoChallengePlan({ goalCategory, durationDays, dailyMinutes, customFocus }) {
  const blueprint =
    CHALLENGE_BLUEPRINTS[goalCategory] ||
    CHALLENGE_BLUEPRINTS['Emotional independence'];

  const tasks = [];
  for (let d = 1; d <= durationDays; d++) {
    const seed = blueprint.seeds[(d - 1) % blueprint.seeds.length];
    const cycleNote = d > blueprint.seeds.length ? ` (Level ${Math.ceil(d / blueprint.seeds.length)} deepening)` : '';
    tasks.push({
      dayNumber: d,
      title: `${seed.title}${cycleNote}`,
      explanation: customFocus
        ? `${seed.explanation} Focus area: ${customFocus}.`
        : seed.explanation,
      estimatedMinutes: Math.min(25, Math.max(5, Number(dailyMinutes) || 10)),
      reflectionQuestion: seed.reflection,
    });
  }

  const weeks = Math.ceil(durationDays / 7);
  const weeklyMilestones = [];
  for (let w = 1; w <= weeks; w++) {
    const endDay = Math.min(w * 7, durationDays);
    weeklyMilestones.push(`Week ${w} (Days ${(w - 1) * 7 + 1}–${endDay}): Build gentle consistency with ${goalCategory.toLowerCase()} without aiming for perfection.`);
  }

  return {
    title: customFocus ? `${goalCategory}: ${customFocus}` : blueprint.title,
    description: blueprint.description,
    weeklyMilestones,
    tasks,
    aiMode: 'demo',
  };
}

/**
 * Summarize a private journal entry ONLY when the user explicitly consented.
 */
export async function analyzeJournalEntry({ entry, user }) {
  const status = getAiStatus();
  if (detectCrisisSignal(entry.content)) {
    return {
      summary: 'Your entry contains signals of distress. Please consider reaching out to a trusted person, healthcare professional, or local crisis support resource right away.',
      themes: ['Immediate Support Recommended'],
      reflectionQuestions: [
        'Who is one trusted person or professional you can reach out to today?',
      ],
      isSafetyAlert: true,
      crisisMessage: buildCrisisResponse(user),
      aiMode: status.mode,
    };
  }

  if (status.connected) {
    try {
      const prompt = [
        'Analyze this personal wellness journal entry gently and non-clinically.',
        'Do NOT diagnose conditions or judge the writer.',
        'Return STRICT valid JSON only: { "summary": "2-3 empathetic sentences", "themes": ["theme1", "theme2", "theme3"], "reflectionQuestions": ["q1", "q2"] }',
        `Entry type: ${entry.entry_type}`,
        `Content:\n${entry.content.slice(0, 3000)}`,
      ].join('\n');

      const raw = await callExternalAI({
        systemPrompt: 'You are a supportive journaling reflection assistant. Return JSON only.',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.5,
        maxTokens: 500,
      });
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      return {
        summary: String(parsed.summary || ''),
        themes: Array.isArray(parsed.themes) ? parsed.themes.slice(0, 4).map(String) : [],
        reflectionQuestions: Array.isArray(parsed.reflectionQuestions)
          ? parsed.reflectionQuestions.slice(0, 3).map(String)
          : [],
        isSafetyAlert: false,
        aiMode: 'live',
      };
    } catch (err) {
      console.warn('Journal AI analysis fallback to demo mode:', err.message);
    }
  }

  // Thoughtful local heuristic summary in Demo Mode
  const words = entry.content.trim().split(/\s+/).length;
  const lower = entry.content.toLowerCase();
  const themes = [];
  if (/\b(grateful|thankful|appreciate|glad|proud)\b/.test(lower)) themes.push('Gratitude & Appreciation');
  if (/\b(work|study|deadline|focus|task|project)\b/.test(lower)) themes.push('Focus & Daily Responsibilities');
  if (/\b(friend|family|relationship|talk|boundary|alone)\b/.test(lower)) themes.push('Relationships & Boundaries');
  if (/\b(anxious|worry|overthink|stress|overwhelmed)\b/.test(lower)) themes.push('Processing Uncertainty');
  if (/\b(calm|peace|rest|breathe|walk|better)\b/.test(lower)) themes.push('Rest & Grounding');
  if (themes.length === 0) themes.push('Personal Self-Reflection', 'Emotional Awareness');

  return {
    summary: `You took space to write ${words} words focused on ${themes.slice(0, 2).join(' and ').toLowerCase()}. Capturing these thoughts on paper helps turn vague feelings into clearer observations you can revisit calmly.`,
    themes: themes.slice(0, 3),
    reflectionQuestions: [
      'Looking back at what you wrote, what mattered most to you in this situation?',
      'What is one small, kind step you can offer yourself tomorrow based on this insight?',
    ],
    isSafetyAlert: false,
    aiMode: 'demo',
  };
}
