import { z } from "zod";
import { charadePromptSchema } from "../schemas";

const CONTENT_VERSION = "1.0.0-draft";
const L = (fa: string, en: string) => ({ fa, en });

type Entry = readonly [id: string, difficulty: "easy" | "medium" | "hard", fa: string, en: string];

const rawEntries: Entry[] = [
  ["charade-pomegranate", "easy", "دانه‌کردن انار", "Seeding a pomegranate"],
  ["charade-watermelon", "easy", "بریدن هندوانه", "Cutting a watermelon"],
  ["charade-fal", "easy", "گرفتن فال حافظ", "Taking a Fal-e Hafez"],
  ["charade-snowman", "easy", "ساختن آدم‌برفی", "Building a snowman"],
  ["charade-snowball", "easy", "بازی گلوله‌برفی", "A snowball fight"],
  ["charade-tea", "easy", "دم کردن چای", "Brewing tea"],
  ["charade-pouring-tea", "easy", "ریختن چای در استکان", "Pouring tea into a glass"],
  ["charade-gift", "easy", "باز کردن هدیه", "Opening a gift"],
  ["charade-candle", "easy", "فوت کردن شمع", "Blowing out a candle"],
  ["charade-phone", "easy", "جواب دادن به تلفن", "Answering the phone"],
  ["charade-cat", "easy", "گربه", "A cat"],
  ["charade-dog", "easy", "سگ", "A dog"],
  ["charade-bird", "easy", "پرنده", "A bird"],
  ["charade-baking", "medium", "نان پختن", "Baking bread"],
  ["charade-sweeping", "easy", "جارو کردن", "Sweeping the floor"],
  ["charade-driving", "medium", "رانندگی کردن", "Driving a car"],
  ["charade-bicycle", "medium", "دوچرخه‌سواری", "Riding a bicycle"],
  ["charade-swimming", "medium", "شنا کردن", "Swimming"],
  ["charade-sleeping", "easy", "خروپف کردن", "Snoring"],
  ["charade-waking", "easy", "بیدار شدن با زنگ ساعت", "Waking up to an alarm"],
  ["charade-photo", "medium", "عکس گرفتن", "Taking a photo"],
  ["charade-hafez", "hard", "خواندن غزل حافظ", "Reciting a Hafez ghazal"],
  ["charade-story", "medium", "قصه گفتن برای بچه‌ها", "Telling a story to children"],
  ["charade-chess", "hard", "حرکت دادن مهرهٔ شطرنج", "Moving a chess piece"],
  ["charade-backgammon", "medium", "انداختن تاس نرد", "Rolling backgammon dice"],
  ["charade-tying-shoes", "easy", "بستن بند کفش", "Tying shoelaces"],
  ["charade-brushing", "easy", "مسواک زدن", "Brushing teeth"],
  ["charade-combing", "easy", "شانه کردن مو", "Combing hair"],
  ["charade-cooking", "medium", "هم زدن قابلمه", "Stirring a pot"],
  ["charade-tasting", "medium", "چشیدن آش داغ", "Tasting hot soup"],
  ["charade-umbrella", "easy", "باز کردن چتر در باران", "Opening an umbrella in the rain"],
  ["charade-wind", "medium", "راه رفتن در باد شدید", "Walking in strong wind"],
  ["charade-kite", "medium", "بادبادک هوا کردن", "Flying a kite"],
  ["charade-superhero", "medium", "پرواز قهرمان داستان", "A superhero flying"],
  ["charade-fish", "easy", "ماهی", "A fish"],
  ["charade-elephant", "easy", "فیل", "An elephant"],
  ["charade-kangaroo", "medium", "کانگورو", "A kangaroo"],
  ["charade-monkey", "easy", "میمون", "A monkey"],
  ["charade-sneeze", "easy", "عطسه کردن", "Sneezing"],
  ["charade-yawn", "easy", "خمیازه کشیدن", "Yawning"],
];

export const rawCharadePrompts = rawEntries.map(([id, difficulty, fa, en]) => ({
  id,
  kind: "charades" as const,
  difficulty,
  prompt: L(fa, en),
  contentVersion: CONTENT_VERSION,
}));

export const charadePrompts = z.array(charadePromptSchema).parse(rawCharadePrompts);
