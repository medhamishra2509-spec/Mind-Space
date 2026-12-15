const TRANSLATIONS = {
  en: {
    brand: 'MindSpace',
    nav: {
      dashboard: 'Dashboard',
      companion: 'AI Companion',
      challenges: 'Challenges',
      mood: 'Mood Tracker',
      journal: 'Private Journal',
      tasks: 'Daily Tasks',
      discovery: 'Self-Discovery',
      analytics: 'Progress',
      settings: 'Settings',
      signOut: 'Sign Out',
    },
    greetings: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
      subtext: "Let's make today a little better — at your own pace.",
    },
    safetyBanner:
      'MindSpace is a personal mental wellness & self-growth companion, not a substitute for therapy or medical care.',
  },
  es: {
    brand: 'MindSpace',
    nav: {
      dashboard: 'Panel',
      companion: 'Compañero IA',
      challenges: 'Retos',
      mood: 'Estado de Ánimo',
      journal: 'Diario Privado',
      tasks: 'Tareas Diarias',
      discovery: 'Autodescubrimiento',
      analytics: 'Progreso',
      settings: 'Configuración',
      signOut: 'Cerrar Sesión',
    },
    greetings: {
      morning: 'Buenos días',
      afternoon: 'Buenas tardes',
      evening: 'Buenas noches',
      subtext: 'Hagamos hoy un poco mejor, a tu propio ritmo.',
    },
    safetyBanner:
      'MindSpace es un apoyo de bienestar personal y crecimiento, no reemplaza la terapia profesional ni la atención médica.',
  },
  fr: {
    brand: 'MindSpace',
    nav: {
      dashboard: 'Tableau de bord',
      companion: 'Compagnon IA',
      challenges: 'Défis',
      mood: 'Humeur',
      journal: 'Journal Privé',
      tasks: 'Tâches du jour',
      discovery: 'Découverte de soi',
      analytics: 'Progrès',
      settings: 'Paramètres',
      signOut: 'Déconnexion',
    },
    greetings: {
      morning: 'Bonjour',
      afternoon: 'Bon après-midi',
      evening: 'Bonsoir',
      subtext: "Rendons cette journée un peu plus douce, à votre rythme.",
    },
    safetyBanner:
      "MindSpace est un espace de bien-être personnel, pas un substitut à une thérapie ou à un suivi médical.",
  },
  hi: {
    brand: 'MindSpace',
    nav: {
      dashboard: 'डैशबोर्ड',
      companion: 'AI साथी',
      challenges: 'चुनौतियाँ',
      mood: 'मूड ट्रैकर',
      journal: 'निजी जर्नल',
      tasks: 'दैनिक कार्य',
      discovery: 'आत्म-खोज',
      analytics: 'प्रगति',
      settings: 'सेटिंग्स',
      signOut: 'लॉग आउट',
    },
    greetings: {
      morning: 'सुप्रभात',
      afternoon: 'नमस्कार',
      evening: 'शुभ संध्या',
      subtext: 'आइए आज के दिन को अपनी गति से थोड़ा बेहतर बनाएं।',
    },
    safetyBanner:
      'MindSpace व्यक्तिगत मानसिक कल्याण और आत्म-विकास के लिए है, यह पेशेवर थेरेपी या चिकित्सा का विकल्प नहीं है।',
  },
  de: {
    brand: 'MindSpace',
    nav: {
      dashboard: 'Übersicht',
      companion: 'KI-Begleiter',
      challenges: 'Aufgabenserien',
      mood: 'Stimmung',
      journal: 'Privates Tagebuch',
      tasks: 'Tagesaufgaben',
      discovery: 'Selbsterkenntnis',
      analytics: 'Fortschritt',
      settings: 'Einstellungen',
      signOut: 'Abmelden',
    },
    greetings: {
      morning: 'Guten Morgen',
      afternoon: 'Guten Tag',
      evening: 'Guten Abend',
      subtext: 'Machen wir diesen Tag ein kleines Stück ruhiger – in deinem Tempo.',
    },
    safetyBanner:
      'MindSpace ist ein Begleiter für persönliches Wohlbefinden und ersetzt keine Therapie oder medizinische Behandlung.',
  },
};

export const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'de', label: 'Deutsch' },
];

export function getTranslator(langCode) {
  return TRANSLATIONS[langCode] || TRANSLATIONS.en;
}
