# راهنمای مشارکت

هر کسی می‌تواند این سایت را بهتر کند: با یک تایپو، یک تحلیل، یک طرح یا یک قابلیت. هیچ‌کس — از جمله مالک — مستقیم روی `master` تغییر نمی‌دهد؛ همه‌چیز با Pull Request می‌آید و مالک تأیید می‌کند.

## راه‌های مشارکت

| کاری که می‌خواهی | کاری که باید بکنی |
| --- | --- |
| نظر دادن روی یک کار رودمپ | در [صفحهٔ رودمپ](https://taakeey.github.io/roadmap/) «بحث» را باز کن و بنویس |
| پیشنهاد صفحه، محتوا یا ویرایش | [contribute/](https://taakeey.github.io/contribute/) — با حساب GitHub، بدون نصب |
| عوض‌کردن فهرست رودمپ | یک فایل تازه در [`roadmap/items/`](https://github.com/TaaKeey/TaaKeey.github.io/tree/master/roadmap/items) بساز → PR |
| اصلاح متن یا صفحه | ویرایش فایل در GitHub → PR |
| گزارش خطا | [فرم گزارش خطا](https://github.com/TaaKeey/TaaKeey.github.io/issues/new?template=bug_report.yml) |
| گزارش امنیتی | [SECURITY.md](SECURITY.md) — عمومی ننویس |
| کار با ایجنت هوش مصنوعی | [AGENTS.md](AGENTS.md) |

## شروع سریع بدون نصب

1. GitHub را باز کن و فایل موردنظر را ویرایش کن (GitHub خودش fork می‌سازد).
2. در توضیح تغییر، «خلاصهٔ تغییرات نسبت به نسخهٔ اصلی» را بنویس.
3. «Propose changes» → Pull Request.

## شروع با مخزن

```bash
git clone https://github.com/<your-account>/TaaKeey.github.io.git
cd TaaKeey.github.io
git switch -c <slug>            # مثال: roadmap/add-a11y-test
python3 -m http.server 8080     # http://localhost:8080
node .github/scripts/check-site.mjs
```

هیچ build و وابستگی‌ای برای خود سایت لازم نیست. تنها بخش دارای وابستگی `cloudflare/` است و با `npm install` و `npx wrangler dev` اجرا می‌شود.

## هر بخش سایت کجا زندگی می‌کند

| بخش | فایل | چطور تغییر می‌کند |
| --- | --- | --- |
| صفحهٔ اصلی | `index.html` | PR؛ مالک دستی merge می‌کند |
| رودمپ | `roadmap/items/<slug>.json` + `roadmap/releases/<version>.json` (و فایل‌های ساخته‌شدهٔ `items.json`/`CHANGELOG.md`) | PR؛ مسیر مجاز مرج خودکار |
| صفحهٔ رودمپ | `roadmap/index.html` + `assets/roadmap.js` | PR؛ مالک دستی merge می‌کند |
| مشارکت مردمی | `contribute/` + `assets/contribute.js` | پیشنهاد در خود سایت یا PR |
| سند سیاست | `policy/index.html` | PR؛ تصمیم محتوایی مالک |
| طرح‌های قبلی | `ideas/` | PR |
| نسخه‌های قبلی | `previous/`، `proposal/` | تغییر نمی‌کند؛ فقط آرشیو |
| ورود، ستاره، دیدگاه، پشتی | `cloudflare/src/index.js` | PR + بررسی امنیتی + انتشار جدا |
| قوانین و CI | `docs/`، `.github/` | PR؛ تصمیم مالک |

## رودمپ

فهرست رودمپ داده است، نه کد — و اضافه‌شونده: هر مورد یک فایل جدا دارد، پس دو PR هم‌زمان به هم نمی‌خورند.

1. یک فایل تازه در `roadmap/items/` بساز (نام فایل = `slug`):
   ```json
   {
     "slug": "test-mobile-menu",
     "title": "تست منوی موبایل",
     "details": "چه چیزی باید بررسی شود و معیار قبولی چیست.",
     "kind": "next",
     "since": "1.6.0"
   }
   ```
2. اگر نسخه هم بالا می‌رود، یک فایل تازه در `roadmap/releases/` بساز: `version` بعدی، تاریخ امروز، `summary` و `notes` (بدنهٔ CHANGELOG).
3. `node .github/scripts/build-roadmap.mjs --write` را اجرا کن تا `roadmap/items.json` و `roadmap/CHANGELOG.md` بازساخته شوند؛ این دو فایل دستی ویرایش نمی‌شوند و CI هم‌تازگی‌شان را بررسی می‌کند.
4. PR بفرست؛ مالک تأیید و merge می‌کند. صفحه بعد از انتشار، نسخه و خلاصهٔ تغییرات را نشان می‌دهد.

قاعده‌های داده (همان‌هایی که CI و Worker بررسی می‌کنند): `slug` با حروف کوچک لاتین، رقم و خط تیره (۲ تا ۴۲ نویسه)، `kind` یکی از `done`/`next`، عنوان حداکثر ۱۲۰ و متن حداکثر ۱۲۰۰ نویسه، `since` برابر یکی از نسخه‌های `roadmap/releases/`.

### تعارض نداشتن

- فایل تازه بساز، نه ویرایش فایل مشترک؛ آیتم دیگران را حذف نکن.
- اگر دو PR هم‌زمان یک شمارهٔ نسخه را برداشتند، نسخهٔ خودت را یکی بالا ببر.
- گردش‌کار `keep-prs-mergeable` بعد از هر تغییر `master` شاخه‌های باز را تازه می‌کند و تعارض مکانیکی (`items.json`، `CHANGELOG.md`، `sitemap.xml`، `published.json`) را خودش حل می‌کند؛ تعارض واقعی را در PR گزارش می‌کند.

## بررسی خودکار و تأیید

هر PR و هر push روی `master` یک job اجباری به نام **`check-site`** دارد که:

- همهٔ JSONها را می‌خواند؛
- قطعه‌های `roadmap/items/` و `roadmap/releases/` را می‌سنجد و هم‌تازگی `items.json` و `CHANGELOG.md` را با آن‌ها بررسی می‌کند؛
- عنوان، `lang`/`dir`، viewport و لینک‌های داخلی همهٔ صفحه‌ها را بررسی می‌کند؛
- هم‌خوانی `sitemap.xml` با صفحه‌های ایندکس‌شدنی را چک می‌کند؛
- کلید و توکن احتمالی را در فایل‌های متنی می‌گیرد.

اجرای محلی: `node .github/scripts/check-site.mjs`.

تأیید نهایی با مالک سایت است (CODEOWNERS روی `*`). او PR را review می‌کند و برای مسیرهای کم‌ریسک برچسب `owner-approved` می‌زند؛ مرج خودکار بعد از تأیید معتبر و سبز شدن `check-site` انجام می‌شود و با هر push تازه، تأیید باطل می‌شود تا مالک دوباره ببیند. مرج خودکار فقط برای این مسیرهاست:

```text
roadmap/items/*.json  roadmap/releases/*.json  roadmap/items.json  roadmap/CHANGELOG.md  docs/**  ideas/**
README.md  CONTRIBUTING.md  AGENTS.md  CODE_OF_CONDUCT.md  SECURITY.md  CLAUDE.md
```

هر چیز دیگر (HTML، Worker، assets، workflows) با merge دستی مالک منتشر می‌شود. مرج همیشه **squash** است.

> برچسب `owner-approved` را فقط مالک می‌زند؛ کسی که دسترسی نوشتن ندارد نمی‌تواند آن را اضافه کند.

## انتشار

- **صفحه‌ها:** merge روی `master` → GitHub Pages همان لحظه منتشر می‌کند. نیازی به کار دستی نیست.
- **Worker:** گردش‌کار `deploy-worker.yml` با تغییر در `cloudflare/**`، `index.html`، `auth/callback.html` یا خودش اجرا می‌شود و آدرس Worker را در صفحه می‌نویسد. Secretها فقط در Actions تنظیم می‌شوند.
- **بازگشت:** `Revert` روی همان PR کافی است؛ GitHub یک PR بازگشتی می‌سازد که با همان مسیر تأیید و منتشر می‌شود. برای Worker هم گردش‌کار بعدی نسخهٔ قبلی را منتشر می‌کند.

## قاعده‌های محتوا

- زبان سایت فارسی، راست‌به‌چپ و با `textContent` برای داده‌های کاربر است. HTML خام از Issue یا ورودی کاربر اجرا نمی‌شود.
- هیچ ردیاب، تبلیغ، فونت بیرونی یا وابستگی CDN بدون تصمیم مالک اضافه نمی‌شود.
- آمار، عدد یا وعدهٔ اقتصادی جدید بدون منبع اضافه نکن؛ متن باید همان ادعاهای موجود را روشن‌تر کند.
- تصویر یا فایل حجیم نگذار؛ مخزن سبک می‌ماند.

## رفتار

[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) را بخوان. خلاصه: با احترام، بدون حمله شخصی، بدون حذف نقد، و با فرض حسن نیت.

## کار با ایجنت‌های هوش مصنوعی

ایجنت‌ها هم مثل آدم‌ها از همان PR و تأیید می‌گذرند؛ تفاوتی در حق رأی ندارند.

1. پیش از شروع، [AGENTS.md](AGENTS.md) را به ایجنت بده (یا خودش پیدا می‌کند: `CLAUDE.md` و `.github/copilot-instructions.md` به آن اشاره می‌کنند).
2. از ایجنت بخواه شاخه بسازد، تغییر را کوچک نگه دارد، `check-site` را اجرا کند و PR بفرستد — نه push مستقیم.
3. کلید Cloudflare، توکن GitHub، `.env` یا دسترسی deploy را به ایجنت نده. ایجنت نباید deploy یا merge کند.
4. diff را خودت بخوان؛ اگر نتیجه را دوست نداشتی، همان PR را رد کن یا ببند. اگر تغییر مسیر غیرمجاز داشت، مرج خودکار خودش جلویش را می‌گیرد.
5. اگر مدل یا ابزار در PR مشخص شده باشد، نگه‌دار تا بعداً بدانیم تغییر از کجا آمده است.

## پرسش

اگر مسیر انجام کاری روشن نیست، در Issue بپرس. پیشنهاد ایجنت‌ها هم مثل آدم‌ها از همان PR و تأیید مالک می‌گذرد.
