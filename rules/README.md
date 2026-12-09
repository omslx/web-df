# سایت هنرستان دارالفنون (web-df)

وب‌سایت فارسی و راست‌به‌چپ هنرستان دارالفنون، شهرکرد، شهرستان بن. این مخزن شامل رابط کاربری وب و بک‌اند FastAPI است.

**وضعیت بک‌اند:** هنوز در دست ساخت است؛ routeهای صفحه‌ها و APIهای موردنیاز فرانت‌اند هنوز آماده نیستند (جزئیات: `HANDOFF_TO_BACKEND.md`). فرانت‌اند کامل ساخته شده و تا اتصال بک‌اند «حالت خالی» یا «خطا» نشان می‌دهد؛ هیچ داده‌ی ساختگی ندارد.

## فناوری‌ها

HTML5، CSS3، JavaScript با ماژول‌های ES6، Python، FastAPI، Jinja2 و SQLAlchemy Async.

## ساختار کلی

```text
statics/
├── css/        main.css, responsive.css, components/, pages/
├── fonts/      Estedad
├── images/     developers/ news/ placeholders/ polls/ school/ teachers/
└── js/
    ├── main.js        تنها نقطه‌ی ورود (هدر، فوتر، جست‌وجو و منطق هر صفحه)
    ├── api.js         تنها محل ارتباط با API (+ نگاشت فیلدها)
    ├── components/    header, footer, search, display (تم و اندازه‌ی متن), quick-actions,
    │                  notice-bar, effects, seo
    ├── theme-init.js  اعمال تم قبل از رسم صفحه
    ├── pages/         منطق هر صفحه
    └── utils/         date.js, helpers.js, validation.js, search.js
templates/
├── index.html
└── pages/             about, fields, teachers, news, news-detail, announcements,
                       gallery, library, status, pre-registration, search, contact, developers, 404
```

تمام مسیرهای استاتیک در HTML با `/statics/...` آغاز می‌شوند و FastAPI همین مسیر را mount می‌کند.

## اجرا

از پوشه‌ای که `main.py` در آن است:

```powershell
uv run uvicorn main:app --reload
```

> **مهم:** تا وقتی mount در `main.py` روی `/static` است و HTMLها `/statics` می‌خواهند، استایل و اسکریپت لود نمی‌شود؛ و غیر از `/` روتی وجود ندارد. جزئیات و راه‌حل در `HANDOFF_TO_BACKEND.md`. (این دستور اجرا روی پروژه‌ی واقعی آزمایش **نشده**؛ فرانت‌اند با یک سرور آزمایشی موقت تست شده.)

در صورت خالی بودن `DATABASE_URL` در فایل محلی `.env`، SQLite در `data/web_df.sqlite3` استفاده می‌شود.

## قراردادهای همکاری

## قراردادهای کد

کامنت‌ها طبق `DEVELOPMENT_RULES.md` با برچسب‌های `EDIT HERE`, `BACKEND CONNECTION`, `API DATA`, `TODO`, `IMPORTANT`, `DO NOT REMOVE`, `PLACEHOLDER` نوشته شده‌اند. محتوای API همیشه با `textContent` درج می‌شود.

## اتصال به API

همه‌ی تماس‌ها از `statics/js/api.js` می‌گذرند. مسیرها در `ENDPOINTS` و نام فیلدها در بخش `FIELD MAPPING` است. همه‌ی endpointها **پیشنهادی** هستند: `API_INTEGRATION_REQUIREMENTS.md`.

## محدودیت‌های فعلی

بک‌اند وجود ندارد؛ نظرسنجی غیرفعال است؛ فرم تماس ساخته نشده؛ لوگو، favicon و تصاویر رسمی منتظر فایل‌اند؛ دامنه و canonical منتظر انتشارند.

## تیم

جواد بهارلو (VEXOR) ‏— فرانت‌اند · حسین بهارلو (AVSBRA) ‏— سئو، استقرار، دامنه و هاست · محمد امین احمدی (MSLX) ‏— بک‌اند
