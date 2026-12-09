# راهنمای پکیج `data`

این مستند درباره‌ی پوشه‌ی `app/data/` در پروژه‌ی **FastAPI + Python 3.11** است. هدف این پکیج نگهداری اتصال‌دهنده‌ها و ابزارهای فنی برای دسترسی به منابع داده است؛ برای مثال ذخیره‌سازی فایل JSON روی سیستم و ارتباط HTTP با سرویس‌های خارجی.

> **مرزبندی مهم:** پوشه‌ی `data` جایگزین `models`، `repositories` یا `services` نیست. مدل‌های SQLAlchemy در `models`، کوئری‌های دیتابیس در `repositories` و منطق تجاری در `services` باقی می‌مانند. کلاس‌های این پکیج فقط ابزار دسترسی به منبع داده را فراهم می‌کنند.

---

## ۱. ساختار پوشه

```text
app/
└── data/
    ├── __init__.py
    ├── local/
    │   ├── __init__.py
    │   └── json_storage.py
    └── remote/
        ├── __init__.py
        └── http_client.py
```

### مسئولیت پوشه‌ها

| مسیر | مسئولیت |
|---|---|
| `data/local/` | دسترسی به داده‌های ذخیره‌شده روی فایل‌سیستم همین برنامه |
| `data/remote/` | ارتباط با APIها و سرویس‌های HTTP خارج از برنامه |
| `data/__init__.py` | معرفی پکیج اصلی Data |
| `local/__init__.py` | export کردن ابزارهای ذخیره‌سازی محلی |
| `remote/__init__.py` | export کردن ابزارهای ارتباط HTTP |

در این نمونه، `local` به معنی فایل‌های محلی JSON است؛ نه دیتابیس SQLAlchemy. دیتابیس همچنان از طریق `database` و `repositories` مدیریت می‌شود.

## ۲. چه زمانی از Data استفاده کنیم؟

از این پکیج زمانی استفاده کن که برنامه باید به یک منبع داده‌ی مشخص وصل شود:

- خواندن یا نوشتن فایل JSON محلی؛
- دریافت اطلاعات از API بیرونی؛
- ارسال داده به یک سرویس خارجی؛
- حذف فایل‌های داده‌ی محلی.

از این پکیج برای موارد زیر استفاده نکن:

- تعریف جدول‌ها و ستون‌های دیتابیس؛ این کار در `models` است.
- نوشتن queryهای SQLAlchemy؛ این کار در `repositories` است.
- تصمیم‌گیری‌های تجاری مثل ثبت‌نام، مجوز کاربر یا محاسبه‌ی قیمت؛ این کار در `services` است.
- اعتبارسنجی بدنه‌ی درخواست و پاسخ HTTP؛ این کار در `schemas` و لایه‌ی `views` انجام می‌شود.

## ۳. بخش Local: ذخیره‌سازی JSON

### فایل `local/json_storage.py`

کلاس `JSONFileStorage` عملیات فایل JSON را در یک مسیر پایه انجام می‌دهد.

| متد | کاربرد |
|---|---|
| `save(key, data)` | تبدیل داده به JSON و ذخیره‌ی آن |
| `load(key)` | خواندن فایل و تبدیل JSON به داده‌ی Python |
| `delete(key)` | حذف فایل JSON |
| `exists(key)` | بررسی وجود فایل |

تمام متدهای ورودی/خروجی فایل به‌صورت async ارائه شده‌اند و عملیات فایل با `asyncio.to_thread` اجرا می‌شود تا عملیات فایل معمولی مستقیماً Event Loop را مسدود نکند.

### نمونه استفاده

```python
from pathlib import Path

from app.data.local import JSONFileStorage

storage = JSONFileStorage(Path("var/data"))


async def save_preferences() -> None:
    await storage.save(
        "users/42/preferences.json",
        {
            "theme": "dark",
            "language": "fa",
        },
    )


async def read_preferences() -> dict:
    return await storage.load("users/42/preferences.json")
```

`key` یک مسیر نسبی با پسوند `.json` است. مسیر مطلق و مسیرهای دارای `..` پذیرفته نمی‌شوند؛ مسیر نهایی نیز بررسی می‌شود تا خارج از پوشه‌ی پایه قرار نگیرد. نوشتن فایل با فایل موقت و `os.replace` انجام می‌شود تا فایل نهایی نیمه‌نوشته باقی نماند.

### خطاهای Local

- `LocalStorageNotFoundError`: فایل موردنظر وجود ندارد.
- `LocalStorageError`: خطای خواندن، نوشتن، حذف یا JSON نامعتبر.
- `ValueError`: کلید نامعتبر است؛ مثلاً مسیر مطلق، مسیر traversal یا پسوند غیر JSON.

نمونه:

```python
from app.data.local import (
    JSONFileStorage,
    LocalStorageNotFoundError,
)

storage = JSONFileStorage("var/data")


async def get_settings() -> dict:
    try:
        return await storage.load("settings.json")
    except LocalStorageNotFoundError:
        return {"theme": "light"}
```

این ذخیره‌سازی برای تنظیمات، فایل‌های کوچک و داده‌های کم‌حجم مناسب است. برای چندین کاربر هم‌زمان، داده‌های حجیم یا داده‌های حساس و تراکنشی، دیتابیس مناسب‌تر است. فایل JSON رمزگذاری‌شده نیست؛ اطلاعات حساس را بدون طراحی امنیتی جداگانه در آن ذخیره نکن.

## ۴. بخش Remote: ارتباط با API خارجی

### فایل `remote/http_client.py`

کلاس `RemoteAPIClient` یک wrapper سبک روی `httpx.AsyncClient` است. این کلاس برای درخواست‌های async به APIهای خارجی طراحی شده است.

| متد | HTTP Method | کاربرد |
|---|---|---|
| `get(path, params=...)` | GET | دریافت اطلاعات |
| `post(path, json_data=...)` | POST | ارسال داده‌ی جدید |
| `put(path, json_data=...)` | PUT | جایگزینی/به‌روزرسانی منبع |
| `patch(path, json_data=...)` | PATCH | به‌روزرسانی بخشی از منبع |
| `delete(path)` | DELETE | درخواست حذف منبع |
| `request_json(...)` | دلخواه | اجرای درخواست عمومی و دریافت JSON |
| `aclose()` | — | بستن اتصال‌ها |

پاسخ JSON به شکل داده‌ی Python برگردانده می‌شود. پاسخ خالی مقدار `None` می‌دهد. خطای شبکه، status ناموفق HTTP یا JSON نامعتبر با `RemoteAPIError` گزارش می‌شود.

### نصب وابستگی

```bash
uv add httpx
```

### نمونه استفاده مستقل

```python
from app.data.remote import RemoteAPIClient


async def get_external_user(user_id: int):
    async with RemoteAPIClient(
        "https://api.example.com",
        timeout=10.0,
    ) as client:
        return await client.get(f"/users/{user_id}")
```

در برنامه‌ی واقعی FastAPI بهتر است یک Client برای طول عمر برنامه ساخته شود، نه اینکه برای هر درخواست ورودی یک connection pool جدید ساخته شود.

## ۵. اتصال Remote Client به چرخه عمر FastAPI

می‌توان Client را با `lifespan` ایجاد و هنگام خاموش شدن برنامه بست. نمونه‌ی زیر را می‌توان در `main.py` متناسب با تنظیمات پروژه استفاده کرد:

```python
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request

from app.data.remote import RemoteAPIClient


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.remote_api = RemoteAPIClient(
        base_url="https://api.example.com",
        timeout=10.0,
    )
    try:
        yield
    finally:
        await app.state.remote_api.aclose()


app = FastAPI(lifespan=lifespan)


async def get_remote_api(request: Request) -> RemoteAPIClient:
    return request.app.state.remote_api
```

در پروژه‌ی واقعی، آدرس API و timeout را از `core/config.py` و متغیرهای محیطی بخوان؛ آدرس نمونه‌ی بالا را در محیط production استفاده نکن.

## ۶. خطاهای Remote

`RemoteAPIError` دارای این ویژگی‌هاست:

- `status_code`: کد HTTP، در صورت دریافت پاسخ از سرور؛
- `response_text`: بخش محدودی از متن پاسخ برای عیب‌یابی کنترل‌شده؛
- پیام عمومی خطا برای تشخیص نوع مشکل.

نمونه مدیریت خطا در Service:

```python
from app.data.remote import RemoteAPIError


async def load_catalog(remote_api):
    try:
        return await remote_api.get("/catalog")
    except RemoteAPIError as exc:
        # Log technical details on the server when appropriate.
        # Return a safe application-level error from the service.
        raise RuntimeError("Catalog service is unavailable") from exc
```

متن خام پاسخ سرویس خارجی را مستقیماً به کاربر نده؛ ممکن است اطلاعات داخلی یا حساس داشته باشد. همچنین برای endpointهایی که عملیات نوشتن انجام می‌دهند، retry خودکار را بدون بررسی idempotency فعال نکن.

## ۷. ارتباط Data با Repository و Service

الگوی کلی جریان داده:

```text
View / Router
      |
      v
Service  ----------------------
      |                        |
      v                        v
Repository                 Remote API adapter
      |                        |
      v                        v
SQLAlchemy / Database      External HTTP API

Local JSON adapter نیز در صورت نیاز از Repository یا Service فراخوانی می‌شود.
```

مثال مسئولیت‌ها:

- `UserService`: تصمیم می‌گیرد آیا ثبت‌نام مجاز است.
- `UserRepository`: کاربر را در دیتابیس جست‌وجو یا ذخیره می‌کند.
- `JSONFileStorage`: فایل JSON مشخصی را می‌خواند یا می‌نویسد.
- `RemoteAPIClient`: درخواست HTTP به سرویس بیرونی می‌فرستد.

اگر داده‌ی محلی یا remote بخشی از یک قابلیت دامنه‌ای باشد، معمولاً Service آن قابلیت را هماهنگ می‌کند. اگر چند منبع داده پشت یک قرارداد پایدار قرار دارند، Repository می‌تواند آن منابع را ترکیب کند.

## ۸. نکات امنیتی و Best Practices

1. مسیر ذخیره‌سازی محلی را از تنظیمات پروژه تعیین کن؛ فایل‌ها را در پوشه‌ی موقت یا مسیرهای نامشخص قرار نده.
2. فایل `.env` و اطلاعات حساس را به Git ارسال نکن.
3. داده‌ی حساس را در JSON ساده ذخیره نکن، مگر اینکه رمزگذاری، سطح دسترسی فایل و سیاست نگهداری آن مشخص باشد.
4. برای API خارجی از HTTPS استفاده کن.
5. Token و API key را در کد ثابت ننویس؛ از تنظیمات محیطی استفاده کن.
6. برای درخواست‌های خارجی timeout مشخص کن.
7. Client مشترک را در startup بساز و در shutdown ببند.
8. خطاهای remote را در لایه‌ی Service به خطاهای قابل‌فهم برنامه تبدیل کن.
9. پاسخ API خارجی را قبل از استفاده در منطق حساس، اعتبارسنجی کن؛ می‌توانی از Pydantic Schema استفاده کنی.
10. از `data` برای اجرای queryهای دیتابیس استفاده نکن؛ مسئولیت آن با `repositories` است.

## ۹. وابستگی‌ها

```bash
uv add httpx
```

`json`, `asyncio`, `pathlib` و `os` از کتابخانه‌ی استاندارد Python هستند و نیازی به نصب جداگانه ندارند.

## ۱۰. خلاصه

| بخش | ابزار | مسئولیت |
|---|---|---|
| `data/local` | Python standard library | ذخیره و بازیابی فایل JSON محلی |
| `data/remote` | HTTPX | ارتباط async با API خارجی |
| `models` | SQLAlchemy | تعریف ساختار جدول‌ها |
| `schemas` | Pydantic | اعتبارسنجی و شکل‌دهی داده |
| `repositories` | SQLAlchemy / Data adapters | دسترسی و هماهنگی منابع داده |
| `services` | Python | منطق تجاری برنامه |

این ساختار یک نقطه‌ی شروع قابل توسعه برای پروژه‌ی FastAPI است. فقط adapterهایی را نگه دار که پروژه واقعاً به آن‌ها نیاز دارد؛ اضافه کردن abstraction بدون مصرف واقعی، نگهداری پروژه را دشوارتر می‌کند.
