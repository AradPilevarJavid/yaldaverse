import { buildPair, type PairSeed } from "./poetry-builder";

export const pairSeedsPart2: PairSeed[] = [
  {
    id: "pair-renewal",
    theme: "a new beginning",
    authentic:
      "بیا تا گل برافشانیم و می در ساغر اندازیم\nفلک را سقف بشکافیم و طرحی نو دراندازیم",
    generated:
      "بیا که غنچهٔ امید باز خواهد شد\nدل شکسته به دیدار یار باز خواهد شد",
    explanationFa:
      "حافظ با فعل‌های جمع و پرانرژی («برافشانیم»، «بشکافیم»، «دراندازیم») دعوتی به دگرگونی و نوآوری می‌کند. بیت رقیب همان امید را با تکرار «باز خواهد شد» و تصویری آرام‌تر بیان می‌کند.",
    explanationEn:
      "Hafez calls for change and renewal with energetic plural verbs. The competing verse expresses hope more quietly through repetition of 'will return'.",
  },
  {
    id: "pair-dawn-after-separation",
    theme: "the end of separation",
    authentic:
      "روز هجران و شب فرقت یار آخر شد\nزدم این فال و گذشت اختر و کار آخر شد",
    generated:
      "سحر شد و شب غم رفت و روزگار آمد\nز راه دور بهار و امید یار آمد",
    explanationFa:
      "بیت حافظ پایان شب فراق را با تصویر فال و اختر پیوند می‌دهد و «آخر شد» را متوازن تکرار می‌کند. بیت رقیب فقط آمدن صبح و بهار را خبر می‌دهد.",
    explanationEn:
      "The Hafez verse links the end of separation to taking a fal and the turning stars, repeating 'it ended' in balance. The competing verse only announces morning and spring.",
  },
  {
    id: "pair-dawn-rescue",
    theme: "relief at dawn",
    authentic: "دوش وقت سحر از غصه نجاتم دادند\nواندر آن ظلمت شب آب حیاتم دادند",
    generated:
      "سحر به لطف نفس‌های روشن سحری\nز تاریکی به درآمدم به نور ایزدی",
    explanationFa:
      "حافظ نجات را در تاریکی شب و با «آب حیات» وصف می‌کند؛ تضاد ظلمت و حیات بیت را زنده نگه می‌دارد. بیت رقیب بیرون آمدن از تاریکی را ساده‌تر و بدون آن تصویر نمادین روایت می‌کند.",
    explanationEn:
      "Hafez describes rescue inside the darkness of night through the 'water of life'; the contrast keeps the verse alive. The competing verse leaves the darkness in simpler words without that symbolic image.",
  },
  {
    id: "pair-judging-others",
    theme: "not judging others",
    authentic:
      "عیب رندان مکن ای زاهد پاکیزه سرشت\nکه گناه دگران بر تو نخواهند نوشت",
    generated:
      "تو در پی عیب کسان چون و چند باشی\nنخست عیب خودت را بجوی تا رهی",
    explanationFa:
      "حافظ خطاب به زاهد، پرهیز از عیب‌جویی را با اشاره به حساب و کتاب روز جزا بیان می‌کند. بیت رقیب همان نصیحت را به پرسش و امر مستقیم می‌آورد و لحن ادبی کمتری دارد.",
    explanationEn:
      "Hafez tells the ascetic to stop fault-finding by pointing to the final reckoning. The competing verse gives the same advice as a direct question and command with less literary texture.",
  },
  {
    id: "pair-origin-of-love",
    theme: "love at the beginning of creation",
    authentic: "در ازل پرتو حسنت ز تجلی دم زد\nعشق پیدا شد و آتش به همه عالم زد",
    generated:
      "چو حسن روی تو پیدا شد از پس پرده\nبه عشق تو دل هر ذره‌ای شد زنده",
    explanationFa:
      "حافظ عشق را از ازل و به‌صورت آتشی فراگیر تصویر می‌کند که همهٔ عالم را می‌گیرد. بیت رقیب پیدایش عشق را به زنده شدن ذره‌ها محدود می‌کند.",
    explanationEn:
      "Hafez pictures love from the beginning of time as a fire that spreads across the whole world. The competing verse limits it to particles coming to life.",
  },
  {
    id: "pair-seeking-the-beloved",
    theme: "seeking the beloved everywhere",
    authentic:
      "سال‌ها دل طلب جام جم از ما می‌کرد\nوان چه خود داشت ز بیگانه تمنا می‌کرد",
    generated:
      "به جست‌وجوی تو هر سو شتاب کردم\nندانستم که تو در خانهٔ خودم بودی",
    explanationFa:
      "بیت حافظ با «جام جم» و «بیگانه» طنز ظریفی می‌سازد: دل آنچه را داشت، از دیگری می‌خواست. بیت رقیب همین فکر را با تصویری ساده از خانه و جست‌وجو بیان می‌کند.",
    explanationEn:
      "Hafez creates gentle irony with the cup of Jamshid and the stranger: the heart begged from others for what it already had. The competing verse states the same idea with a simple search and a house.",
  },
  {
    id: "pair-known-heart",
    theme: "the beloved knows the heart",
    authentic:
      "هواخواه توام جانا و می‌دانم که می‌دانی\nکه هم نادیده می‌بینی و هم ننوشته می‌خوانی",
    generated:
      "اگر چه روی تو را دیده‌ام به خواب نبود\nولی هوای تو از دل نمی‌رود بیرون",
    explanationFa:
      "حافظ با تکرار «می‌دانی» و «نادیده می‌بینی» دانستن نهانی یار را در قالب خطاب عاشقانه می‌سازد. بیت رقیب از هوای ماندگار در دل می‌گوید، بی‌آن‌که آن دانایی پنهان را در برابر قرار دهد.",
    explanationEn:
      "Hafez builds an intimate address through repetition and the idea that the beloved sees the unseen and reads the unwritten. The competing verse speaks of lasting longing without that awareness of hidden knowledge.",
  },
  {
    id: "pair-sweet-complaint",
    theme: "a sweet complaint",
    authentic: "زان یار دلنوازم شکریست با شکایت\nگر نکته‌دان عشقی بشنو تو این حکایت",
    generated:
      "از آن نگار شکایت کنم که مهربان است\nکه هر چه می‌کنم از مهر او نشانهٔ آن است",
    explanationFa:
      "حافظ شکایت را با شکر در یک مصرع جمع می‌کند و شنونده را به دقت دعوت می‌کند. بیت رقیب همین دوگانگی را با تکرار «مهر» بیان می‌کند، اما دعوت به شنیدن آن حکایت را ندارد.",
    explanationEn:
      "Hafez holds complaint and thanks in one line and invites the listener to pay attention. The competing verse repeats the idea of affection but lacks that invitation to listen.",
  },
  {
    id: "pair-prayer-distracted",
    theme: "distraction in prayer",
    authentic: "در نمازم خم ابروی تو با یاد آمد\nحالتی رفت که محراب به فریاد آمد",
    generated:
      "به وقت نماز اگر چه به قبله می‌نگرم\nخیال ابروی تو می‌برد ز دل حرم",
    explanationFa:
      "حافظ یاد معشوق در نماز را با اغراق نمایشی («محراب به فریاد آمد») تصویر می‌کند. بیت رقیب همان حواس‌پرتی را مستقیم و بدون آن اغراق گزارش می‌دهد.",
    explanationEn:
      "Hafez shows distraction in prayer through dramatic exaggeration: even the prayer niche cries out. The competing verse reports the same distraction plainly.",
  },
  {
    id: "pair-hope-from-friends",
    theme: "disappointment in friends",
    authentic: "ما ز یاران چشم یاری داشتیم\nخود غلط بود آنچه می‌پنداشتیم",
    generated:
      "ز دوستان توقع یاری و وفا داشتیم\nدریغ و درد که بر خلافش رها شدیم",
    explanationFa:
      "حافظ ناامیدی را در دو مصرع کوتاه و با اعتراف به اشتباه خود بیان می‌کند؛ «خود غلط بود» بیت را از گلایهٔ ساده فراتر می‌برد. بیت رقیب بیشتر بر شکوه از دوستان تکیه دارد.",
    explanationEn:
      "Hafez expresses disappointment in two short lines and admits his own mistake, which lifts the verse beyond plain complaint. The competing verse leans more on blaming friends.",
  },
];

export const pairsPart2 = pairSeedsPart2.map(buildPair);
