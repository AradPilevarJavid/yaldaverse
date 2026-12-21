import { z } from "zod";
import { wordPromptSchema } from "../schemas";

const CONTENT_VERSION = "1.0.0-draft";
const L = (fa: string, en: string) => ({ fa, en });

type Difficulty = "easy" | "medium" | "hard";
type Entry = readonly [id: string, difficulty: string, fa: string, en: string, forbiddenFa: string, forbiddenEn: string];

function word(
  [id, difficulty, fa, en, forbiddenFa, forbiddenEn]: Entry,
) {
  const faWords = forbiddenFa.split("|");
  const enWords = forbiddenEn.split("|");
  if (faWords.length !== enWords.length) {
    throw new Error(`Word ${id}: forbidden word lists must match.`);
  }
  return {
    id,
    kind: "word" as const,
    difficulty: difficulty as Difficulty,
    target: L(fa, en),
    forbidden: faWords.map((wordFa, index) => L(wordFa, enWords[index] ?? wordFa)),
    contentVersion: CONTENT_VERSION,
  };
}

const rawEntries: Entry[] = [
  ["word-pomegranate", "easy", "انار", "Pomegranate", "دانه|سرخ|یلدا|میوه", "Seed|Red|Yalda|Fruit"],
  ["word-watermelon", "easy", "هندوانه", "Watermelon", "تابستان|سرخ|سبز|میوه", "Summer|Red|Green|Fruit"],
  ["word-hafez", "easy", "حافظ", "Hafez", "شعر|غزل|شیراز|فال", "Poem|Ghazal|Shiraz|Fal"],
  ["word-yalda", "easy", "یلدا", "Yalda", "بلند|شب|زمستان|چله", "Long|Night|Winter|Cheleh"],
  ["word-fal", "easy", "فال", "Fal", "دیوان|حافظ|بخت|کتاب", "Divan|Hafez|Fortune|Book"],
  ["word-snow", "easy", "برف", "Snow", "سفید|زمستان|سرما|آسمان", "White|Winter|Cold|Sky"],
  ["word-moon", "easy", "ماه", "Moon", "شب|آسمان|روشن|کامل", "Night|Sky|Bright|Full"],
  ["word-star", "easy", "ستاره", "Star", "آسمان|شب|نور|چشمک", "Sky|Night|Light|Twinkle"],
  ["word-candle", "easy", "شمع", "Candle", "نور|آتش|موم|یلدا", "Light|Fire|Wax|Yalda"],
  ["word-book", "easy", "کتاب", "Book", "صفحه|خواندن|قصه|متن", "Page|Read|Story|Text"],
  ["word-tea", "easy", "چای", "Tea", "داغ|قوری|استکان|نوشیدنی", "Hot|Teapot|Glass|Drink"],
  ["word-winter", "easy", "زمستان", "Winter", "سرد|برف|فصل|یلدا", "Cold|Snow|Season|Yalda"],
  ["word-garden", "medium", "باغ", "Garden", "درخت|گل|میوه|سبز", "Tree|Flower|Fruit|Green"],
  ["word-shiraz", "medium", "شیراز", "Shiraz", "حافظ|شهر|فارس|باغ", "Hafez|City|Fars|Garden"],
  ["word-shahnameh", "medium", "شاهنامه", "Shahnameh", "فردوسی|حماسه|پادشاه|رستم", "Ferdowsi|Epic|King|Rostam"],
  ["word-mirror", "easy", "آینه", "Mirror", "تصویر|شیشه|بازتاب|صورت", "Image|Glass|Reflection|Face"],
  ["word-key", "easy", "کلید", "Key", "در|قفل|باز|دندان", "Door|Lock|Open|Tooth"],
  ["word-umbrella", "easy", "چتر", "Umbrella", "باران|باز|دسته|خیس", "Rain|Open|Handle|Wet"],
  ["word-fire", "easy", "آتش", "Fire", "گرم|سوزاندن|شعله|قرمز", "Hot|Burn|Flame|Red"],
  ["word-tree", "easy", "درخت", "Tree", "برگ|تنه|ریشه|جنگل", "Leaf|Trunk|Root|Forest"],
  ["word-mountain", "easy", "کوه", "Mountain", "بلند|قله|سنگ|برف", "Tall|Peak|Rock|Snow"],
  ["word-sea", "easy", "دریا", "Sea", "آب|موج|ماهی|شور", "Water|Wave|Fish|Salty"],
  ["word-rain", "easy", "باران", "Rain", "چتر|آسمان|خیس|قطره", "Umbrella|Sky|Wet|Drop"],
  ["word-cloud", "easy", "ابر", "Cloud", "آسمان|باران|سفید|خاکستری", "Sky|Rain|White|Grey"],
  ["word-wind", "medium", "باد", "Wind", "هوا|وزیدن|خنک|طوفان", "Air|Blow|Cool|Storm"],
  ["word-morning", "medium", "صبح", "Morning", "خورشید|بیدار|طلوع|روز", "Sun|Awake|Sunrise|Day"],
  ["word-evening", "medium", "غروب", "Sunset", "خورشید|نارنجی|آسمان|پایان", "Sun|Orange|Sky|End"],
  ["word-family", "medium", "خانواده", "Family", "مادر|پدر|یلدا|دورهمی", "Mother|Father|Yalda|Gathering"],
  ["word-friends", "medium", "دوستان", "Friends", "رفیق|همراه|بازی|خنده", "Buddy|Companion|Game|Laughter"],
  ["word-story", "medium", "قصه", "Story", "گفتن|شب|کتاب|مادربزرگ", "Tell|Night|Book|Grandmother"],
  ["word-laughter", "medium", "خنده", "Laughter", "شادی|لبخند|بلند|مزه", "Joy|Smile|Loud|Funny"],
  ["word-memory", "medium", "خاطره", "Memory", "یاد|گذشته|ذهن|فراموش", "Remembrance|Past|Mind|Forget"],
  ["word-pomegranate-seeds", "hard", "دانه‌کردن انار", "Seeding a pomegranate", "میوه|پوست|سرخ|یلدا", "Fruit|Peel|Red|Yalda"],
  ["word-wish", "medium", "آرزو", "Wish", "دل|خواستن|ستاره|برآورده", "Heart|Want|Star|Come true"],
  ["word-fortune", "medium", "بخت", "Fortune", "شانس|قسمت|فال|سرنوشت", "Luck|Fate|Fal|Destiny"],
  ["word-poem", "easy", "شعر", "Poem", "بیت|قافیه|شاعر|خواندن", "Verse|Rhyme|Poet|Read"],
  ["word-storyteller", "medium", "قصه‌گو", "Storyteller", "حکایت|روایت|شنونده|شب", "Tale|Narrate|Listener|Night"],
  ["word-chess", "easy", "شطرنج", "Chess", "مهره|تخته|شاه|حرکت", "Piece|Board|King|Move"],
  ["word-backgammon", "medium", "نرد", "Backgammon", "تاس|تخته|مهره|بازی", "Dice|Board|Piece|Game"],
  ["word-saffron", "medium", "زعفران", "Saffron", "زرد|ادویه|برنج|گران", "Yellow|Spice|Rice|Expensive"],
  ["word-pistachio", "easy", "پسته", "Pistachio", "سبز|آجیل|مغز|پوسته", "Green|Nuts|Kernel|Shell"],
];

export const rawWordPrompts = rawEntries.map(word);
export const wordPrompts = z.array(wordPromptSchema).parse(rawWordPrompts);
