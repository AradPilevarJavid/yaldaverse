import { personaQuizSchema } from "../schemas";

const CONTENT_VERSION = "1.0.0-draft";
const L = (fa: string, en: string) => ({ fa, en });

export const personaQuiz = personaQuizSchema.parse({
  contentVersion: CONTENT_VERSION,
  personas: [
    {
      id: "midnight-philosopher",
      title: L("فیلسوف نیمه‌شب", "The Midnight Philosopher"),
      description: L(
        "تو همان کسی هستی که وسط خندهٔ جمع، ناگهان می‌پرسد: «به نظر شما معنای یلدا چیست؟» برای تو هر انار یک استعاره است و هر سکوت یک فرصت.",
        "You are the one who, in the middle of laughter, suddenly asks: 'What does Yalda really mean?' Every pomegranate is a metaphor to you, and every silence is an opportunity.",
      ),
      role: L("داور فلسفی و مفسر قوانین بازی", "The philosophical referee and rule interpreter"),
      traits: [
        L("عمیق‌اندیش", "Deep thinker"),
        L("کنجکاو", "Curious"),
        L("کمی خواب‌آلود", "A little sleepy"),
      ],
      emblem: "🌙",
    },
    {
      id: "pomegranate-professional",
      title: L("استاد دانه‌کردن انار", "The Pomegranate Professional"),
      description: L(
        "دست‌های تو هنر دانه‌کردن انار را بلد است: نه یک دانه هدر می‌رود، نه یک قطره روی میز می‌ریزد. نظم سفرهٔ یلدا زیر نظر تو کامل می‌شود.",
        "Your hands know the art of seeding a pomegranate: not one seed wasted, not one drop on the table. The Yalda table reaches perfection under your watch.",
      ),
      role: L("مسئول سفره و حساب‌دار امتیازها", "Table keeper and score accountant"),
      traits: [
        L("منظم", "Organized"),
        L("صبور", "Patient"),
        L("اهل جزئیات", "Detail-oriented"),
      ],
      emblem: "🍎",
    },
    {
      id: "family-tech-support",
      title: L("پشتیبان فنی فامیل", "The Family Tech Support"),
      description: L(
        "هر مهمانی که وای‌فای قطع شود، همه به تو نگاه می‌کنند. تو بدون اینکه سؤال کنند، گوشی‌ها را ردیف می‌کنی و اسپیکر را به کار می‌اندازی.",
        "Whenever the Wi-Fi drops at a gathering, everyone looks at you. Before anyone asks, you line up the phones and get the speaker working.",
      ),
      role: L("مدیر فنی شب یلدا", "The Yalda tech manager"),
      traits: [
        L("حلال‌مشکل", "Problem-solver"),
        L("آرام زیر فشار", "Calm under pressure"),
        L("کمی همیشه‌بی‌خواب", "A bit sleep-deprived"),
      ],
      emblem: "🔧",
    },
    {
      id: "yalda-storyteller",
      title: L("قصه‌گوی شب یلدا", "The Yalda Storyteller"),
      description: L(
        "وقتی تو شروع به تعریف کردن می‌کنی، همه گوش می‌دهند و کسی به ساعت نگاه نمی‌کند. قصه‌هایت از انار شروع می‌شوند و معمولاً جایی غیرمنتظره تمام می‌شوند.",
        "When you start telling a story, everyone listens and no one checks the clock. Your tales start with pomegranates and usually end somewhere unexpected.",
      ),
      role: L("راوی و شاعر جمع", "The narrator and poet of the group"),
      traits: [
        L("خوش‌بیان", "Eloquent"),
        L("خلاق", "Creative"),
        L("گرم‌رو", "Warm"),
      ],
      emblem: "📖",
    },
    {
      id: "night-owl",
      title: L("شب‌زنده‌دار", "The Night Owl"),
      description: L(
        "برای تو یلدا فقط تا نیمه‌شب نیست؛ تازه ساعت دو بامداد است که مرحلهٔ دوم دورهمی شروع می‌شود. چای داغ و آجیل، سوخت پرواز تو تا طلوع‌اند.",
        "For you Yalda does not end at midnight; the second shift of the gathering begins at two in the morning. Hot tea and nuts are your fuel until sunrise.",
      ),
      role: L("نگهبان آتش و چای تا صبح", "Keeper of the fire and tea until dawn"),
      traits: [
        L("پرانرژی در شب", "Energized at night"),
        L("مقاوم", "Resilient"),
        L("عاشق ستاره‌ها", "Stargazer"),
      ],
      emblem: "🦉",
    },
    {
      id: "watermelon-strategist",
      title: L("استراتژیست هندوانه", "The Watermelon Strategist"),
      description: L(
        "تو قبل از رسیدن مهمان‌ها می‌دانی کدام هندوانه شیرین‌تر است. قاچ‌ها را طوری تقسیم می‌کنی که همه فکر کنند بهترین تکه نصیبشان شده.",
        "Before the guests arrive, you already know which watermelon is sweeter. You cut the slices so everyone believes they got the best piece.",
      ),
      role: L("رئیس کمیتهٔ انتخاب هندوانه", "Head of the watermelon selection committee"),
      traits: [
        L("زیرک", "Clever"),
        L("مدیر", "Strategic"),
        L("خوش‌اشتها", "Good appetite"),
      ],
      emblem: "🍉",
    },
  ],
  questions: [
    {
      id: "q-gathering-role",
      prompt: L("شب یلدا کجای دورهمی را انتخاب می‌کنی؟", "Where do you settle at a Yalda gathering?"),
      options: [
        { id: "quiet", text: L("گوشه‌ای ساکت، یک کتاب و چند بیت شعر", "A quiet corner, a book, and a few verses"), weights: { "midnight-philosopher": 3, "night-owl": 1 } },
        { id: "pomegranate", text: L("پشت میز انار و میوه", "Behind the pomegranate and fruit table"), weights: { "pomegranate-professional": 3, "watermelon-strategist": 1 } },
        { id: "devices", text: L("کنار گوشی‌ها و اسپیکر", "Next to the phones and the speaker"), weights: { "family-tech-support": 3, "yalda-storyteller": 1 } },
        { id: "center", text: L("وسط جمع، در حال تعریف خاطره", "In the middle, telling a story"), weights: { "yalda-storyteller": 3, "family-tech-support": 1 } },
      ],
    },
    {
      id: "q-first-task",
      prompt: L("اولین کاری که با رسیدن مهمان‌ها می‌کنی چیست؟", "What is the first thing you do when guests arrive?"),
      options: [
        { id: "watermelon", text: L("امتحان کردن هندوانه‌ها", "Inspecting the watermelons"), weights: { "watermelon-strategist": 3, "pomegranate-professional": 1 } },
        { id: "playlist", text: L("راه‌اندازی موسیقی و وای‌فای", "Setting up music and Wi-Fi"), weights: { "family-tech-support": 3, "night-owl": 1 } },
        { id: "candles", text: L("روشن کردن شمع و کم کردن چراغ‌ها", "Lighting candles and dimming the lights"), weights: { "midnight-philosopher": 3, "yalda-storyteller": 1 } },
        { id: "fal", text: L("باز کردن دفتر حافظ", "Opening the book of Hafez"), weights: { "yalda-storyteller": 3, "midnight-philosopher": 1 } },
      ],
    },
    {
      id: "q-favorite-treat",
      prompt: L("کدام خوراکی یلدا را بیشتر دوست داری؟", "Which Yalda treat do you love most?"),
      options: [
        { id: "seeds", text: L("انار، با حوصله و دانه‌دانه", "Pomegranate, seeded patiently"), weights: { "pomegranate-professional": 3 } },
        { id: "slice", text: L("قاچ بزرگ هندوانه، وسط شب", "A big slice of watermelon, late at night"), weights: { "watermelon-strategist": 3, "night-owl": 1 } },
        { id: "tea", text: L("آجیل و چای داغ تا صبح", "Nuts and hot tea until morning"), weights: { "night-owl": 3 } },
        { id: "anything", text: L("هر چیزی که بچه‌ها نریزند!", "Anything the kids do not spill!"), weights: { "family-tech-support": 3 } },
      ],
    },
    {
      id: "q-two-am",
      prompt: L("ساعت دو بامداد شب یلدا چه می‌کنی؟", "What are you doing at 2 a.m. on Yalda night?"),
      options: [
        { id: "meaning", text: L("دارم به معنای زندگی فکر می‌کنم", "Thinking about the meaning of life"), weights: { "midnight-philosopher": 3, "night-owl": 1 } },
        { id: "round-two", text: L("تازه دور دوم بازی را شروع کرده‌ام", "Starting a second round of games"), weights: { "night-owl": 3, "watermelon-strategist": 1 } },
        { id: "wifi", text: L("در حال حل مشکل اینترنت هستم", "Fixing someone's internet"), weights: { "family-tech-support": 3, "pomegranate-professional": 1 } },
        { id: "kitchen", text: L("در آشپزخانه دنبال قاچ هندوانه‌ام", "Hunting for another watermelon slice"), weights: { "watermelon-strategist": 3, "night-owl": 1 } },
      ],
    },
    {
      id: "q-broken-phone",
      prompt: L("دوستت می‌گوید: «گوشیم کار نمی‌کند!» واکنش تو چیست؟", "A friend says: 'My phone stopped working!' What do you do?"),
      options: [
        { id: "fix", text: L("بی‌حرف گوشی را می‌گیرم و درستش می‌کنم", "Silently take the phone and fix it"), weights: { "family-tech-support": 3, "pomegranate-professional": 1 } },
        { id: "philosophy", text: L("می‌گویم شاید گوشی هم به تأمل نیاز دارد", "Suggest the phone may need quiet reflection"), weights: { "midnight-philosopher": 3 } },
        { id: "story", text: L("قصه‌ای تعریف می‌کنم تا یادش برود", "Tell a story so they forget about it"), weights: { "yalda-storyteller": 3, "family-tech-support": 1 } },
        { id: "slice", text: L("یک قاچ هندوانه تعارفش می‌کنم", "Offer them a slice of watermelon"), weights: { "watermelon-strategist": 3, "yalda-storyteller": 1 } },
      ],
    },
    {
      id: "q-game-role",
      prompt: L("در بازی‌های دورهمی چه نقشی می‌گیری؟", "What role do you take in party games?"),
      options: [
        { id: "rules", text: L("داور فلسفی و مفسر قوانین", "The philosophical referee and rule interpreter"), weights: { "midnight-philosopher": 3 } },
        { id: "score", text: L("کسی که امتیازها را دقیق می‌شمارد", "The one who counts every point"), weights: { "pomegranate-professional": 3 } },
        { id: "moderator", text: L("کسی که توضیح می‌دهد تقصیر گوشی است", "The one who explains it was the phone's fault"), weights: { "family-tech-support": 3, "night-owl": 1 } },
        { id: "entertainer", text: L("کسی که همه را می‌خنداند", "The one who makes everyone laugh"), weights: { "yalda-storyteller": 3, "watermelon-strategist": 1 } },
      ],
    },
    {
      id: "q-gift",
      prompt: L("بهترین هدیهٔ یلدایی برای تو چیست؟", "What is the best Yalda gift for you?"),
      options: [
        { id: "notebook", text: L("یک دفتر خالی برای نوشتن", "A blank notebook for writing"), weights: { "midnight-philosopher": 3, "yalda-storyteller": 1 } },
        { id: "fruit", text: L("یک سینی انار خوش‌رنگ", "A bright tray of pomegranates"), weights: { "pomegranate-professional": 3, "watermelon-strategist": 1 } },
        { id: "gadget", text: L("یک گجت جدید با دفترچه راهنما", "A new gadget with a manual"), weights: { "family-tech-support": 3 } },
        { id: "stargazing", text: L("یک شب کامل بیداری زیر ستاره‌ها", "A whole night awake under the stars"), weights: { "night-owl": 3 } },
      ],
    },
    {
      id: "q-last-words",
      prompt: L("در پایان شب یلدا، آخرین جمله‌ات چیست؟", "What is your last sentence at the end of Yalda night?"),
      options: [
        { id: "thought", text: L("یلدا فقط یک شب نیست، یک اندیشه است", "Yalda is not just a night, it is an idea"), weights: { "midnight-philosopher": 3, "night-owl": 1 } },
        { id: "seeds", text: L("دانه‌های انار را برای فردا نگه دارید", "Save the pomegranate seeds for tomorrow"), weights: { "pomegranate-professional": 3, "watermelon-strategist": 1 } },
        { id: "support", text: L("هر وقت وای‌فای قطع شد، خبرم کنید", "Call me whenever the Wi-Fi drops"), weights: { "family-tech-support": 3, "pomegranate-professional": 1 } },
        { id: "story", text: L("قصه‌اش را فردا شب ادامه می‌دهم", "I will continue the story tomorrow night"), weights: { "yalda-storyteller": 3, "night-owl": 1 } },
      ],
    },
  ],
});

export const personas = personaQuiz.personas;
export const personaQuestions = personaQuiz.questions;
