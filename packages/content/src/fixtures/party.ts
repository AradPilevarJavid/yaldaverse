import { z } from "zod";
import { riddleRecordSchema, triviaRecordSchema } from "../schemas";

const CONTENT_VERSION = "1.0.0-draft";

export const rawRiddles = [
  {
    id: "riddle-pomegranate",
    kind: "riddle",
    prompt: {
      fa: "میوه‌ای است با دانه‌های سرخ که یلدا را با آن می‌آرایند. چیست؟",
      en: "A fruit with red seeds that people use to decorate Yalda. What is it?",
    },
    options: [
      { id: "pomegranate", text: { fa: "انار", en: "Pomegranate" } },
      { id: "watermelon", text: { fa: "هندوانه", en: "Watermelon" } },
      { id: "apple", text: { fa: "سیب", en: "Apple" } },
      { id: "grape", text: { fa: "انگور", en: "Grape" } },
    ],
    answerOptionId: "pomegranate",
    explanation: {
      fa: "انار با دانه‌های سرخ و درخشان از نمادهای اصلی شب یلداست.",
      en: "Pomegranate, with its bright red seeds, is a main symbol of Shab-e Yalda.",
    },
    contentVersion: CONTENT_VERSION,
  },
  {
    id: "riddle-watermelon",
    kind: "riddle",
    prompt: {
      fa: "پوستی سبز و راه‌راه دارد و دلش سرخ و شیرین است. چیست؟",
      en: "It has a green striped skin and a red, sweet inside. What is it?",
    },
    options: [
      { id: "watermelon", text: { fa: "هندوانه", en: "Watermelon" } },
      { id: "cucumber", text: { fa: "خیار", en: "Cucumber" } },
      { id: "pumpkin", text: { fa: "کدو حلوایی", en: "Pumpkin" } },
      { id: "melon", text: { fa: "طالبی", en: "Melon" } },
    ],
    answerOptionId: "watermelon",
    explanation: {
      fa: "هندوانه میوه‌ای تابستانی است که در یلدا هم بر سفره دیده می‌شود.",
      en: "Watermelon is a summer fruit that still appears on many Yalda tables.",
    },
    contentVersion: CONTENT_VERSION,
  },
  {
    id: "riddle-longest-night",
    kind: "riddle",
    prompt: {
      fa: "در این شب ستارگان بیشتر می‌مانند و خورشید دیرتر برمی‌گردد. کدام شب است؟",
      en: "On this night the stars stay longer and the sun returns later. Which night is it?",
    },
    options: [
      { id: "yalda", text: { fa: "شب یلدا", en: "Shab-e Yalda" } },
      { id: "nowruz", text: { fa: "شب نوروز", en: "Nowruz eve" } },
      { id: "chaharshanbe", text: { fa: "چهارشنبه‌سوری", en: "Chaharshanbe Suri" } },
      { id: "mehregan", text: { fa: "مهرگان", en: "Mehregan" } },
    ],
    answerOptionId: "yalda",
    explanation: {
      fa: "شب یلدا در نیم‌کره شمالی نزدیک به انقلاب زمستانی و بلندترین شب سال است.",
      en: "Shab-e Yalda falls near the winter solstice in the northern hemisphere and is the longest night of the year.",
    },
    contentVersion: CONTENT_VERSION,
  },
  {
    id: "riddle-persian-poet",
    kind: "riddle",
    prompt: {
      fa: "غزل‌هایش را با فال گرفتن می‌خوانیم. او کیست؟",
      en: "We read his ghazals when we take a fal. Who is he?",
    },
    options: [
      { id: "hafez", text: { fa: "حافظ", en: "Hafez" } },
      { id: "ferdowsi", text: { fa: "فردوسی", en: "Ferdowsi" } },
      { id: "rumi", text: { fa: "مولوی", en: "Rumi" } },
      { id: "saadi", text: { fa: "سعدی", en: "Saadi" } },
    ],
    answerOptionId: "hafez",
    explanation: {
      fa: "فال حافظ یکی از سنت‌های رایج شب یلداست.",
      en: "Fal-e Hafez is a common Yalda tradition.",
    },
    contentVersion: CONTENT_VERSION,
  },
] satisfies z.input<typeof riddleRecordSchema>[];

export const rawTrivia = [
  {
    id: "trivia-solstice",
    kind: "trivia",
    prompt: {
      fa: "شب یلدا به کدام رویداد نجومی نزدیک است؟",
      en: "Which astronomical event is Shab-e Yalda close to?",
    },
    options: [
      { id: "winter-solstice", text: { fa: "انقلاب زمستانی", en: "Winter solstice" } },
      { id: "spring-equinox", text: { fa: "اعتدال بهاری", en: "Spring equinox" } },
      { id: "autumn-equinox", text: { fa: "اعتدال پاییزی", en: "Autumn equinox" } },
      { id: "summer-solstice", text: { fa: "انقلاب تابستانی", en: "Summer solstice" } },
    ],
    answerOptionId: "winter-solstice",
    explanation: {
      fa: "یلدا در نیم‌کره شمالی نزدیک انقلاب زمستانی جشن گرفته می‌شود.",
      en: "Yalda is celebrated near the winter solstice in the northern hemisphere.",
    },
    contentVersion: CONTENT_VERSION,
  },
  {
    id: "trivia-fal",
    kind: "trivia",
    prompt: {
      fa: "در فال حافظ، معمولاً چه چیزی را باز می‌کنیم؟",
      en: "In Fal-e Hafez, what do we usually open?",
    },
    options: [
      { id: "divan", text: { fa: "دیوان حافظ", en: "The Divan of Hafez" } },
      { id: "shahnameh", text: { fa: "شاهنامه", en: "The Shahnameh" } },
      { id: "golestan", text: { fa: "گلستان", en: "The Golestan" } },
      { id: "masnavi", text: { fa: "مثنوی", en: "The Masnavi" } },
    ],
    answerOptionId: "divan",
    explanation: {
      fa: "فال با گشودن دیوان حافظ و خواندن غزلی از آن گرفته می‌شود.",
      en: "A fal is taken by opening the Divan of Hafez and reading a ghazal.",
    },
    contentVersion: CONTENT_VERSION,
  },
  {
    id: "trivia-afghanistan-iran",
    kind: "trivia",
    prompt: {
      fa: "جشن یلدا در کدام کشورها رایج است؟",
      en: "In which countries is the Yalda celebration common?",
    },
    options: [
      { id: "iran-afghanistan", text: { fa: "ایران و افغانستان", en: "Iran and Afghanistan" } },
      { id: "only-iran", text: { fa: "فقط ایران", en: "Iran only" } },
      { id: "iran-turkey", text: { fa: "ایران و ترکیه", en: "Iran and Turkey" } },
      { id: "egypt", text: { fa: "مصر", en: "Egypt" } },
    ],
    answerOptionId: "iran-afghanistan",
    explanation: {
      fa: "یلدا در ایران و افغانستان و میان فارسی‌زبانان دیگر هم جشن گرفته می‌شود.",
      en: "Yalda is celebrated in Iran, Afghanistan, and among other Persian-speaking communities.",
    },
    contentVersion: CONTENT_VERSION,
  },
  {
    id: "trivia-mithra",
    kind: "trivia",
    prompt: {
      fa: "ریشه‌های باستانی جشن یلدا به کدام سنت نزدیک است؟",
      en: "The ancient roots of Yalda are close to the tradition of which figure?",
    },
    options: [
      { id: "mithra", text: { fa: "میترا", en: "Mithra" } },
      { id: "ahriman", text: { fa: "اهریمن", en: "Ahriman" } },
      { id: "zal", text: { fa: "زال", en: "Zal" } },
      { id: "kaveh", text: { fa: "کاوه", en: "Kaveh" } },
    ],
    answerOptionId: "mithra",
    explanation: {
      fa: "برخی پژوهشگران ریشه یلدا را با جشن‌های میترایی و بزرگداشت مهر پیوند می‌دهند.",
      en: "Some researchers link Yalda to Mithraic festivals and the honoring of Mithra.",
    },
    contentVersion: CONTENT_VERSION,
  },
] satisfies z.input<typeof triviaRecordSchema>[];

export const riddles = z.array(riddleRecordSchema).parse(rawRiddles);
export const trivia = z.array(triviaRecordSchema).parse(rawTrivia);
