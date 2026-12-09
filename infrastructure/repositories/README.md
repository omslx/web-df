# راهنمای پکیج `repositories`

این مستند درباره‌ی لایه‌ی Repository در پروژه‌ی **FastAPI + Python 3.11 + SQLAlchemy 2.x** است. Repository مسئول اجرای عملیات دسترسی به داده و مخفی کردن جزئیات کوئری‌های دیتابیس از Service است.

> در این پیاده‌سازی از `AsyncSession` استفاده می‌شود و قرارداد آن با `UserService` موجود در پکیج `services` هماهنگ است. فرض شده مدل `User` در `app/models/user.py` تعریف شده و از SQLAlchemy 2.x استفاده می‌کند.

---

## ۱. Repository چیست؟

Repository یک لایه‌ی واسط بین منطق برنامه و دیتابیس است. Service به جای نوشتن کوئری SQLAlchemy، متدهایی با مفهوم مشخص مانند `get_by_id` یا `get_by_email` را صدا می‌زند.

برای مثال:

- Service تصمیم می‌گیرد آیا نام کاربری تکراری است یا نه.
- Repository کاربر را با آن نام کاربری از دیتابیس جست‌وجو می‌کند.
- Service تصمیم می‌گیرد چه خطایی برگرداند.
- Repository عملیات خواندن و نوشتن را با SQLAlchemy انجام می‌دهد.

Repository نباید مسئول منطق تجاری، اعتبارسنجی HTTP، ساخت پاسخ FastAPI یا رندر کردن Templateهای Jinja2 باشد.

## ۲. ساختار پوشه

```text
app/
└── repositories/
    ├── __init__.py
    ├── user_repository.py
    └── README.md
```

در شروع همین دو فایل Python کافی‌اند. با اضافه شدن موجودیت‌های دیگر می‌توان Repository جدا ساخت:

```text
repositories/
├── __init__.py
├── user_repository.py
├── post_repository.py
├── comment_repository.py
└── product_repository.py
```

برای هر موجودیت الزاماً Repository جدا نساز؛ فقط زمانی این کار را انجام بده که عملیات دسترسی به داده‌ی آن موجودیت وجود داشته باشد.

## ۳. وظیفه‌ی فایل‌ها

### `__init__.py`

پکیج را معرفی می‌کند و `UserRepository` را برای import ساده‌تر در دسترس می‌گذارد:

```python
from app.repositories import UserRepository
```

### `user_repository.py`

تمام کوئری‌ها و عملیات ذخیره‌سازی مربوط به مدل `User` را نگه می‌دارد.

| متد | کاربرد |
|---|---|
| `get_by_id(user_id)` | دریافت کاربر بر اساس کلید اصلی؛ در صورت نبودن `None` برمی‌گرداند |
| `get_by_username(username)` | جست‌وجوی کاربر با نام کاربری |
| `get_by_email(email)` | جست‌وجوی کاربر با ایمیل |
| `add(user)` | افزودن کاربر جدید، commit و refresh |
| `save(user)` | ذخیره‌ی تغییرات کاربر موجود، commit و refresh |
| `_commit_and_refresh(user)` | عملیات داخلی commit/refresh و rollback هنگام بروز خطا |

## ۴. کد کامل `user_repository.py`

```python
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


class UserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_by_id(self, user_id: int) -> User | None:
        return await self.session.get(User, user_id)

    async def get_by_username(self, username: str) -> User | None:
        statement = select(User).where(User.username == username)
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> User | None:
        statement = select(User).where(User.email == email)
        result = await self.session.execute(statement)
        return result.scalar_one_or_none()

    async def add(self, user: User) -> User:
        self.session.add(user)
        return await self._commit_and_refresh(user)

    async def save(self, user: User) -> User:
        return await self._commit_and_refresh(user)

    async def _commit_and_refresh(self, user: User) -> User:
        try:
            await self.session.commit()
            await self.session.refresh(user)
        except Exception:
            await self.session.rollback()
            raise

        return user
```

## ۵. چرا از `AsyncSession` استفاده می‌کنیم؟

این پروژه از مسیرهای async در FastAPI استفاده می‌کند؛ بنابراین Repository هم از SQLAlchemy async استفاده می‌کند.

- `AsyncSession` یک نشست غیرهمگام برای ارتباط با دیتابیس فراهم می‌کند.
- `select(User)` دستور ساخت query در SQLAlchemy 2.x است.
- `session.execute(statement)` کوئری را اجرا می‌کند.
- `scalar_one_or_none()` یک نتیجه یا `None` برمی‌گرداند و اگر بیش از یک ردیف مطابق باشد خطا می‌دهد.
- `session.get(User, user_id)` رکورد را با کلید اصلی دریافت می‌کند.
- `commit()` تراکنش را ثبت می‌کند.
- `refresh(user)` ویژگی‌های شیء را از دیتابیس دوباره بارگذاری می‌کند.
- `rollback()` در صورت خطا تراکنش فعال را برمی‌گرداند.

درایور async را متناسب با دیتابیس انتخاب کن. برای نمونه، PostgreSQL معمولاً به `asyncpg` و SQLite به `aiosqlite` نیاز دارد. نام Driver و URL اتصال باید با دیتابیس واقعی پروژه هماهنگ باشد.

## ۶. هماهنگی با `UserService`

در `user_service.py` یک `UserRepositoryProtocol` تعریف شده است. کلاس `UserRepository` متدهای لازم آن قرارداد را پیاده‌سازی می‌کند:

```python
async def get_by_id(user_id: int) -> User | None: ...
async def get_by_username(username: str) -> User | None: ...
async def get_by_email(email: str) -> User | None: ...
async def add(user: User) -> User: ...
async def save(user: User) -> User: ...
```

در نتیجه می‌توان Repository واقعی را به Service تزریق کرد:

```python
from app.repositories import UserRepository
from app.services import UserService

user_repository = UserRepository(session)
user_service = UserService(user_repository)
```

این دو خط فقط نمونه‌ی ساخت اشیاء هستند؛ متغیر `session` باید از Dependency مدیریت Session دریافت شود، نه اینکه در سطح ماژول یا به صورت global ساخته شود.

## ۷. نمونه‌ی اتصال به FastAPI با Dependency Injection

پس از اینکه پکیج `database` و تابع `get_session` را ساختی، الگوی اتصال می‌تواند شبیه نمونه‌ی زیر باشد. مسیر import تابع `get_session` را با مسیر واقعی پروژه هماهنگ کن:

```python
from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_session
from app.repositories import UserRepository
from app.services import UserService


SessionDep = Annotated[AsyncSession, Depends(get_session)]


async def get_user_service(session: SessionDep) -> UserService:
    repository = UserRepository(session)
    return UserService(repository)


UserServiceDep = Annotated[
    UserService,
    Depends(get_user_service),
]
```

در Router:

```python
from fastapi import APIRouter
from app.schemas.user import UserCreate, UserResponse

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/", response_model=UserResponse, status_code=201)
async def create_user(
    data: UserCreate,
    service: UserServiceDep,
):
    return await service.create_user(data)
```

این نمونه به وجود `app/database/session.py` و تابع `get_session` وابسته است. اگر هنوز آن‌ها را ایجاد نکرده‌ای، ابتدا باید لایه‌ی Database را بسازی.

## ۸. مدیریت Session و تراکنش

در این نسخه، `add` و `save` خودشان `commit` و `refresh` انجام می‌دهند؛ این دقیقاً با قراردادی که در `UserService` فعلی تعریف شده سازگار است. در صورت بروز خطا، Repository `rollback` می‌کند و خطای اصلی را دوباره بالا می‌فرستد.

نکات مهم:

1. Repository نباید خودش `AsyncSession` جدید بسازد؛ Session را از بیرون دریافت می‌کند.
2. Repository نباید Session تزریق‌شده را ببندد؛ چرخه‌ی عمر آن باید در Dependency لایه‌ی Database مدیریت شود.
3. یک Session را بین درخواست‌های هم‌زمان یا taskهای مستقل به اشتراک نگذار.
4. اگر در آینده چند عملیات باید در یک تراکنش واحد انجام شوند، بهتر است مرز تراکنش را به یک Unit of Work یا لایه‌ی هماهنگ‌کننده منتقل کنی؛ در آن حالت قرارداد commit در Service و Repository نیز باید با هم بازطراحی شوند.
5. بعد از `commit`، `refresh` داده‌های ایجادشده یا تغییرکرده را از دیتابیس دوباره می‌خواند.

## ۹. یکتایی و خطاهای دیتابیس

بررسی تکراری بودن ایمیل و نام کاربری در Service تجربه‌ی خطای مناسبی برای درخواست عادی فراهم می‌کند؛ اما به تنهایی جلوی درخواست‌های هم‌زمان را نمی‌گیرد. باید `unique=True` یا Unique Constraint واقعی روی ستون‌های `username` و `email` مدل دیتابیس نیز وجود داشته باشد.

اگر دو درخواست هم‌زمان یک مقدار یکسان وارد کنند، ممکن است هر دو بررسی Service را پشت سر بگذارند و یکی هنگام `commit` با `IntegrityError` مواجه شود. این Repository تراکنش را rollback می‌کند و خطا را دوباره پرتاب می‌کند؛ تبدیل آن به پاسخ قابل فهم مانند HTTP 409 باید در یک لایه‌ی مشخص از برنامه انجام شود. از تبدیل همه‌ی خطاهای دیتابیس به پیام عمومی «تکراری» خودداری کن، چون ممکن است علت خطا چیز دیگری باشد.

## ۱۰. چه چیزی را کجا قرار بدهم؟

| نوع کد | محل مناسب |
|---|---|
| تعریف جدول و ستون‌های User | `models/user.py` |
| اعتبارسنجی داده‌های ورودی و خروجی | `schemas/user.py` |
| بررسی قوانین ثبت‌نام و رمز عبور | `services/user_service.py` |
| اجرای `select` و عملیات دیتابیس | `repositories/user_repository.py` |
| تعریف و مدیریت AsyncSession | `database/` |
| تعریف مسیرهای HTTP | `views/` |
| تنظیمات و امکانات عمومی | `core/` |

## ۱۱. وابستگی‌ها

برای ORM:

```bash
uv add sqlalchemy
```

برای ارتباط async باید Driver متناسب با دیتابیس را نیز نصب کنی. نمونه‌ها:

```bash
# PostgreSQL
uv add asyncpg

# SQLite
uv add aiosqlite
```

هر دو Driver را فقط زمانی نصب کن که واقعاً هر دو دیتابیس را در پروژه پشتیبانی می‌کنی.

## ۱۲. جریان کلی درخواست

```text
HTTP Request
    ↓
View / FastAPI Router
    ↓
Pydantic Schema
    ↓
Service (business rules)
    ↓
Repository (database queries)
    ↓
AsyncSession / SQLAlchemy
    ↓
Database
```

**خلاصه:** Service تصمیم می‌گیرد برنامه چه کاری انجام دهد؛ Repository می‌داند چطور داده را از دیتابیس بخواند یا در آن ذخیره کند.
