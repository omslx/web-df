# پیاده‌سازی افزونه‌ای پنل مدیریت

این پیاده‌سازی به‌صورت افزونه‌ای اضافه شده است تا فایل‌های قدیمی برنامه، قالب‌های ماکت و درگاه عمومی فرانت‌اند دست‌نخورده بمانند.

## اجرا

```powershell
uv run uvicorn admin_app:app --reload
```

برای راه‌اندازی اولیه، تنها یک بار و روی محیطی که دیتابیس درست تنظیم شده است اجرا کنید:

```powershell
uv run python -m infrastructure.admin.cli create-super-admin
```

ساخت حساب از داخل صفحهٔ عمومی ممکن نیست. رمز عبور از ورودی مخفی کنسول دریافت و با scrypt هش می‌شود.

## معماری

```text
Browser / admin-v2.js
        ↓
statics/js/admin-api.js → statics/js/api.js
        ↓
FastAPI views.py → services.py → repositories.py
        ↓                         ↓
viewmodels.py                admin/models.py + existing content models
        ↓
Jinja2 templates/admin_v2/
```

فایل‌های قدیمی `main.py`، `statics/js/api.js`، `statics/js/admin.js`، `statics/css/admin.css` و قالب‌های `templates/admin/` تغییر نکرده‌اند. `admin_app.py` نقطهٔ ورود افزونه است و مسیرهای افزونه را پیش از catch-all قدیمی ثبت می‌کند.

## مسیرهای فعال

- صفحات: `/admin/login`, `/admin`, `/admin/news`, `/admin/announcements`, `/admin/fields`, `/admin/teachers`, `/admin/audit`, `/admin/settings`
- نشست: `POST /api/admin/auth/login`, `GET /api/admin/auth/session`, `POST /api/admin/auth/logout`
- داشبورد: `GET /api/admin/dashboard`
- مدیریت محتوا: `GET/POST /api/admin/content/{news|announcements|fields|teachers}`، `PATCH/DELETE /api/admin/content/{resource}/{id}`
- مدیران: `GET/POST /api/admin/accounts`, `PATCH /api/admin/accounts/{id}`
- گزارش ممیزی: `GET /api/admin/audit`

## نقش‌ها

| نقش | دسترسی مشاهده و ویرایش |
|---|---|
| `super_admin` | همهٔ بخش‌های پیاده‌سازی‌شده، مدیران و لاگ‌ها |
| `content_manager` | مشاهده و مدیریت اخبار، اطلاعیه‌ها و مدرسان |
| `education_manager` | مشاهده و مدیریت رشته‌ها |
| `admissions_manager` | فعلاً فقط داشبورد؛ ماژول پذیرش تا ایجاد مدل/قرارداد تأییدشده فعال نشده |
| `viewer` | فقط داشبورد؛ دسترسی به فهرست محتوای مدیریتی ندارد |

حذف محتوا و مدیریت حساب مدیران فقط برای مدیر ارشد است. حذف آخرین مدیر ارشد فعال و غیرفعال‌کردن حساب خود مدیر ارشد مسدود شده است.

## امنیت نشست

- کوکی نشست تصادفی، `HttpOnly`, `SameSite=Strict` و در محیط production دارای `Secure` است؛ مقدار خام نشست در دیتابیس ذخیره نمی‌شود.
- نشست پس از ۸ ساعت منقضی می‌شود و خروج آن را در دیتابیس باطل می‌کند.
- درخواست‌های تغییردهنده نیازمند توکن CSRF هم‌زمان در کوکی و هدر `X-CSRF-Token` هستند.
- پس از ۵ ورود ناموفق، حساب برای ۱۵ دقیقه قفل می‌شود.
- ثبت‌نام عمومی مدیر وجود ندارد؛ اولین مدیر فقط از CLI محلی ساخته می‌شود.
- تغییرات محتوا و حساب مدیران در `admin_audit_logs` ثبت می‌شوند.
- صفحات و APIهای مدیریت `Cache-Control: no-store` می‌گیرند.

## محدوده و کارهای بعدی

این مرحله مدیریت اخبار، اطلاعیه‌ها، رشته‌ها و مدرسان موجود در دیتابیس فعلی را فعال می‌کند. مدل‌های گالری، کتابخانه، تیزر، اطلاعیه‌های تأییدمحور، پیش‌ثبت‌نام و تنظیمات SEO هنوز در مدل/قرارداد اصلی حاضر نیستند؛ عمداً برای آن‌ها endpoint ساختگی یا دادهٔ نمونه اضافه نشده است. برای پذیرش، ظرفیت‌ها، پرونده‌های دانش‌آموزان و رسانه‌ها باید پس از تأیید قرارداد و سیاست نگهداری داده طراحی شوند.

## دیتابیس و استقرار

مدل‌های مدیریتی جدول‌های جدید `admin_accounts`, `admin_sessions`, `admin_audit_logs` را ثبت می‌کنند. `create_all` فعلی فقط جدول‌های غایب را ایجاد می‌کند و جدول/رکورد قدیمی را حذف یا بازنویسی نمی‌کند. برای production از migration کنترل‌شده (ترجیحاً Alembic) و backup پیش از هر تغییر schema استفاده شود.

در production حتماً HTTPS فعال و `APP_ENV=production` تنظیم شود. مسیر اجرا باید `admin_app:app` باشد تا routeهای مدیریت ثبت شوند.
