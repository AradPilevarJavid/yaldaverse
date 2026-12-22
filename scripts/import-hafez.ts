/** Import a pinned Ganjoor checkout (or downloaded subset) without network access. */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { falDatasetSchema, normalizeText } from "../packages/content/src/schemas.ts";

const revision = "f912d73a1acbf646a8638fffe21c9bbc75806102";
const inputSha256 = "d22474c921ceca533e639846334344687af40f85746e431347d540f0bc48d437";
const version = "2.0.0-draft";
const directory = process.argv[2];
if (!directory) throw new Error("Usage: npm run import:hafez -- <pinned Ganjoor checkout>");
const categoryPath = join(directory, "poets/hafez/ghazal");
const hash = createHash("sha256");
const read = (filename: string): unknown => {
  const bytes = readFileSync(join(categoryPath, filename));
  hash.update(bytes);
  return JSON.parse(bytes.toString("utf8"));
};
const entrySchema = z.object({ Id: z.number().int().positive(), Title: z.string(), FullUrl: z.string() });
const category = z.object({
  Id: z.literal(24),
  PoetId: z.literal(2),
  FullUrl: z.literal("/hafez/ghazal"),
  Poems: z.array(entrySchema).length(495),
}).parse(read("_cat.json"));
const poemSchema = entrySchema.extend({
  CatId: z.literal(24),
  Verses: z.array(z.object({
    VOrder: z.number().int().positive(),
    Position: z.enum(["Right", "Left"]),
    Text: z.string().min(1),
  })).min(4),
});

// AI-authored bilingual reflective prompts, selected by motifs in the whole ghazal.
// These are draft thematic readings, not translations or scholarly commentary.
const themes = [
  ["غم مخور|امید|بشارت|مژده", "شعر از امکان امید در دل دشواری‌ها می‌گوید. به چیزی فکر کن که هنوز می‌تواند تغییر کند، حتی اگر نتیجه در اختیار تو نباشد.", "The poem invites hope amid difficulty. Consider what might still change, even when the outcome lies beyond your control."],
  ["صبر|شکیب|انتظار|فراق", "دوری و انتظار در این غزل فرصتی برای تأمل‌اند. ببین کجا شکیبایی می‌تواند به تو کمک کند تا با آرامش بیشتری تصمیم بگیری.", "Distance and waiting invite reflection. Consider where patience might help you make a calmer decision."],
  ["ریا|زاهد|واعظ|محتسب", "تقابل ظاهر و باطن دعوتی به صداقت است. به ارزش‌هایی فکر کن که حتی دور از نگاه دیگران برایت اهمیت دارند.", "The tension between appearances and inner life invites honesty. Reflect on the values that matter to you even when nobody is watching."],
  ["ساقی|میخانه|جام|باده|شراب", "تصویر باده و مجلس یادآور آزادی دل و گذرا بودن لحظه‌هاست. چه چیزی می‌تواند به زندگی امروزت گشایش و نشاط ببخشد؟", "Images of wine and gathering suggest freedom of spirit and fleeting moments. What might bring openness and joy to your life today?"],
  ["صبا|نسیم|پیام|خبر", "باد و پیام در شعر نشانهٔ پیوند با دوردست‌ها هستند. به رابطه‌ای فکر کن که یک گفت‌وگوی صادقانه می‌تواند آن را تازه کند.", "The breeze and messages suggest connection across distance. Think of a relationship that an honest conversation might renew."],
  ["گل|بلبل|بهار|باغ|چمن", "تصویرهای باغ و گل یادآور زیبایی و ناپایداری‌اند. لحظه‌ای برای دیدن و قدر دانستن آنچه اکنون در دسترس توست وقت بگذار.", "Garden imagery evokes beauty and impermanence. Take a moment to notice and appreciate what is within reach today."],
  ["زلف|رخ|چشم|لب|ابرو", "زیبایی معشوق در شعر هم کشش دارد و هم راز. تأمل کن که دلبستگی‌هایت چه چیزهایی دربارهٔ خواسته‌های درونت آشکار می‌کنند.", "The beloved's beauty carries both attraction and mystery. Reflect on what your attachments reveal about your own desires."],
  ["راز|نهان|پنهان|پرده", "شعر به رازهای دل و مرز میان آشکار و نهان نزدیک می‌شود. به آنچه برای گفتنش یا نگه داشتنش نیاز به زمان داری فکر کن.", "The poem approaches the heart's secrets and the boundary between the hidden and the revealed. Consider what you need time to share or keep private."],
  ["درد|غم|اشک|گریه|خون دل", "اندوه در شعر مجالی برای شناخت احساسات است. به خود فرصت بده تا آنچه آزارت می‌دهد را با مهربانی و صداقت ببینی.", "Sorrow gives space to recognize feelings. Give yourself time to face what hurts with kindness and honesty."],
  ["وفا|جفا|یار|دوست", "پیوند با یار و مسئلهٔ وفاداری جای تأمل دارد. از خود بپرس چه انتظاری از یک رابطه داری و چگونه می‌توانی آن را بیان کنی.", "Companionship and loyalty invite reflection. Ask yourself what you need from a relationship and how you might express it."],
  ["فلک|چرخ|روزگار|جهان|زمان", "شعر یادآور دگرگونی روزگار است. انرژی خود را به کاری اختصاص بده که امروز در اختیار توست.", "The poem evokes the changing course of life. Give your energy to something within your power today."],
  ["دعا|خدا|نیاز|لطف|رحمت", "نیاز و دعا در شعر مجال توجه به فروتنی و امید است. به چیزی فکر کن که می‌توانی برای آن کمک بخواهی یا سپاسگزار باشی.", "Prayer and longing invite humility and hope. Consider something for which you can seek help or feel gratitude."],
  ["عقل|خرد|دانش|علم", "شعر مجال گفت‌وگوی عقل و دل را فراهم می‌کند. ببین تجربه و احساس هر یک چه چیزی به تصمیم پیش رویت می‌افزایند.", "The poem makes room for a conversation between reason and feeling. Consider what experience and emotion each contribute to your decision."],
  ["سفر|راه|منزل|کاروان|ره", "تصویر راه و سفر یادآور دشواری و امکان حرکت است. به گام کوچکی فکر کن که می‌توانی در مسیر دلخواهت برداری.", "Journey imagery recalls both difficulty and the possibility of movement. Consider a small step toward the direction you value."],
  ["عشق|دل|جان|شوق", "زبان عشق و دل دعوتی به شناخت خواسته‌هاست. به چیزی فکر کن که برای تو معنا دارد و می‌خواهی با آگاهی بیشتری به آن توجه کنی.", "The language of love invites you to understand your desires. Consider what gives your life meaning and deserves more conscious attention."],
] as const;

function interpretation(text: string) {
  const normalized = normalizeText(text);
  const ranked = themes.map(([pattern, fa, en]) => ({
    fa, en, score: [...normalized.matchAll(new RegExp(pattern, "g"))].length,
  })).sort((a, b) => b.score - a.score);
  const [best, second] = ranked;
  if (best && best.score > 0) {
    // Pair the most prominent motif with a second, independent reflection.
    if (second && second.score > 0) {
      return {
        fa: `${best.fa} ${second.fa.split(". ").at(-1)}`,
        en: `${best.en} ${second.en.split(". ").at(-1)}`,
      };
    }
    return best;
  }
  return {
    fa: "درنگی در تصویرها و احساسات این غزل کن. کدام بخش شعر تو را به اندیشیدن دربارهٔ نیتت دعوت می‌کند؟",
    en: "Pause over the images and feelings in this ghazal. Which part invites you to reflect on your intention?",
  };
}

const poems = category.Poems.map((entry, index) => {
  const number = index + 1;
  const path = `/hafez/ghazal/sh${number}`;
  if (entry.FullUrl !== path) throw new Error(`Unexpected ghazal index: ${entry.FullUrl}`);
  const poem = poemSchema.parse(read(`sh${number}.json`));
  if (poem.Id !== entry.Id || poem.FullUrl !== path || poem.Title !== entry.Title) {
    throw new Error(`Ghazal metadata mismatch: ${number}`);
  }
  const verses = [...poem.Verses].sort((a, b) => a.VOrder - b.VOrder);
  if (verses.length % 2 || verses.some((verse, i) =>
    verse.VOrder !== i + 1 || verse.Position !== (i % 2 === 0 ? "Right" : "Left") ||
    !verse.Text.trim()
  )) throw new Error(`Incomplete or unexpected verse sequence: ${number}`);
  const text = verses.map((verse) => verse.Text.replace(/\r?\n/g, " ")).join("\n");
  const reading = interpretation(text);
  return {
    id: `ganjoor-${poem.Id}`,
    ganjoorId: poem.Id,
    ghazalNumber: number,
    poet: "Hafez",
    text,
    sourceTitle: "دیوان حافظ",
    sourceReference: poem.Title,
    sourceUrl: `https://ganjoor.net${path}`,
    reuseNotes: "Ganjoor (گنجور), CC BY-NC-SA 4.0; underlying Hafez poetry is public domain.",
    interpretationFa: reading.fa,
    interpretationEn: reading.en,
    interpretationStatus: "ai-generated-unreviewed",
    contentVersion: version,
  };
});

if (hash.digest("hex") !== inputSha256) {
  throw new Error("Ganjoor inputs do not match the pinned revision.");
}

const dataset = falDatasetSchema.parse({
  contentVersion: version,
  provenance: {
    repository: "https://github.com/ganjoor/ganjoor-data",
    revision,
    inputSha256,
    license: "CC-BY-NC-SA-4.0",
    attribution: "Ganjoor (گنجور)",
  },
  poems,
});
writeFileSync(new URL("../packages/content/src/fixtures/hafez-ghazals.v1.json", import.meta.url), JSON.stringify(dataset, null, 2) + "\n");
console.log(`Imported ${dataset.poems.length} ghazals from ${revision}`);
