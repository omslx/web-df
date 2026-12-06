# ViewModels

راهنمای پکیج `viewmodels` برای پروژه مبتنی بر **FastAPI، Python 3.11 و Jinja2**.

این لایه داده‌های موردنیاز رابط کاربری را آماده می‌کند. در این پروژه، ViewModelها عمدتاً برای صفحات HTML رندرشده با Jinja2 استفاده می‌شوند؛ آن‌ها نباید مسئول دریافت مستقیم درخواست HTTP، اجرای Query دیتابیس یا پیاده‌سازی منطق تجاری باشند.

## 1. وظیفه ViewModel چیست؟

ViewModel بین لایه منطق برنامه و View قرار می‌گیرد و اطلاعات را به شکلی آماده می‌کند که قالب HTML بتواند به‌سادگی نمایش دهد.

برای نمونه، یک Service ممکن است شیء کاربر را برگرداند. ViewModel می‌تواند فقط فیلدهای عمومی و مناسب نمایش را انتخاب کند و اطلاعاتی مثل وضعیت حساب را به یک برچسب قابل نمایش تبدیل کند.

ViewModel در این پروژه می‌تواند:

- داده‌های خروجی Service را برای نمایش مرتب و آماده کند.
- داده‌های عمومی و مجاز را از داده‌های داخلی جدا کند.
- وضعیت‌های نمایشی مانند فعال/غیرفعال بودن حساب را به متن یا مقدار مناسب تبدیل کند.
- اطلاعات صفحه‌بندی و وضعیت دکمه‌های قبلی/بعدی را برای Jinja2 آماده کند.
- Context موردنیاز یک Template را تولید کند.

ViewModel نباید:

- مستقیماً از دیتابیس Query بگیرد.
- `AsyncSession` یا Repository را مدیریت کند.
- قانون تجاری مانند ثبت‌نام، بررسی یکتایی ایمیل یا هش رمز عبور را اجرا کند.
- به `Request`، `Response` یا `APIRouter` وابسته باشد.
- رمز عبور یا `hashed_password` را برای Template ارسال کند.

## 2. ساختار پوشه

```text
app/
└── viewmodels/
    ├── __init__.py
    ├── base.py
    ├── user.py
    └── pagination.py
```

### `__init__.py`

کلاس‌های اصلی ViewModel را از یک مسیر کوتاه قابل import می‌کند:

```python
from app.viewmodels import PageViewModel, UserProfileViewModel
```

### `base.py`

شامل `PageViewModel` است که اطلاعات عمومی یک صفحه را نگهداری می‌کند:

- `title`: عنوان صفحه.
- `active_page`: شناسه صفحه فعال برای منو یا navigation.
- `description`: توضیح اختیاری صفحه.
- `extra`: اطلاعات اضافه مخصوص همان صفحه.
- `to_context()`: تبدیل داده‌ها به دیکشنری قابل استفاده در Jinja2.

نمونه:

```python
from app.viewmodels import PageViewModel

view_model = PageViewModel(
    title="Home",
    active_page="home",
    description="Welcome to the website",
    extra={"show_hero": True},
)

context = view_model.to_context()
```

در فایل HTML می‌توانی از متغیرها استفاده کنی:

```jinja2
<title>{{ title }}</title>

{% if description %}
    <meta name="description" content="{{ description }}">
{% endif %}

{% if show_hero %}
    <section class="hero">Welcome</section>
{% endif %}
```

کلیدهای `title` و `active_page` توسط خود ViewModel تنظیم می‌شوند و مقادیر هم‌نام داخل `extra` نمی‌توانند آن‌ها را بازنویسی کنند.

### `user.py`

شامل `UserProfileViewModel` برای آماده‌سازی اطلاعات عمومی کاربر جهت نمایش در یک صفحه HTML است.

فیلدهای خروجی:

| فیلد | کاربرد |
|---|---|
| `id` | شناسه کاربر |
| `username` | نام کاربری |
| `email` | ایمیل |
| `is_active` | وضعیت فعال بودن حساب |
| `created_at` | زمان ایجاد حساب |
| `status_label` | متن آماده نمایش، مانند Active یا Inactive |

این کلاس با `from_user()` از یک شیء دارای ویژگی‌های لازم ساخته می‌شود. برای جلوگیری از وابستگی مستقیم به SQLAlchemy، ورودی با `Protocol` تعریف شده است.

نمونه:

```python
from app.viewmodels import UserProfileViewModel

# user از UserService دریافت شده است.
profile = UserProfileViewModel.from_user(user)

context = {"profile": profile}
```

در Jinja2:

```jinja2
<h1>{{ profile.username }}</h1>
<p>{{ profile.email }}</p>
<p>{{ profile.status_label }}</p>
```

این ViewModel عمداً `hashed_password` را ندارد. برای Endpointهای JSON همچنان از Schemaهایی مانند `UserResponse` استفاده کن؛ ViewModel جایگزین Schema پاسخ API نیست.

### `pagination.py`

شامل `PaginationViewModel` است. این کلاس اطلاعات صفحه‌بندی را برای نمایش در Template آماده می‌کند:

- `total`: تعداد کل رکوردها.
- `page`: شماره صفحه فعلی.
- `page_size`: تعداد رکورد در هر صفحه.
- `total_pages`: تعداد کل صفحات.
- `has_previous` و `has_next`: وجود صفحه قبل و بعد.
- `previous_page` و `next_page`: شماره صفحه قبلی و بعدی.

نمونه:

```python
from app.viewmodels import PaginationViewModel

pagination = PaginationViewModel.build(
    total=95,
    page=2,
    page_size=20,
)

context = {"pagination": pagination}
```

در Jinja2:

```jinja2
{% if pagination.has_previous %}
    <a href="?page={{ pagination.previous_page }}">Previous</a>
{% endif %}

<span>Page {{ pagination.page }} of {{ pagination.total_pages }}</span>

{% if pagination.has_next %}
    <a href="?page={{ pagination.next_page }}">Next</a>
{% endif %}
```

`PaginationViewModel` تعداد کل و شماره صفحه را از ورودی می‌گیرد؛ خودش دیتابیس را Query نمی‌کند.

## 3. اتصال ViewModel به FastAPI و Jinja2

در Router صفحات، ViewModel را بساز و Context آن را به `TemplateResponse` بده. برای نمونه، تابع کمکی فایل `app/views/pages.py` می‌تواند به این شکل باشد:

```python
from fastapi import APIRouter, Request
from fastapi.templating import Jinja2Templates

from app.viewmodels import PageViewModel

router = APIRouter(tags=["Pages"])
templates = Jinja2Templates(directory="templates")


async def render_page(
    request: Request,
    template_name: str,
    view_model: PageViewModel,
):
    return templates.TemplateResponse(
        request=request,
        name=template_name,
        context=view_model.to_context(),
    )


@router.get("/")
async def home_page(request: Request):
    view_model = PageViewModel(
        title="Home",
        active_page="home",
    )
    return await render_page(request, "pages/home.html", view_model)


@router.get("/about")
async def about_page(request: Request):
    view_model = PageViewModel(
        title="About",
        active_page="about",
    )
    return await render_page(request, "pages/about.html", view_model)
```

نکته: مسیر `templates` در این نمونه باید با محل واقعی Templateهای پروژه تنظیم شود. در ساختار قبلی پروژه، مسیر Templateها در `views/pages.py` با `Path` محاسبه شده بود؛ می‌توان همان مسیر فعلی را نگه داشت و فقط Context را با `view_model.to_context()` جایگزین کرد.

## 4. ارتباط ViewModels با لایه‌های دیگر

| لایه | مسئولیت |
|---|---|
| `views` | دریافت درخواست HTTP و انتخاب Template یا Schema پاسخ |
| `viewmodels` | آماده‌سازی داده برای نمایش در رابط کاربری |
| `services` | اجرای Use Case و قوانین برنامه |
| `repositories` | خواندن و نوشتن داده‌ها |
| `models` | تعریف مدل‌ها و جداول دیتابیس |
| `schemas` | اعتبارسنجی و تعریف قرارداد ورودی/خروجی API |

جریان معمول یک صفحه HTML:

```text
Browser
   ↓
views (FastAPI Route)
   ↓
services
   ↓
repositories
   ↓
models / database

نتیجه برمی‌گردد:

services result
   ↓
viewmodels
   ↓
views + Jinja2
   ↓
HTML response
```

در همه صفحات لازم نیست Service یا ViewModel جداگانه داشته باشی. برای صفحات ثابت مانند About یا Contact، یک `PageViewModel` عمومی کافی است.

## 5. تفاوت ViewModel و Schema

| مورد | ViewModel | Schema |
|---|---|---|
| کتابخانه | در این پیاده‌سازی dataclass و Python | Pydantic |
| هدف | آماده‌سازی داده برای نمایش | اعتبارسنجی و قرارداد داده |
| محل استفاده | عمدتاً Templateهای HTML | API و داده‌های ورودی/خروجی |
| مثال | `UserProfileViewModel` | `UserResponse` |

برای Routeهای JSON مانند `/api/users/me` از `response_model=UserResponse` استفاده کن. برای صفحه HTML پروفایل می‌توانی `UserProfileViewModel` بسازی.

## 6. نکات توسعه و نگهداری

1. ViewModelها را کوچک و مخصوص یک نوع نمایش نگه دار.
2. اگر یک صفحه فقط عنوان و شناسه منوی فعال لازم دارد، کلاس پیچیده جداگانه نساز.
3. منطق تجاری را از ViewModel بیرون نگه دار و در Service قرار بده.
4. ViewModel نباید Query دیتابیس اجرا کند.
5. اطلاعات حساس، به‌خصوص رمز عبور و Token، نباید وارد Context قالب شوند.
6. برای داده‌های API، Schemaهای Pydantic را نگه دار و ViewModel را به‌زور وارد مسیر API نکن.
7. برای صفحات جدید، تنها زمانی ViewModel اختصاصی بساز که داده یا تبدیل نمایشی خاصی داشته باشند.

## 7. وابستگی‌ها

برای این پکیج وابستگی جدیدی لازم نیست؛ از کتابخانه استاندارد Python استفاده شده است و کد با Python 3.11 سازگار است.
