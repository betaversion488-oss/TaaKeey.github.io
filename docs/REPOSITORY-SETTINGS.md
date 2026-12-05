# تنظیمات مخزن (کار مالک)

فایل‌های داخل مخزن فقط یک بخش از قاعده‌ها را می‌سازند. این تنظیم‌ها را فقط از تنظیمات GitHub می‌توان اعمال کرد و تا وقتی اعمال نشوند، PR و مرج خودکار کامل محافظت نمی‌شوند.

## ۱. قوانین شاخهٔ `master`

مسیر: **Settings → Rules → Rulesets → New branch ruleset** (یا **Branches** در نسخهٔ قدیمی)

- Target: `master`
- **Require a pull request before merging**
  - Required approvals: **1**
  - Dismiss stale approvals when new commits are pushed: ✅
  - Require review from Code Owners: ✅
  - Require conversation resolution: ✅
- **Require status checks to pass**
  - Required check: **`check-site`** (نام job در `.github/workflows/ci.yml`)
  - Require branches to be up to date: ✅
- **Require linear history**: ✅ (مرج فقط squash)
- **Block force pushes**: ✅
- **Restrict deletions**: ✅
- Bypass list: خالی. (اگر مالک برای انتشار اضطراری به bypass نیاز دارد، فقط نقش Admin و با ثبت دلیل در Issue.)

با `gh` (اختیاری، اگر دسترسی admin داری):

```bash
gh api --method POST repos/TaaKeey/TaaKeey.github.io/rulesets \
  --input - <<'JSON'
{
  "name": "protect-master",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/master"], "exclude": [] } },
  "rules": [
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 1,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": true,
        "require_last_push_approval": true,
        "required_review_thread_resolution": true
    } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [{ "context": "check-site" }]
    } },
    { "type": "non_fast_forward" },
    { "type": "deletion" },
    { "type": "required_linear_history" }
  ]
}
JSON
```

بعد از اعمال، یک PR آزمایشی بفرست و مطمئن شو بدون تأیید مالک merge نمی‌شود.

## ۲. مرج خودکار

**Settings → General → Pull Requests**

- **Allow auto-merge**: ✅
- **Allow squash merging**: ✅ و متن پیش‌فرض: «Pull request title»
- **Allow merge commits / rebase merging**: ❌
- **Automatically delete head branches**: ✅

بدون روشن‌بودن Allow auto-merge، گردش‌کار `.github/workflows/auto-merge.yml` با خطای روشن متوقف می‌شود و مالک باید دستی merge کند.

## ۳. دسترسی Actions

**Settings → Actions → General**

- Workflow permissions: **Read repository contents** (پیش‌فرض کمینه).
- Allow GitHub Actions to create and approve pull requests: ❌
- هر گردش‌کاری که نوشتن لازم دارد، مجوز را در خود فایل و فقط به همان اندازه می‌دهد (`permissions:`).

## ۴. برچسب‌ها

این برچسب‌ها باید وجود داشته باشند (Settings → Labels یا `gh label create`):

| برچسب | معنی | چه کسی می‌زند |
| --- | --- | --- |
| `owner-approved` | اجازهٔ مرج خودکار برای مسیرهای کم‌ریسک | فقط مالک |
| `approved` | تأیید پیشنهاد مشارکت؛ گردش‌کار صفحه را می‌سازد | فقط مالک |
| `roadmap-approved` | تأیید یک کار رودمپ | فقط مالک |
| `roadmap-rejected` | رد یک کار رودمپ | فقط مالک |
| `roadmap-done` | پیاده‌شدن یک کار رودمپ | فقط مالک |
| `triage` | در انتظار بررسی (اختیاری) | هر کسی با دسترسی نوشتن |

`approved` را گردش‌کار `deploy-worker.yml` می‌سازد؛ بقیه را یک بار دستی بساز.

## ۵. Secretها

**Settings → Secrets and variables → Actions**

| نام | لازم برای |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | انتشار Worker |
| `CLOUDFLARE_ACCOUNT_ID` | انتشار Worker |
| `GITHUB_CLIENT_SECRET` | ورود با GitHub App |
| `TAKEY_BOT_TOKEN` (اختیاری) | دیدگاه و پیشنهاد بدون ورود |
| `OAUTH_CLIENT_ID` / `OAUTH_CLIENT_SECRET` (اختیاری) | ورود یک‌مرحله‌ای بدون نصب |

توکن دسترسی Worker (`TAKEY_BOT_TOKEN` و `GITHUB_CLIENT_SECRET`) فقط در Secret و Worker می‌ماند؛ هرگز در کد، Issue یا PR نوشته نمی‌شود.

## ۶. حفاظت بیشتر

- **Settings → Code security**: Dependabot alerts و Secret scanning و Push protection را روشن کن.
- **Settings → Pages**: منبع انتشار از شاخهٔ `master` و پوشهٔ `/` باشد.
- **Security advisories** روشن باشد تا [SECURITY.md](../SECURITY.md) قابل استفاده باشد.

## ۷. بررسی بعد از تنظیم

1. یک PR فقط مستندات بفرست؛ برچسب `owner-approved` بزن؛ باید بدون merge دستی و پس از سبزی `check-site` merge شود.
2. یک PR که `index.html` را عوض می‌کند بفرست؛ برچسب بزن؛ باید خودکار merge **نشود** و پیام خطای مسیر غیرمجاز را بدهد.
3. یک PR بدون تأیید بفرست؛ باید دکمهٔ merge قفل باشد.
