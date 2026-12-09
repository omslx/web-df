# راهنمای پکیج `views`

این مستند درباره‌ی لایه‌ی `views` در پروژه‌ی **FastAPI + Python 3.11 + Pydantic 2 + Jinja2** است. در این معماری، `views` لایه‌ی ورودی HTTP برنامه محسوب می‌شود: درخواست را دریافت می‌کند، داده‌ی ورودی را از طریق Schemaهای Pydantic اعتبارسنجی می‌کند، سرویس مناسب را صدا می‌زند و پاسخ HTML یا JSON را برمی‌گرداند.

> **مرزبندی معماری:** کدهای این پکیج نباید مستقیماً کوئری SQLAlchemy اجرا کنند یا منطق تجاری را در خود نگه دارند. این مسئولیت‌ها به ترتیب متعلق به `repositories` و `services` هستند.

## ۱. ساختار پوشه

```text
app/
└── views/
    ├── __init__.py
    ├── dependencies.py
    ├── pages.py
    └── users.py
```

| فایل | مسئولیت |
|---|---|
| `__init__.py` | export کردن Routerهای برنامه |
| `dependencies.py` | محل اتصال Dependencyهای سرویس و کاربر احراز هویت‌شده |
| `pages.py` | Routeهای صفحات HTML با Jinja2 |
| `users.py` | Routeهای HTTP مربوط به حساب کاربر |

## ۲. وظیفه‌ی View چیست؟

یک View یا Route Handler باید کارهای مربوط به پروتکل HTTP را انجام دهد:

1. دریافت درخواست و پارامترهای مسیر، Query یا Body؛
2. اعتبارسنجی داده‌ها از طریق Schema؛
3. دریافت Service از طریق Dependency Injection؛
4. فراخوانی متد مناسب Service؛
5. انتخاب Response مناسب، مانند JSON یا HTML؛
6. تعیین Status Code و Response Model.

View نباید قوانین تجاری مثل تکراری نبودن ایمیل را خودش پیاده کند؛ این قانون در `UserService` است. View نباید `select()` یا `commit()` اجرا کند؛ عملیات دیتابیس در Repository انجام می‌شود.

## ۳. فایل `pages.py`

این فایل برای صفحاتی است که با Jinja2 رندر می‌شوند. مسیر قالب‌ها در این نمونه از ریشه‌ی پروژه خوانده می‌شود:

```text
project/
├── app/
│   └── views/
└── templates/
    └── pages/
        ├── home.html
        ├── contact.html
        ├── news.html
        ├── program.html
        └── about.html
```

Routeهای فعلی:

| متد | مسیر | قالب |
|---|---|---|
| GET | `/` | `pages/home.html` |
| GET | `/contact` | `pages/contact.html` |
| GET | `/news` | `pages/news.html` |
| GET | `/program` | `pages/program.html` |
| GET | `/about` | `pages/about.html` |

تابع `_render_page` یک context مشترک با `request` و `title` به قالب می‌دهد. خود فایل‌های HTML باید جداگانه داخل `templates/pages/` ایجاد شوند؛ این پکیج به‌صورت خودکار قالب HTML تولید نمی‌کند.

در نسخه‌های جدید Starlette از فرم زیر استفاده شده است:

```python
return templates.TemplateResponse(
    request=request,
    name="pages/home.html",
    context={"title": "Home"},
)
```

## ۴. فایل `users.py`

این فایل API مربوط به کاربران را تعریف می‌کند و مستقیماً به `UserService` موجود در پروژه وصل می‌شود.

| متد | مسیر | عملیات |
|---|---|---|
| POST | `/users/` | ثبت‌نام کاربر |
| GET | `/users/me` | دریافت پروفایل کاربر فعلی |
| PATCH | `/users/me` | ویرایش پروفایل کاربر فعلی |
| PUT | `/users/me/password` | تغییر رمز عبور کاربر فعلی |
| POST | `/users/me/deactivate` | غیرفعال‌سازی حساب کاربر فعلی |

اگر Router با پیشوند `/api` در `main.py` ثبت شود، مسیرهای نهایی API با `/api` شروع می‌شوند؛ برای مثال `POST /api/users/`.

### چرا مسیرهای پروفایل از `me` استفاده می‌کنند؟

برای عملیات حساس، شناسه‌ی کاربر از وابستگی `get_current_user` گرفته می‌شود، نه از یک `user_id` دلخواه در URL. این الگو کمک می‌کند کاربر فقط روی حساب خودش عملیات انجام دهد. با این حال، پیاده‌سازی واقعی احراز هویت و مجوزها هنوز باید به برنامه اضافه شود.

### Schemaهای مورد استفاده

| Schema | کاربرد |
|---|---|
| `UserCreate` | اعتبارسنجی ورودی ثبت‌نام |
| `UserUpdate` | اعتبارسنجی فیلدهای قابل ویرایش |
| `PasswordChange` | اعتبارسنجی تغییر رمز |
| `UserResponse` | تعیین فیلدهای مجاز در پاسخ کاربر |
| `MessageResponse` | پاسخ متنی عملیات تغییر رمز |

`UserResponse` دارای `from_attributes=True` است؛ بنابراین FastAPI می‌تواند آن را از ویژگی‌های مدل SQLAlchemy بسازد. چون `hashed_password` در این Schema وجود ندارد، در پاسخ API نیز قرار نمی‌گیرد.

## ۵. فایل `dependencies.py`

در این پروژه هنوز پکیج `database` و سیستم Authentication نهایی نشده است. به همین دلیل، دو Dependency این فایل عمداً پاسخ `503 Service Unavailable` می‌دهند تا Routeها بدون دیتابیس یا احراز هویت به‌اشتباه فعال نشوند:

- `get_user_service`: باید پس از ایجاد Database، یک `UserService` با `UserRepository` و Session همان درخواست بسازد.
- `get_current_user`: باید پس از پیاده‌سازی Authentication، کاربر احراز هویت‌شده را برگرداند.

این Dependencyها را بعداً با `app.dependency_overrides` جایگزین می‌کنیم. تا آن زمان، ثبت‌نام و عملیات پروفایل از نظر اجرایی آماده‌ی اتصال هستند، اما تا زمانی که Service و Authentication تنظیم نشوند، درخواست‌ها پاسخ 503 می‌گیرند.

### نمونه‌ی اتصال Service بعد از ایجاد `database`

فرض کن تابع `get_db_session` در `app/database/session.py` ایجاد شده باشد:

```python
from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db_session
from app.repositories import UserRepository
from app.services import UserService
from app.views.dependencies import get_user_service


async def provide_user_service(
    session: AsyncSession = Depends(get_db_session),
) -> UserService:
    repository = UserRepository(session)
    return UserService(repository)


app.dependency_overrides[get_user_service] = provide_user_service
```

مسیر `get_db_session` نمونه است و باید با نام واقعی Dependency دیتابیس پروژه هماهنگ شود.

### نمونه‌ی اتصال Authentication در آینده

پس از ساخت Authentication، تابعی بنویس که Token یا Session را بررسی و `User` مربوط به درخواست را برگرداند؛ سپس آن را جایگزین `get_current_user` کن:

```python
from app.views.dependencies import get_current_user

# بعد از پیاده‌سازی تابع واقعی:
app.dependency_overrides[get_current_user] = resolve_current_user
```

`resolve_current_user` در این مثال نام تابع آینده است، نه فایلی که در پکیج فعلی وجود داشته باشد.

## ۶. ثبت Routerها در `main.py`

Routerها را می‌توان از پکیج `views` import کرد:

```python
from fastapi import FastAPI

from app.views import pages_router, users_router

app = FastAPI(title="My Application")

app.include_router(pages_router)
app.include_router(users_router, prefix="/api")
```

در این حالت مسیرهای HTML در ریشه‌ی سایت قرار می‌گیرند و API کاربران زیر `/api` خواهد بود.

اگر فایل‌های استاتیک نیز داری، آن‌ها را در `main.py` mount کن؛ برای نمونه:

```python
from pathlib import Path
from fastapi.staticfiles import StaticFiles

PROJECT_ROOT = Path(__file__).resolve().parents[1]
app.mount(
    "/static",
    StaticFiles(directory=PROJECT_ROOT / "static"),
    name="static",
)
```

مطمئن شو پوشه‌ی `static/` واقعاً وجود دارد.

## ۷. نصب وابستگی‌ها

برای Routeهای HTML به Jinja2 نیاز است:

```bash
uv add fastapi jinja2
```

برای اجرای کامل برنامه، وابستگی‌های قبلی پروژه مثل SQLAlchemy، Pydantic و درایور دیتابیس نیز باید نصب باشند.

## ۸. مدیریت خطاها

`UserService` از Exceptionهای پکیج `core` استفاده می‌کند. باید Handlerهای آن هنگام ساخت FastAPI ثبت شده باشند؛ برای مثال:

```python
from app.core.exceptions import register_exception_handlers

register_exception_handlers(app)
```

خطاهای اعتبارسنجی Schema را FastAPI مدیریت می‌کند. خطاهای تجاری مانند کاربر پیدا نشد یا ایمیل تکراری از Service می‌آیند و با Exception Handler به پاسخ HTTP تبدیل می‌شوند.

## ۹. نکات امنیتی مهم

- Routeهای پروفایل فقط پس از اتصال واقعی `get_current_user` قابل استفاده‌اند؛ Dependency پیش‌فرض عمداً 503 می‌دهد.
- هیچ‌وقت `hashed_password` را در Schema پاسخ قرار نده.
- در آینده، عملیات حساس مانند غیرفعال‌سازی حساب باید با احراز هویت، کنترل مجوز و در صورت نیاز تأیید مجدد رمز انجام شوند.
- ثبت‌نام عمومی ممکن است نیازمند محدودیت نرخ، CAPTCHA یا تأیید ایمیل باشد؛ این موارد به سیاست محصول بستگی دارند.
- پیام خطای فنی، Traceback یا محتوای حساس دیتابیس را به کاربر نهایی نمایش نده.
- برای فرم‌های HTML مبتنی بر Cookie Session، محافظت CSRF را نیز طراحی کن. این موضوع با اعتبارسنجی Pydantic جایگزین نمی‌شود.

## ۱۰. چه چیزی را کجا قرار بدهم؟

| نوع کد | محل مناسب |
|---|---|
| تعریف مسیر `GET /about` | `views/pages.py` |
| تعریف مسیر `POST /users/` | `views/users.py` |
| اعتبارسنجی ورودی ثبت‌نام | `schemas/user.py` |
| تصمیم‌گیری و قوانین ثبت‌نام | `services/user_service.py` |
| اجرای `select` و `commit` | `repositories/user_repository.py` |
| ساخت AsyncSession | `database/` |
| تعریف جدول User | `models/user.py` |
| تنظیمات و Exceptionهای عمومی | `core/` |
| HTML صفحات | `templates/pages/` |
| CSS و JavaScript | `static/` |

## ۱۱. جریان کلی درخواست

```text
Browser / API Client
        |
        v
FastAPI View (views/)
        |
        +----> Pydantic Schema validation
        |
        v
Dependency Injection
        |
        v
Service (business rules)
        |
        v
Repository (database queries)
        |
        v
SQLAlchemy Model / Database
        |
        v
View returns JSON or Jinja2 HTML response
```

در مسیر HTML، View می‌تواند به‌جای Service یک Template را رندر کند. در مسیر API، معمولاً Schema پاسخ شکل خروجی JSON را کنترل می‌کند.
