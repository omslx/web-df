# راهنمای پکیج `services`

این پوشه لایه‌ی **Service** پروژه‌ی FastAPI است. سرویس‌ها موارد استفاده‌ی برنامه (Use Cases) و منطق تجاری را اجرا می‌کنند و بین لایه‌ی ورودی برنامه (`views` / Routerها) و لایه‌ی دسترسی به داده (`repositories`) قرار می‌گیرند.

> این پیاده‌سازی برای Python 3.11، FastAPI، Pydantic 2 و مدل‌های SQLAlchemy 2.x نوشته شده است. نمونه‌ی فعلی، سرویس کاربران است و فرض می‌کند مدل `User`، Schemaهای کاربران و توابع امنیتی مطابق ساختاری هستند که قبلاً در پروژه تعریف شدند.

## ۱. ساختار پیشنهادی

```text
app/
├── services/
│   ├── __init__.py
│   └── user_service.py
├── repositories/
│   └── user_repository.py   # پیاده‌سازی قرارداد Repository
├── models/
│   └── user.py
├── schemas/
│   └── user.py
└── core/
    ├── exceptions.py
    └── security.py
```

در شروع همین دو فایل داخل `services` کافی‌اند. برای هر حوزه‌ی مستقل می‌توان سرویس جدا ساخت؛ برای مثال `news_service.py` یا `product_service.py`.

## ۲. وظیفه‌ی Service چیست؟

Service منطق مربوط به یک عملیات برنامه را هماهنگ می‌کند. برای مثال، عملیات ثبت‌نام کاربر شامل این مراحل است:

1. دریافت داده‌ی معتبر از Schema.
2. بررسی تکراری نبودن نام کاربری و ایمیل از طریق Repository.
3. هش کردن رمز عبور با تابع امنیتی.
4. ساخت مدل `User`.
5. سپردن ذخیره‌سازی به Repository.
6. برگرداندن نتیجه به Router.

Service نباید `Request`، `Response`، `HTMLResponse` یا `APIRouter` را مدیریت کند و نباید مستقیماً کوئری SQLAlchemy بنویسد.

## ۳. توضیح فایل‌ها

### `__init__.py`

پکیج `services` را مشخص می‌کند و `UserService` را برای import ساده‌تر export می‌کند:

```python
from app.services import UserService
```

### `user_service.py`

منطق عملیات کاربران را در کلاس `UserService` نگه می‌دارد.

| متد | کاربرد |
|---|---|
| `create_user(data)` | بررسی یکتایی نام کاربری و ایمیل، هش رمز و ساخت کاربر |
| `get_user_by_id(user_id)` | دریافت کاربر یا ایجاد خطای 404 |
| `update_user(user_id, data)` | به‌روزرسانی فیلدهایی که واقعاً در درخواست ارسال شده‌اند |
| `change_password(user_id, data)` | بررسی رمز فعلی و ذخیره‌ی هش رمز جدید |
| `deactivate_user(user_id)` | غیرفعال کردن حساب بدون حذف رکورد دیتابیس |

## ۴. قرارداد Repository

`UserService` به کلاس مشخصی از SQLAlchemy وابسته نیست؛ به‌جای آن از `UserRepositoryProtocol` استفاده می‌کند. این Protocol قرارداد متدهایی را مشخص می‌کند که Repository واقعی باید پیاده‌سازی کند:

```python
async def get_by_id(user_id: int) -> User | None: ...
async def get_by_username(username: str) -> User | None: ...
async def get_by_email(email: str) -> User | None: ...
async def add(user: User) -> User: ...
async def save(user: User) -> User: ...
```

انتظار می‌رود متدهای `add` و `save` در Repository تغییرات را commit و شیء را refresh کنند و سپس آن را برگردانند. بنابراین Service مسئول commit کردن Session نیست.

**مهم:** فایل `user_repository.py` هنوز باید در پکیج `repositories` پیاده‌سازی شود. تا زمانی که Repository این قرارداد را اجرا نکرده باشد، نمی‌توان `UserService` را به دیتابیس واقعی متصل کرد.

## ۵. نمونه‌ی استفاده در Router

Router باید `UserService` را از طریق Dependency Injection دریافت کند. نمونه‌ی زیر الگوی استفاده را نشان می‌دهد؛ تابع `get_user_service` باید در پروژه با ساخت Repository و Session دیتابیس تکمیل شود.

```python
from typing import Annotated

from fastapi import APIRouter, Depends

from app.schemas.user import UserCreate, UserResponse
from app.services import UserService

router = APIRouter(prefix="/users", tags=["Users"])


async def get_user_service() -> UserService:
    # این بخش باید با ساخت Session و UserRepository تکمیل شود.
    raise NotImplementedError


UserServiceDep = Annotated[
    UserService,
    Depends(get_user_service),
]


@router.post("/", response_model=UserResponse, status_code=201)
async def create_user(
    data: UserCreate,
    service: UserServiceDep,
):
    return await service.create_user(data)


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    service: UserServiceDep,
):
    return await service.get_user_by_id(user_id)
```

چون `UserResponse` در Pydantic با `ConfigDict(from_attributes=True)` تعریف شده، FastAPI می‌تواند داده را از ویژگی‌های مدل SQLAlchemy بخواند.

## ۶. خطاها و اعتبارسنجی

Service از Exceptionهای لایه‌ی `core` استفاده می‌کند:

- `NotFoundException`: کاربر پیدا نشده است.
- `UnauthorizedException`: رمز فعلی صحیح نیست.
- `AppException`: خطاهایی مانند نام کاربری یا ایمیل تکراری و درخواست بدون فیلد قابل ویرایش.

برای تبدیل این خطاها به پاسخ HTTP، باید `register_exception_handlers(app)` در راه‌اندازی FastAPI ثبت شده باشد؛ این کار در `main.py` انجام می‌شود.

Schemaها شکل و اعتبار داده‌ی ورودی را بررسی می‌کنند؛ Service قوانین تجاری را اجرا می‌کند. برای مثال، حداقل طول رمز در `UserCreate` بررسی می‌شود، اما تکراری نبودن ایمیل در `UserService` بررسی می‌شود.

## ۷. نکات مهم و محدودیت‌ها

- رمز عبور خام را ذخیره یا log نکن؛ فقط هش تولیدشده را در `hashed_password` بگذار.
- بررسی تکراری بودن در Service به‌تنهایی کافی نیست؛ ستون‌های `username` و `email` در دیتابیس نیز باید unique باشند. در Repository یا لایه‌ی مدیریت تراکنش، خطای unique constraint دیتابیس را هم به خطای مناسب تبدیل کن تا درخواست‌های هم‌زمان باعث خطای کنترل‌نشده نشوند.
- متدهای این نمونه async هستند؛ بنابراین Repository باید با AsyncSession کار کند یا دسترسی همگام را به شکل مناسب مدیریت کند. این کد را بدون تغییر با Repository همگام استفاده نکن.
- احراز هویت ورود، ساخت JWT، Refresh Token و مدیریت نشست عمداً در این سرویس قرار نگرفته‌اند. آن‌ها را در `auth_service.py` پیاده کن، پس از آنکه روش احراز هویت پروژه (Session یا JWT) مشخص شد.
- حذف فیزیکی کاربر در این نمونه وجود ندارد؛ `deactivate_user` فقط حساب را غیرفعال می‌کند.
- منطق اختصاصی صفحات یا قالب‌های Jinja2 را داخل Service قرار نده. Service باید مستقل از نوع رابط کاربری قابل استفاده باشد.

## ۸. وابستگی‌های لازم

این سرویس از بسته‌هایی استفاده می‌کند که در ساختار قبلی پروژه انتخاب شده‌اند:

```bash
uv add fastapi sqlalchemy pydantic pydantic-settings
```

برای `EmailStr` در Schemaها نیز:

```bash
uv add email-validator
```

## ۹. جریان کلی درخواست

```text
HTTP Request
    ↓
View / FastAPI Router
    ↓
Pydantic Schema validation
    ↓
UserService (business rules)
    ↓
UserRepository (database operations)
    ↓
SQLAlchemy User model
    ↓
Database
```

در پاسخ، نتیجه از مسیر برگشت به Router می‌رسد و `response_model` شکل خروجی API را کنترل می‌کند.

## ۱۰. چه چیزی را کجا قرار بدهم؟

| نوع کد | محل مناسب |
|---|---|
| تعریف جدول و ستون‌های کاربر | `models/user.py` |
| اعتبارسنجی اطلاعات ثبت‌نام | `schemas/user.py` |
| بررسی تکراری بودن ایمیل و قوانین ثبت‌نام | `services/user_service.py` |
| اجرای `select`، `add`، `commit` و `refresh` | `repositories/user_repository.py` |
| مسیر `POST /users` | `views/users.py` |
| تنظیمات و Exceptionهای عمومی | `core/` |

این تفکیک باعث می‌شود Router سبک بماند، منطق برنامه قابل تست باشد و جزئیات دیتابیس در Repository متمرکز شوند.
