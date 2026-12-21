import { falDatasetSchema } from "../schemas";

const CONTENT_VERSION = "1.0.0-draft";
const REUSE_NOTES =
  "Poem by Hafez (14th century), public domain. Draft fixture: digital edition, ghazal number and reuse terms must be verified before public launch.";

type Seed = readonly [id: string, text: string, interpretationFa: string, interpretationEn: string];

const seeds: Seed[] = [
  ["fal-wine-and-love",
    "الا یا ایها الساقی ادر کاسا و ناولها\nکه عشق آسان نمود اول ولی افتاد مشکل‌ها",
    "این غزل با دعوت به شادمانی و باده آغاز می‌شود، اما بلافاصله یادآوری می‌کند که راه عشق در آغاز هموار به نظر می‌رسد و سپس دشوار می‌شود. خوانشی بازتابی برای وقتی است که آغازهای آسان، ادامه‌ای پرچالش داشته‌اند.",
    "The ghazal opens with an invitation to joy and wine, then quickly reminds us that the path of love looks easy at first and becomes difficult. As a reflection, it speaks to beginnings that turn out to demand patience."],
  ["fal-yusuf-hope",
    "یوسف گمگشته بازآید به کنعان غم مخور\nکلبه احزان شود روزی گلستان غم مخور",
    "یاد داستان یوسف و تکرار «غم مخور» پیامی از امید پس از فراق است. این خوانش، بازتابی است برای روزهای دشوار: پایان شب همیشه به صبح می‌رسد.",
    "Recalling the story of Yusuf and repeating 'do not grieve' carries a message of hope after separation. A reflection for hard days: night does not last forever."],
  ["fal-angels-tavern",
    "دوش دیدم که ملائک در میخانه زدند\nگل آدم بسرشتند و به پیمانه زدند",
    "تصویری رؤیایی که آسمان و زمین، فرشته و میخانه را در یک صحنه جمع می‌کند. این خوانش به دیدن امر مقدس در جاهای غیرمنتظره دعوت می‌کند.",
    "A dreamlike image that puts heaven and earth, angels and tavern, in one scene. It invites us to notice the sacred in unexpected places."],
  ["fal-loneliness",
    "سینه مالامال درد است ای دریغا مرهمی\nدل ز تنهایی به جان آمد خدا را همدمی",
    "بیانی صریح از درد و تنهایی، همراه با درخواست همدم. این خوانش نشان می‌دهد که گفتن درد، خود آغاز مرهم است.",
    "A plain expression of pain and loneliness paired with a plea for company. It reminds us that naming our pain is the first step toward comfort."],
  ["fal-right-path",
    "صلاح کار کجا و من خراب کجا\nببین تفاوت ره از کجاست تا به کجا",
    "پرسشی طنزآمیز درباره فاصله میان حال ما و آنچه درست می‌پنداریم. این خوانش به خودآگاهی و پرهیز از قضاوت شتاب‌زده اشاره دارد.",
    "A wry question about the distance between who we are and what we think is right. It points to self-awareness and to pausing before judgment."],
  ["fal-renewal",
    "بیا تا گل برافشانیم و می در ساغر اندازیم\nفلک را سقف بشکافیم و طرحی نو دراندازیم",
    "دعوتی پرشور به دگرگونی و آغاز تازه. این خوانش برای وقتی است که دل می‌خواهد از تکرار بیرون بیاید و طرحی نو بریزد.",
    "A spirited call to change and a fresh start. A reflection for when the heart wants to break out of routine and try something new."],
  ["fal-seeking-within",
    "سال‌ها دل طلب جام جم از ما می‌کرد\nوان چه خود داشت ز بیگانه تمنا می‌کرد",
    "حافظ از جست‌وجوی طولانی برای چیزی می‌گوید که از آغاز در خود داشتیم. این خوانش به نگاه کردن به درون و ارزش دانستن داشته‌های خود دعوت می‌کند.",
    "Hafez speaks of a long search for something we had within us all along. It invites us to look inward and value what we already carry."],
  ["fal-friends",
    "ما ز یاران چشم یاری داشتیم\nخود غلط بود آنچه می‌پنداشتیم",
    "اعترافی صادقانه درباره انتظار بی‌جا از دیگران. این خوانش به پذیرش واقعیت رابطه‌ها و مهربانی با خود اشاره دارد.",
    "An honest admission about misplaced expectations of others. It points to accepting relationships as they are and being kind to oneself."],
  ["fal-veil",
    "حجاب چهره جان می‌شود غبار تنم\nخوشا دمی که از آن چهره پرده برفکنم",
    "آرزوی کنار زدن غبار روزمرگی برای دیدن جان خویش. این خوانش به فرصت‌های سکوت و خلوت اشاره دارد.",
    "A wish to brush away the dust of daily life and see one's own soul. It points to the value of quiet, reflective moments."],
  ["fal-night-bloom",
    "سحر بلبل حکایت با صبا کرد\nکه عشق روی گل با ما چه‌ها کرد",
    "بلبل، صبا و گل سه شخصیت یک داستان عاشقانه‌اند. این خوانش به شکنندگی و زیبایی دل‌بستگی اشاره دارد.",
    "The nightingale, the morning breeze, and the rose form three figures in one love story. It reflects on the beauty and fragility of attachment."],
  ["fal-sweet-complaint",
    "زان یار دلنوازم شکریست با شکایت\nگر نکته‌دان عشقی بشنو تو این حکایت",
    "شکایت و سپاس در یک نفس جمع شده‌اند. این خوانش به پیچیدگی احساسات در رابطه‌های نزدیک اشاره دارد.",
    "Complaint and gratitude are held in one breath. It reflects the mixed feelings that come with close relationships."],
  ["fal-prayer-distracted",
    "در نمازم خم ابروی تو با یاد آمد\nحالتی رفت که محراب به فریاد آمد",
    "یاد معشوق حتی در لحظه نیایش هم رها نمی‌کند. این خوانش با لبخند به حواس‌پرتی‌های دل اشاره دارد.",
    "The memory of the beloved does not leave even in prayer. It smiles at the way the heart gets distracted."],
  ["fal-heart-in-hands",
    "دل می‌رود ز دستم صاحبدلان خدا را\nدردا که راز پنهان خواهد شد آشکارا",
    "بیم از آشکار شدن رازی که دیگر پنهان نمی‌ماند. این خوانش به صداقت با خود و دیگران اشاره دارد.",
    "The fear that a hidden secret can no longer stay hidden. It points to honesty with ourselves and others."],
  ["fal-shiraz",
    "خوشا شیراز و وضع بی‌مثالش\nخداوندا نگه دار از زوالش",
    "ستایش از زیبایی و دعا برای ماندگاری آن. این خوانش به قدردانی از جاها و آدم‌هایی اشاره دارد که دوستشان داریم.",
    "Praise for beauty joined with a prayer that it lasts. It points to gratitude for the places and people we love."],
  ["fal-origin-of-love",
    "در ازل پرتو حسنت ز تجلی دم زد\nعشق پیدا شد و آتش به همه عالم زد",
    "عشق به‌عنوان نیرویی ازلی و فراگیر تصویر شده است. این خوانش به گرمای عشق در سردترین شب‌ها اشاره دارد.",
    "Love is pictured as a primal, all-embracing force. It reflects on the warmth of love in the coldest nights."],
];

export const falDataset = falDatasetSchema.parse({
  contentVersion: CONTENT_VERSION,
  poems: seeds.map(([id, text, interpretationFa, interpretationEn]) => {
    const firstLine = text.split("\n")[0] ?? text;
    return {
      id,
      poet: "Hafez" as const,
      text,
      sourceTitle: "دیوان حافظ",
      sourceReference: `غزل با مطلع: ${firstLine}`,
      reuseNotes: REUSE_NOTES,
      interpretationFa,
      interpretationEn,
      contentVersion: CONTENT_VERSION,
    };
  }),
});

export const falPoems = falDataset.poems;
