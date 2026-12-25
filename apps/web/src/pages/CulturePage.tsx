import { Link } from "react-router-dom";
import { Icon, type IconName } from "../components/Icon";
import { useLocale } from "../locale";

type Section = {
  heading: { fa: string; en: string };
  body: { fa: string[]; en: string[] };
  icon: IconName;
};

const sections: Section[] = [
  {
    icon: "moon",
    heading: { fa: "یلدا چیست؟", en: "What is Yalda?" },
    body: {
      fa: [
        "یلدا یا شب چله، بلندترین شب سال در نیم‌کرهٔ شمالی و نزدیک انقلاب زمستانی است. این شب معمولاً برابر با پایان آذر و آغاز دی در تقویم ایرانی است و در حدود ۲۰ یا ۲۱ دسامبر برگزار می‌شود.",
        "واژهٔ «یلدا» ریشهٔ سریانی دارد و به معنای تولد یا میلاد است. ایرانیان باستان این شب را نماد زاده شدن دوبارهٔ خورشید و آغاز بلندتر شدن روزها می‌دانستند.",
      ],
      en: [
        "Yalda, also called Shab-e Cheleh, is the longest night of the year in the northern hemisphere and falls near the winter solstice. In the Iranian calendar it marks the end of Azar and the start of Dey, usually around 20 or 21 December.",
        "The word 'Yalda' comes from Syriac and means birth. Ancient Iranians saw this night as a symbol of the sun's rebirth and the beginning of longer days.",
      ],
    },
  },
  {
    icon: "book",
    heading: { fa: "چرا حافظ می‌خوانیم؟", en: "Why do we read Hafez?" },
    body: {
      fa: [
        "خواندن شعر و فال حافظ یکی از پایدارترین سنت‌های شب یلدا است. خانواده‌ها دور هم جمع می‌شوند، دیوان حافظ را می‌گشایند و غزلی را می‌خوانند تا دربارهٔ آن گفت‌وگو کنند.",
        "حافظ شاعر قرن چهاردهم میلادی در شیراز بود. غزل‌های او دربارهٔ عشق، زیبایی، رندی و پرسش‌های انسانی‌اند و قرن‌هاست در فرهنگ فارسی‌زبان جای خود را نگه داشته‌اند.",
      ],
      en: [
        "Reading poetry and taking Fal-e Hafez is one of the most lasting Yalda traditions. Families gather, open the Divan of Hafez, and read a ghazal together to talk about what it means to them.",
        "Hafez was a 14th-century poet from Shiraz. His ghazals touch on love, beauty, wit, and human questions, and they have held a central place in Persian-speaking culture for centuries.",
      ],
    },
  },
  {
    icon: "watermelon",
    heading: { fa: "انار و هندوانه", en: "Pomegranates and watermelon" },
    body: {
      fa: [
        "انار با دانه‌های سرخ و فراوان نماد برکت، باروری و زندگی است. هندوانه نیز با رنگ سرخ و طعم شیرینش بر سفرهٔ یلدا می‌آید؛ هرچند میوهٔ تابستان است و حضورش یادآور گرمای روزهای روشن است.",
        "آجیل یلدا — ترکیبی از مغزها، تخمه‌ها و میوه‌های خشک — همراه چای داغ، خوراکی‌هایی هستند که شب را شیرین می‌کنند.",
      ],
      en: [
        "Pomegranates, with their many red seeds, symbolize abundance, fertility, and life. Watermelon brings its red color and sweet taste to the table; although it is a summer fruit, it recalls the warmth of brighter days.",
        "The Yalda nut mix, with nuts, seeds, and dried fruit, is served with hot tea to sweeten the long evening.",
      ],
    },
  },
  {
    icon: "home",
    heading: { fa: "دورهمی خانوادگی", en: "Family gatherings" },
    body: {
      fa: [
        "شب یلدا بهانه‌ای برای دور هم جمع شدن است: بزرگ‌ترها قصه می‌گویند، بچه‌ها بازی می‌کنند و همه تا دیروقت بیدار می‌مانند. در بسیاری از خانه‌ها شمع یا آتش روشن می‌شود و موسیقی و شعر بخشی از شب است.",
        "در سال‌های اخیر، خانواده‌ها و دوستانی که در شهرها یا کشورهای دیگر زندگی می‌کنند نیز با تماس تصویری یا بازی‌های آنلاین یلدا را جشن می‌گیرند.",
      ],
      en: [
        "Yalda night is a reason to come together: elders tell stories, children play games, and everyone stays up late. Many homes light candles, and music and poetry are part of the night.",
        "In recent years, families and friends living in other cities or countries also mark Yalda with video calls and online games.",
      ],
    },
  },
  {
    icon: "map",
    heading: { fa: "تنوع فرهنگی و منطقه‌ای", en: "Cultural and regional variety" },
    body: {
      fa: [
        "یلدا در ایران، افغانستان، تاجیکستان و میان فارسی‌زبانان مهاجر جشن گرفته می‌شود، اما آداب آن در هر منطقه تفاوت‌هایی دارد. نام‌ها، خوراکی‌ها، ترانه‌ها و رسم‌ها از شهری به شهر دیگر و از خانواده‌ای به خانوادهٔ دیگر تغییر می‌کنند.",
        "پس بهتر است از تعمیم یک تجربه به همهٔ فارسی‌زبانان پرهیز کنیم. یلدا مجموعه‌ای زنده از رسم‌های گوناگون است که هر خانواده بخشی از آن را به شیوهٔ خود نگه داشته است.",
      ],
      en: [
        "Yalda is celebrated in Iran, Afghanistan, Tajikistan, and among Persian-speaking communities abroad, but customs differ from place to place. Names, foods, songs, and rituals vary between cities and between families.",
        "So it is best not to treat one experience as the experience of all Persian speakers. Yalda is a living set of traditions that each family keeps in its own way.",
      ],
    },
  },
];

export function CulturePage() {
  const { t, locale } = useLocale();
  return (
    <article className="page page--wide culture-page" aria-labelledby="culture-title">
      <span className="page__eyebrow">{t.brand}</span>
      <h1 id="culture-title" className="page__title">
        {t.culture.title}
      </h1>
      <p className="page__description">{t.culture.subtitle}</p>

      <div className="culture-sections">
        {sections.map((section) => (
          <section key={section.heading.en} className="info-card culture-section">
            <span className="culture-section__emblem" aria-hidden="true">
              <Icon name={section.icon} size={26} />
            </span>
            <div className="culture-section__body">
              <h2 className="info-card__title">{section.heading[locale]}</h2>
              {section.body[locale].map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="info-card info-card--draft">
        <p>
          {locale === "fa"
            ? "این صفحه برای آشنایی کلی با یلدا نوشته شده است و جای منابع پژوهشی تفصیلی را نمی‌گیرد. برای جزئیات تاریخی و منطقه‌ای، به منابع معتبر مراجعه کنید."
            : "This page is a general introduction to Yalda and is not a substitute for detailed research sources. For historical and regional detail, consult reliable references."}
        </p>
      </div>

      <div className="page__actions">
        <Link className="cta" to="/fal">
          {t.nav.fal}
        </Link>
        <Link className="button-secondary" to="/">
          {t.common.backHome}
        </Link>
      </div>
    </article>
  );
}
