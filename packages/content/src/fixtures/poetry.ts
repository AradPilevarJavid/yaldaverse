import { poetryDatasetSchema } from "../schemas";

const CONTENT_VERSION = "1.0.0-draft";
const GENERATED_AT = "2026-12-20T00:00:00.000Z";

const REUSE_NOTES =
  "Poem by Hafez (14th century), public domain. Digital edition and source reference must be verified before public launch.";

export const poetryDataset = poetryDatasetSchema.parse({
  contentVersion: CONTENT_VERSION,
  pairs: [
    {
      id: "pair-wine-and-love",
      theme: "wine and the path of love",
      authentic: {
        text: "الا یا ایها الساقی ادر کاسا و ناولها\nکه عشق آسان نمود اول ولی افتاد مشکل‌ها",
        poet: "Hafez",
        sourceTitle: "Divan-e Hafez",
        sourceReference: "Ghazal opening: الا یا ایها الساقی ادر کاسا و ناولها",
        reuseNotes: REUSE_NOTES,
      },
      generated: {
        text: "باده در جام است و شب با یاد یاران می‌گذشت\nهر که آمد بر سر این سفره بی‌نام می‌گذشت",
        modelId: "draft-llm-2026-12",
        generatedAt: GENERATED_AT,
        promptVersion: "draft-v1",
      },
      explanationFa:
        "بیت حافظ با یک مصرع عربی آغاز می‌شود و در مصرع فارسی، عشق را آسان در آغاز و دشوار در ادامه توصیف می‌کند. بیت رقیب تصویر باده و سفره را ساده‌تر و بدون آن چرخش معنایی می‌آورد.",
      explanationEn:
        "The Hafez verse opens with an Arabic hemistich and then turns in Persian to the idea that love seems easy at first but becomes hard. The competing verse uses wine and company imagery with a simpler structure.",
      contentVersion: CONTENT_VERSION,
    },
    {
      id: "pair-shiraz-beloved",
      theme: "the beloved and sacrifice",
      authentic: {
        text: "اگر آن ترک شیرازی به دست آرد دل ما را\nبه خال هندویش بخشم سمرقند و بخارا را",
        poet: "Hafez",
        sourceTitle: "Divan-e Hafez",
        sourceReference: "Ghazal opening: اگر آن ترک شیرازی به دست آرد دل ما را",
        reuseNotes: REUSE_NOTES,
      },
      generated: {
        text: "ای که نامت بر لبم چون زمزمه‌ای جاری است\nجان من در راه چشمان تو بی‌چاره‌ای است",
        modelId: "draft-llm-2026-12",
        generatedAt: GENERATED_AT,
        promptVersion: "draft-v1",
      },
      explanationFa:
        "بیت حافظ با ذکر دو شهر و یک مکان مشخص (خال هندو) سخاوت عاشق را می‌سازد. بیت رقیب بیشتر بر تکرار عاشقانهٔ نام و چشم تکیه دارد و جزئیات تاریخی و مکانی ندارد.",
      explanationEn:
        "The Hafez verse names two cities and a specific detail, the Indian mole, to show the lover's devotion. The competing verse relies on familiar romantic repetition about a name and eyes, without that concrete detail.",
      contentVersion: CONTENT_VERSION,
    },
    {
      id: "pair-angels-tavern",
      theme: "night vision and creation",
      authentic: {
        text: "دوش دیدم که ملائک در میخانه زدند\nگل آدم بسرشتند و به پیمانه زدند",
        poet: "Hafez",
        sourceTitle: "Divan-e Hafez",
        sourceReference: "Ghazal opening: دوش دیدم که ملائک در میخانه زدند",
        reuseNotes: REUSE_NOTES,
      },
      generated: {
        text: "شب درون خانه‌ام مهمان شد از باغ بهشت\nهر چه بود از روشنی در جام و پیمانه سرشت",
        modelId: "draft-llm-2026-12",
        generatedAt: GENERATED_AT,
        promptVersion: "draft-v1",
      },
      explanationFa:
        "در بیت حافظ عناصر آسمانی (ملائک، گل آدم) با تصویر میخانه در یک روایت پیوند می‌خورند. بیت رقیب تصویر بهشت و شب را می‌آورد، اما آن پیوند غیرمنتظره میان فرشتگان و میخانه را ندارد.",
      explanationEn:
        "The Hafez verse joins heavenly images (angels, the clay of Adam) with the tavern in one scene. The competing verse brings in paradise and night, but not that unexpected link between angels and the tavern.",
      contentVersion: CONTENT_VERSION,
    },
    {
      id: "pair-yusuf-hope",
      theme: "hope and return",
      authentic: {
        text: "یوسف گمگشته بازآید به کنعان غم مخور\nکلبه احزان شود روزی گلستان غم مخور",
        poet: "Hafez",
        sourceTitle: "Divan-e Hafez",
        sourceReference: "Ghazal opening: یوسف گمگشته بازآید به کنعان غم مخور",
        reuseNotes: REUSE_NOTES,
      },
      generated: {
        text: "در دل ظلمت فروغ صبح خواهد شد پدید\nپس چرا با غم بسوزی جان خود را ای امید",
        modelId: "draft-llm-2026-12",
        generatedAt: GENERATED_AT,
        promptVersion: "draft-v1",
      },
      explanationFa:
        "بیت حافظ با یادکردن داستان یوسف و کنعان و تکرار «غم مخور» امید را در قالب روایتی دینی و ادبی می‌آورد. بیت رقیب همان امید را با تصویر صبح و دل ظلمانی و به‌شکلی مستقیم‌تر بیان می‌کند.",
      explanationEn:
        "The Hafez verse draws on the story of Yusuf and Canaan and repeats a refrain of comfort to build hope. The competing verse states hope more directly with morning light and a dark heart.",
      contentVersion: CONTENT_VERSION,
    },
    {
      id: "pair-loneliness-longing",
      theme: "loneliness and longing",
      authentic: {
        text: "سینه مالامال درد است ای دریغا مرهمی\nدل ز تنهایی به جان آمد خدا را همدمی",
        poet: "Hafez",
        sourceTitle: "Divan-e Hafez",
        sourceReference: "Ghazal opening: سینه مالامال درد است ای دریغا مرهمی",
        reuseNotes: REUSE_NOTES,
      },
      generated: {
        text: "شب دراز است و دلم در حسرت لبخند توست\nهر ستاره در آسمان زنده به پیوند توست",
        modelId: "draft-llm-2026-12",
        generatedAt: GENERATED_AT,
        promptVersion: "draft-v1",
      },
      explanationFa:
        "بیت حافظ با واژه‌های کهن‌تر (دریغا، همدمی) و ساخت موازنه‌ای میان درد و مرهم، تنهایی را در قالب دعا بیان می‌کند. بیت رقیب تصویر ستاره و لبخند را به کار می‌برد و لحنش نزدیک‌تر به ترانه‌های امروزی است.",
      explanationEn:
        "The Hafez verse uses older vocabulary and balances pain against a remedy to turn loneliness into a plea. The competing verse uses stars and a smile with a tone closer to modern song lyrics.",
      contentVersion: CONTENT_VERSION,
    },
  ],
});

export const poetryPairs = poetryDataset.pairs;
