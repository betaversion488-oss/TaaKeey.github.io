# CLAUDE.md

قوانین این مخزن در [AGENTS.md](AGENTS.md) است و برای همهٔ ابزارها از جمله Claude Code یکی است.

خلاصهٔ غیرقابل‌مذاکره:

1. هر تغییر در یک شاخهٔ تازه و با Pull Request؛ هرگز روی `master` کامیت یا push نکن.
2. مالک سایت تنها تأییدکننده و merge‌کننده است؛ برچسب `owner-approved` را نزن و خودت merge نکن.
3. پیش از PR، `node .github/scripts/check-site.mjs` را اجرا کن و نتیجهٔ واقعی را در PR بنویس.
4. هیچ توکن، کلید، `.env` یا secret را در کد، لاگ یا پاسخ چاپ نکن.
5. رودمپ اضافه‌شونده است: `roadmap/items/<slug>.json` و `roadmap/releases/<version>.json` را اضافه کن و `build-roadmap.mjs --write` را اجرا کن؛ `items.json` و `CHANGELOG.md` ساخته می‌شوند.
6. تغییر `.github/`، `cloudflare/` یا انتشار/deploy فقط با درخواست صریح مالک.

بیشتر: [CONTRIBUTING.md](CONTRIBUTING.md) · [docs/GOVERNANCE.md](docs/GOVERNANCE.md)
