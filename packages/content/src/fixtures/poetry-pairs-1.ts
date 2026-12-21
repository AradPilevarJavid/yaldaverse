import { buildPair, type PairSeed } from "./poetry-builder";

export const pairSeedsPart1: PairSeed[] = [
  {
    id: "pair-wine-and-love",
    theme: "wine and the path of love",
    authentic:
      "الا یا ایها الساقی ادر کاسا و ناولها\nکه عشق آسان نمود اول ولی افتاد مشکل‌ها",
    generated:
      "باده در جام است و شب با یاد یاران می‌گذشت\nهر که آمد بر سر این سفره بی‌نام می‌گذشت",
    explanationFa:
      "بیت حافظ با یک مصرع عربی آغاز می‌شود و سپس در فارسی، عشق را آسان در آغاز و دشوار در ادامه توصیف می‌کند. بیت رقیب تصویر باده و سفره را ساده‌تر و بدون آن چرخش معنایی می‌آورد.",
    explanationEn:
      "The Hafez verse opens with an Arabic hemistich and then turns in Persian to the idea that love seems easy at first but becomes hard. The competing verse uses wine and company imagery with a simpler structure.",
  },
  {
    id: "pair-shiraz-beloved",
    theme: "the beloved and sacrifice",
    authentic:
      "اگر آن ترک شیرازی به دست آرد دل ما را\nبه خال هندویش بخشم سمرقند و بخارا را",
    generated:
      "ای که نامت بر لبم چون زمزمه‌ای جاری است\nجان من در راه چشمان تو بی‌چاره‌ای است",
    explanationFa:
      "بیت حافظ با ذکر دو شهر و یک جزئیات مشخص (خال هندو) سخاوت عاشق را می‌سازد. بیت رقیب بیشتر بر تکرار عاشقانهٔ نام و چشم تکیه دارد و آن جزئیات مکانی را ندارد.",
    explanationEn:
      "The Hafez verse names two cities and a specific detail, the Indian mole, to show the lover's devotion. The competing verse relies on familiar romantic repetition about a name and eyes, without that concrete detail.",
  },
  {
    id: "pair-angels-tavern",
    theme: "night vision and creation",
    authentic: "دوش دیدم که ملائک در میخانه زدند\nگل آدم بسرشتند و به پیمانه زدند",
    generated:
      "شب درون خانه‌ام مهمان شد از باغ بهشت\nهر چه بود از روشنی در جام و پیمانه سرشت",
    explanationFa:
      "در بیت حافظ عناصر آسمانی (ملائک، گل آدم) با تصویر میخانه در یک روایت پیوند می‌خورند. بیت رقیب تصویر بهشت و شب را می‌آورد، اما آن پیوند غیرمنتظره میان فرشتگان و میخانه را ندارد.",
    explanationEn:
      "The Hafez verse joins heavenly images (angels, the clay of Adam) with the tavern in one scene. The competing verse brings in paradise and night, but not that unexpected link between angels and the tavern.",
  },
  {
    id: "pair-yusuf-hope",
    theme: "hope and return",
    authentic:
      "یوسف گمگشته بازآید به کنعان غم مخور\nکلبه احزان شود روزی گلستان غم مخور",
    generated:
      "در دل ظلمت فروغ صبح خواهد شد پدید\nپس چرا با غم بسوزی جان خود را ای امید",
    explanationFa:
      "بیت حافظ با یادکردن داستان یوسف و کنعان و تکرار «غم مخور» امید را در قالب روایتی دینی و ادبی می‌آورد. بیت رقیب همان امید را با تصویر صبح و دل ظلمانی مستقیم‌تر بیان می‌کند.",
    explanationEn:
      "The Hafez verse draws on the story of Yusuf and Canaan and repeats a refrain of comfort to build hope. The competing verse states hope more directly with morning light and a dark heart.",
  },
  {
    id: "pair-loneliness-longing",
    theme: "loneliness and longing",
    authentic:
      "سینه مالامال درد است ای دریغا مرهمی\nدل ز تنهایی به جان آمد خدا را همدمی",
    generated:
      "شب دراز است و دلم در حسرت لبخند توست\nهر ستاره در آسمان زنده به پیوند توست",
    explanationFa:
      "بیت حافظ با واژه‌های کهن‌تر (دریغا، همدمی) و موازنه میان درد و مرهم، تنهایی را در قالب دعا بیان می‌کند. بیت رقیب تصویر ستاره و لبخند را به کار می‌برد و لحنش به ترانه‌های امروزی نزدیک‌تر است.",
    explanationEn:
      "The Hafez verse uses older vocabulary and balances pain against a remedy to turn loneliness into a plea. The competing verse uses stars and a smile with a tone closer to modern song lyrics.",
  },
  {
    id: "pair-right-path",
    theme: "piety and the tavern",
    authentic: "صلاح کار کجا و من خراب کجا\nببین تفاوت ره از کجاست تا به کجا",
    generated:
      "به راه صومعه رفتم که توبه‌ای بکنم\nنسیم باغ تو آورد و کرد بی‌سرم",
    explanationFa:
      "حافظ با پرسش و تکرار «کجا» فاصله میان زهد ظاهری و حال خراب خود را نشان می‌دهد. بیت رقیب یک ماجرای سادهٔ رفتن به صومعه و بازگشتن را تعریف می‌کند و آن پرسش‌گری را ندارد.",
    explanationEn:
      "Hafez shows the gap between outward piety and his own state through a question and the repeated 'where'. The competing verse tells a simple story of going to the monastery and turning back, without that questioning tension.",
  },
  {
    id: "pair-heart-in-hands",
    theme: "the heart slipping away",
    authentic:
      "دل می‌رود ز دستم صاحبدلان خدا را\nدردا که راز پنهان خواهد شد آشکارا",
    generated:
      "دلم ز دست تو رفت و کسی خبر نشنید\nمگر نسیم سحرگاه که از درت گذرد",
    explanationFa:
      "بیت حافظ هم ناله‌ای به «صاحبدلان» دارد و هم بیم از آشکار شدن راز را بیان می‌کند. بیت رقیب فقط از رفتن دل و بی‌خبری دیگران می‌گوید و کشمکش میان پنهان و آشکار را ندارد.",
    explanationEn:
      "The Hafez verse both calls out to 'the wise-hearted' and expresses fear that a hidden secret will be revealed. The competing verse only tells of a heart leaving unannounced, without that tension between hidden and revealed.",
  },
  {
    id: "pair-disheveled-beloved",
    theme: "the disheveled beloved",
    authentic:
      "زلف آشفته و خوی کرده و خندان لب و مست\nپیرهن چاک و غزل‌خوان و صراحی در دست",
    generated:
      "زلفت اگر چه پریشان و بی‌قرار بود\nهزار دل به سر یک خم کمند آورد",
    explanationFa:
      "حافظ در یک بیت چند تصویر پشت‌سرهم می‌آورد و با «و» آن‌ها را چون نقاشی متحرک پیوند می‌دهد. بیت رقیب رابطهٔ علت و معلولی ساده‌تری میان زلف و دل‌ها می‌سازد.",
    explanationEn:
      "Hafez chains several images in one verse and links them with 'and' like a moving picture. The competing verse builds a simpler cause-and-effect link between the hair and captured hearts.",
  },
  {
    id: "pair-seeking-refuge",
    theme: "seeking refuge",
    authentic:
      "ما بدین در نه پی حشمت و جاه آمده‌ایم\nاز بد حادثه این جا به پناه آمده‌ایم",
    generated:
      "به کوی دوست پناه آوریدم از غم خویش\nدر این پناه کسی را نماند غم کم و بیش",
    explanationFa:
      "بیت حافظ با نفی هدف دنیوی («نه پی حشمت و جاه») آغاز می‌شود و سپس پناه‌جویی را دلیل می‌آورد. بیت رقیب همان پناه‌جویی را به‌شکل مستقیم و بدون آن نفی آغازین بیان می‌کند.",
    explanationEn:
      "The Hafez verse first denies worldly ambition and then gives refuge-seeking as the reason. The competing verse states the same refuge-seeking directly, without that opening denial.",
  },
  {
    id: "pair-shiraz-spring",
    theme: "the beauty of Shiraz",
    authentic: "خوشا شیراز و وضع بی‌مثالش\nخداوندا نگه دار از زوالش",
    generated:
      "دلم به باغ و بهاران این دیار خوش است\nنسیم یاس و گلش هر دم از بهار خوش است",
    explanationFa:
      "حافظ ابتدا شیراز را می‌ستاید و سپس در قالب دعا از خدا می‌خواهد آن را از زوال نگاه دارد. بیت رقیب فقط از خوشی باغ و بهار می‌گوید و آن چرخش به دعا را ندارد.",
    explanationEn:
      "Hafez first praises Shiraz and then turns to prayer, asking God to keep it from decline. The competing verse only describes the pleasure of gardens and spring, without that turn to prayer.",
  },
];

export const pairsPart1 = pairSeedsPart1.map(buildPair);
