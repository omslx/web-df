# سایت هنرستان دارالفنون (web-df)

وب‌سایت فارسی و راست‌به‌چپ هنرستان دارالفنون، شهرکرد، شهرستان بن. این مخزن شامل رابط کاربری وب و بک‌اند FastAPI است.

## وضعیت پروژه

- صفحات عمومی سایت آماده‌اند.
- endpointهای عمومی خواندن اخبار، اطلاعیه‌ها، رشته‌های فعال و مدرسان تأییدشده به بک‌اند متصل شده‌اند.
- ساختار اولیه دیتابیس و مدل‌های محتوای عمومی ایجاد شده‌اند.
- دیتابیس تازه عمداً داده ساختگی ندارد؛ فهرست‌ها تا زمان ورود محتوای واقعی خالی خواهند بود.
- پنل مدیریت، احراز هویت مدیر، نظرسنجی و فرم تماس هنوز پیاده‌سازی نشده‌اند.

جزئیات قرارداد API در `API_INTEGRATION_REQUIREMENTS.md` و وضعیت تست‌ها در `FRONTEND_STATUS.md` آمده است.

## فناوری‌ها

HTML5، CSS3، JavaScript با ماژول‌های ES6، Python، FastAPI، Jinja2 و SQLAlchemy Async.

## ساختار کلی

```text
repository/
├── infrastructure/
│   ├── core/
│   ├── database/
│   ├── data/
│   ├── models/
│   ├── repositories/
│   ├── schemas/
│   ├── services/
│   ├── viewmodels/
│   └── views/
├── statics/
│   ├── css/
│   ├── fonts/
│   ├── images/
│   └── js/
├── templates/
├── rules/
├── main.py
├── pyproject.toml
└── uv.lock
```

تمام مسیرهای استاتیک در HTML با `/statics/...` آغاز می‌شوند و FastAPI همین مسیر را mount می‌کند.

## اجرا

از ریشه پروژه:

```powershell
uv run uvicorn main:app --reload
```

- سایت: `http://127.0.0.1:8000`
- مستندات API: `http://127.0.0.1:8000/docs`
- سلامت API: `http://127.0.0.1:8000/api/health`

در صورت خالی بودن `DATABASE_URL` در فایل محلی `.env`، SQLite در `data/web_df.sqlite3` استفاده می‌شود.

## قراردادهای همکاری

- قرارداد مسیرها و فیلدهای API فقط در مستند `API_INTEGRATION_REQUIREMENTS.md` نگهداری می‌شود.
- تمام تماس‌های فرانت‌اند با API از `statics/js/api.js` عبور می‌کند.
- داده‌ی ساختگی برای نمایش موفقیت یا پرکردن فهرست‌ها اضافه نمی‌شود.
- endpointهای نوشتن عمومی بدون احراز هویت و مجوز مدیر ایجاد نمی‌شوند.
