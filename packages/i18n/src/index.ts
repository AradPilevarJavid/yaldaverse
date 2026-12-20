import type { Locale } from "@yaldaverse/shared";

export const LOCALES: readonly Locale[] = ["fa", "en"];
export const DEFAULT_LOCALE: Locale = "fa";

export const en = {
  brand: "Yaldaverse",
  tagline: "One night. Endless memories.",
  localeName: "English",
  switchLanguage: "فارسی",
  switchLanguageLabel: "Switch to Persian",
  nav: {
    home: "Home",
    party: "Play with friends",
    poetry: "Hafez or AI?",
    persona: "Your Yalda Persona",
    fal: "Fal-e Hafez",
    about: "About & credits",
    privacy: "Privacy",
  },
  home: {
    heroTitle: "A Yalda gathering, wherever you are",
    heroSubtitle:
      "Join the longest night with short games, Persian poetry, and a little laughter. No account needed.",
    start: "Start playing",
    activitiesHeading: "Choose your Yalda",
    partyDescription: "Pass the phone or share a screen with riddles, trivia, and poetry.",
    poetryDescription: "Read two poems and guess which one is Hafez.",
    personaDescription: "Answer a few playful questions and meet your Yalda persona.",
    falDescription: "Make a quiet intention and open a poem by Hafez.",
    play: "Open",
  },
  pages: {
    party: {
      title: "Play with friends",
      description: "Shared-device party games are coming in the next milestone.",
      status: "In progress",
    },
    poetry: {
      title: "Hafez or AI?",
      description: "The five-round poetry game is coming in the next milestone.",
      status: "In progress",
    },
    persona: {
      title: "Your Yalda Persona",
      description: "The playful personality quiz is coming in the next milestone.",
      status: "In progress",
    },
    fal: {
      title: "Fal-e Hafez",
      description: "The digital book of Hafez is coming in the next milestone.",
      status: "In progress",
    },
    about: {
      title: "About & credits",
      description:
        "Yaldaverse is an open-source, Persian-first gathering for Shab-e Yalda. Poetry sources, fonts, artwork, and contributor credits will be listed here.",
      status: "Credits",
    },
    privacy: {
      title: "Privacy",
      description:
        "Core games run in your browser without an account. Yaldaverse collects no personal data for the static release. Optional research participation will always be opt-in.",
      status: "Notice",
    },
  },
  footer: {
    builtFor: "Built for Yalda. Designed to last beyond one night.",
  },
  common: {
    backHome: "Back to home",
  },
} as const;

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> };

export type Dictionary = Widen<typeof en>;

export const fa: Dictionary = {
  brand: "یلداورس",
  tagline: "یک شب، خاطره‌های بی‌پایان",
  localeName: "فارسی",
  switchLanguage: "English",
  switchLanguageLabel: "تغییر به انگلیسی",
  nav: {
    home: "خانه",
    party: "بازی دورهمی",
    poetry: "حافظ یا هوش مصنوعی؟",
    persona: "شخصیت یلدایی تو",
    fal: "فال حافظ",
    about: "درباره و اعتبارها",
    privacy: "حریم خصوصی",
  },
  home: {
    heroTitle: "دورهمی یلدا، هر جا که هستی",
    heroSubtitle:
      "با بازی‌های کوتاه، شعر فارسی و کمی خنده به استقبال بلندترین شب برو. بدون ثبت‌نام.",
    start: "شروع بازی",
    activitiesHeading: "یلدای خودت را انتخاب کن",
    partyDescription: "گوشی را بچرخان یا صفحه را به اشتراک بگذار: معما، اطلاعات عمومی و شعر.",
    poetryDescription: "دو شعر بخوان و حدس بزن کدام‌یک از حافظ است.",
    personaDescription: "به چند سؤال بازیگوشانه جواب بده و شخصیت یلدایی‌ات را بشناس.",
    falDescription: "نیتی در دل بگیر و دفتر حافظ را باز کن.",
    play: "باز کن",
  },
  pages: {
    party: {
      title: "بازی دورهمی",
      description: "بازی‌های دورهمی روی یک دستگاه در بخش بعدی آماده می‌شود.",
      status: "در حال ساخت",
    },
    poetry: {
      title: "حافظ یا هوش مصنوعی؟",
      description: "بازی پنج‌دوره‌ای شعر در بخش بعدی آماده می‌شود.",
      status: "در حال ساخت",
    },
    persona: {
      title: "شخصیت یلدایی تو",
      description: "آزمون شخصیت بازیگوش در بخش بعدی آماده می‌شود.",
      status: "در حال ساخت",
    },
    fal: {
      title: "فال حافظ",
      description: "کتاب دیجیتال حافظ در بخش بعدی آماده می‌شود.",
      status: "در حال ساخت",
    },
    about: {
      title: "درباره و اعتبارها",
      description:
        "یلداورس یک دورهمی متن‌باز و فارسی‌محور برای شب یلدا است. منابع شعر، قلم‌ها، تصویرها و نام مشارکت‌کنندگان اینجا می‌آید.",
      status: "اعتبارها",
    },
    privacy: {
      title: "حریم خصوصی",
      description:
        "بازی‌های اصلی در مرورگر شما اجرا می‌شوند و به حساب کاربری نیاز ندارند. نسخهٔ ثابت هیچ داده شخصی جمع نمی‌کند. مشارکت پژوهشی اختیاری همیشه با اجازهٔ شما خواهد بود.",
      status: "اطلاعیه",
    },
  },
  footer: {
    builtFor: "ساخته‌شده برای یلدا. ماندگارتر از یک شب.",
  },
  common: {
    backHome: "بازگشت به خانه",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { fa, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function isLocale(value: unknown): value is Locale {
  return value === "fa" || value === "en";
}
