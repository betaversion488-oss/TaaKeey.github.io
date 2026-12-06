# تا کی؟ (TaKey) — سایت پیشنهاد پول بر پایه طلا

سایت ایستا روی GitHub Pages با یک Worker کوچک روی Cloudflare برای ورود، ستاره، دیدگاه، پیشنهاد و رودمپ.

- سایت: <https://taakeey.github.io/>
- رودمپ و چک‌لیست: <https://taakeey.github.io/roadmap/>
- مشارکت مردمی: <https://taakeey.github.io/contribute/>
- سند سیاست‌گذاری: <https://taakeey.github.io/policy/>

## مشارکت

هر تغییری — از یک کلمه تا یک قابلیت — با **Pull Request** وارد می‌شود؛ هیچ‌کس (حتی مالک) مستقیم روی `master` کار نمی‌کند.

| می‌خواهی… | از این‌جا شروع کن |
| --- | --- |
| متن یا تحلیل بفرستی | [contribute/](contribute/) — بدون نصب، با حساب GitHub |
| یک مورد رودمپ را عوض کنی | [`roadmap/items/`](roadmap/items) و [راهنمای ویرایش](CONTRIBUTING.md#رودمپ) |
| صفحه یا استایل را تغییر بدهی | [CONTRIBUTING.md](CONTRIBUTING.md) |
| با یک ایجنت هوش مصنوعی کار کنی | [AGENTS.md](AGENTS.md) |
| خطا گزارش کنی | [فرم گزارش خطا](https://github.com/TaaKeey/TaaKeey.github.io/issues/new?template=bug_report.yml) |
| مشکل امنیتی بگویی | [SECURITY.md](SECURITY.md) |

قاعده‌ها: [CONTRIBUTING.md](CONTRIBUTING.md) · [AGENTS.md](AGENTS.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) · [docs/GOVERNANCE.md](docs/GOVERNANCE.md)

## ساختار

```text
index.html              صفحهٔ اصلی (یک فایل، بدون build)
roadmap/                رودمپ نسخه‌دار: items/ + releases/ (قطعه‌های اضافه‌شونده) + items.json ساخته‌شده
contribute/             مسیر مشارکت: ثبت پیشنهاد، پیش‌نمایش، انتشار
policy/                 سند سیاست‌گذاری برای تصمیم‌گیران (noindex)
proposal/  previous/    نسخه‌های قبلی سایت (noindex)
ideas/                  طرح‌های طراحی قبلی (noindex)
assets/                 اسکریپت مشترک احراز هویت و صفحه‌ها
auth/callback.html      بازگشت ورود GitHub (noindex)
cloudflare/             Worker: ورود، ستاره، دیدگاه، پیشنهاد، رودمپ
.github/                CI، مرج خودکار، قالب‌ها، بررسی سایت
docs/                   حکمرانی و تنظیمات مخزن
```

## اجرای محلی

نیازی به نصب وابستگی نیست؛ سایت فایل ایستا است:

```bash
python3 -m http.server 8080
# http://localhost:8080
```

بررسی همان چیزی که CI اجرا می‌کند:

```bash
node .github/scripts/check-site.mjs
```

Worker (اختیاری، برای تغییر در `cloudflare/`):

```bash
cd cloudflare
npm install
npx wrangler dev
```

## انتشار

- صفحه‌ها: با merge شدن PR روی `master`، GitHub Pages همان محتوا را منتشر می‌کند.
- Worker: گردش‌کار «Deploy takey-auth Worker» با تغییر در `cloudflare/**` یا `index.html` اجرا می‌شود.
- جزئیات کامل و قواعد تأیید در [CONTRIBUTING.md](CONTRIBUTING.md#انتشار).

## نسخه‌ها

فهرست رودمپ از قطعه‌های [`roadmap/items/`](roadmap/items) و [`roadmap/releases/`](roadmap/releases) ساخته می‌شود و در [`roadmap/items.json`](roadmap/items.json) جمع می‌شود؛ تاریخچهٔ انسانی آن در [`roadmap/CHANGELOG.md`](roadmap/CHANGELOG.md) است. صفحهٔ رودمپ نسخهٔ فعلی، زمان آخرین تغییر و خلاصهٔ همهٔ نسخه‌ها را نشان می‌دهد.

## مجوز

این مخزن هنوز مجوز صریح ندارد؛ انتخاب مجوز کد و محتوا تصمیم مالک است و در رودمپ پیگیری می‌شود. تا آن زمان، مشارکت با ارسال PR به معنی پذیرش انتشار تغییر زیر همان شرایط فعلی سایت است.
