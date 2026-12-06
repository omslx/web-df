# وضعیت اتصال فرانت‌اند به بک‌اند

**فرانت‌اند:** HTML/CSS/JavaScript خالص در پوشه `statics/`
**بک‌اند:** FastAPI در فایل ریشه `main.py`
**مسیر قالب‌ها:** `templates/`
**پکیج برنامه:** `infrastructure/`

## ۱. اصلاحات انجام‌شده

- مسیر فایل‌های استاتیک در FastAPI روی `/statics` mount شده و با آدرس‌های HTML هماهنگ است.
- Routeهای تمام صفحات HTML ثبت شده‌اند.
- صفحه‌ی 404 با status code صحیح نمایش داده می‌شود.
- APIهای عمومی خواندن محتوا در FastAPI ثبت شده‌اند.
- لایه دیتابیس Async SQLAlchemy و مدل‌های محتوای عمومی اضافه شده‌اند.
- فرانت‌اند همچنان فقط از `statics/js/api.js` برای درخواست‌های API استفاده می‌کند.

## ۲. صفحه‌ها

| مسیر | قالب |
|---|---|
| `/` | `index.html` |
| `/about` | `pages/about.html` |
| `/fields` | `pages/fields.html` |
| `/teachers` | `pages/teachers.html` |
| `/news` | `pages/news.html` |
| `/news-detail?id=<id>` | `pages/news-detail.html` |
| `/announcements` | `pages/announcements.html` |
| `/contact` | `pages/contact.html` |
| `/developers` | `pages/developers.html` |
| مسیر ناموجود | `pages/404.html` با HTTP 404 |

## ۳. APIهای عمومی پیاده‌سازی‌شده

- `GET /api/health`
- `GET /api/news`
- `GET /api/news/{id}`
- `GET /api/announcements`
- `GET /api/fields`
- `GET /api/teachers`

قرارداد کامل فیلدها و پاسخ‌ها در `API_INTEGRATION_REQUIREMENTS.md` آمده است.

## ۴. دیتابیس و وضعیت محتوا

اگر `DATABASE_URL` در فایل `.env` خالی باشد، پروژه از SQLite در مسیر `data/web_df.sqlite3` استفاده می‌کند. جدول‌ها در اولین اجرای برنامه ساخته می‌شوند.

API عمومی فقط رکوردهای قابل انتشار را برمی‌گرداند:
- خبرها و اطلاعیه‌ها: `is_published = true`
- رشته‌ها: `is_active = true`
- مدرسان: `is_public = true`

دیتابیس تازه عمداً هیچ داده ساختگی ندارد؛ بنابراین فهرست‌ها تا زمان ورود و انتشار محتوا خالی خواهند بود.

## ۵. کارهای باقی‌مانده

| قابلیت | وضعیت |
|---|---|
| دریافت عمومی اخبار و جزئیات خبر | پیاده‌سازی و تست شده |
| دریافت اطلاعیه‌ها | پیاده‌سازی و تست شده |
| دریافت رشته‌های فعال | پیاده‌سازی و تست شده |
| دریافت مدرسان تأییدشده | پیاده‌سازی و تست شده |
| پنل مدیریت محتوا و endpointهای نوشتن امن | ساخته نشده |
| احراز هویت و مجوزهای مدیر | نیازمند پیاده‌سازی |
| رأی‌گیری مدرسان و جلوگیری از رأی تکراری | منتظر طراحی و تأیید قرارداد |
| فرم تماس | عمداً ساخته نشده |
| API اطلاعات مدرسه | اختیاری و ساخته نشده |
| Migrationهای Alembic | برای مرحله بعد؛ فعلاً create_all اولیه استفاده می‌شود |

## ۶. اجرا

از ریشه پروژه:

```powershell
uv run uvicorn main:app --reload
```

- سایت: `http://127.0.0.1:8000`
- Swagger: `http://127.0.0.1:8000/docs`
- API health: `http://127.0.0.1:8000/api/health`
