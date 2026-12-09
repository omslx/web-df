# راهنمای پکیج `models`

این مستند توضیح می‌دهد پکیج `models` در پروژه‌ی مبتنی بر **FastAPI** چه مسئولیتی دارد، فایل‌های آن چگونه سازمان‌دهی می‌شوند و چطور مدل‌های دیتابیس را با **SQLAlchemy 2.x** تعریف می‌کنیم.

> **فرض این مستند:** برای نگاشت کلاس‌های پایتون به جدول‌های دیتابیس از SQLAlchemy 2.x استفاده می‌کنیم. خود FastAPI ORM یا سیستم Model دیتابیسِ اجباری ندارد؛ SQLAlchemy انتخاب معماری پروژه است. اگر بعداً ORM دیگری انتخاب شود، کدهای این مستند باید متناسب با آن تغییر کنند.

---

## ۱. پکیج `models` چیست؟

هر کلاس در این پکیج معمولاً نماینده‌ی یک جدول دیتابیس است. ویژگی‌های کلاس، ستون‌های جدول و تنظیمات آن را مشخص می‌کنند.

برای مثال، کلاس `User` می‌تواند نماینده‌ی جدول `users` باشد و ستون‌هایی مانند این‌ها داشته باشد:

- `id`: شناسه‌ی کاربر
- `username`: نام کاربری
- `email`: ایمیل
- `hashed_password`: نسخه‌ی هش‌شده‌ی رمز عبور
- `is_active`: وضعیت فعال بودن حساب
- `created_at`: زمان ایجاد رکورد
- `updated_at`: زمان آخرین به‌روزرسانی رکورد

`models` مسئول **تعریف ساختار داده در دیتابیس** است؛ نه دریافت مستقیم درخواست HTTP، نمایش HTML یا اجرای تمام منطق برنامه.

## ۲. تفاوت Model با Schema چیست؟

این دو مفهوم شبیه هم به نظر می‌رسند، اما وظیفه‌ی یکسانی ندارند:

| مورد | Model | Schema |
|---|---|---|
| فناوری پیشنهادی | SQLAlchemy | Pydantic |
| هدف | تعریف جدول و ارتباط‌های دیتابیس | اعتبارسنجی و شکل‌دهی داده‌ی ورودی/خروجی |
| محل معمول | `app/models/` | `app/schemas/` |
| نمونه | `User` | `UserCreate`, `UserResponse` |
| شامل ارتباط دیتابیس | بله | معمولاً خیر |
| استفاده در پاسخ API | مستقیماً توصیه نمی‌شود | بله |

مثلاً `User` مشخص می‌کند اطلاعات کاربر چگونه در دیتابیس ذخیره شود؛ ولی `UserCreate` مشخص می‌کند هنگام ثبت‌نام چه فیلدهایی از کاربر دریافت شوند.

**نکته:** رمز عبور خام نباید در مدل دیتابیس ذخیره شود. مقدار ذخیره‌شده باید هش‌شده باشد.

---

## ۳. ساختار پیشنهادی پوشه

برای شروع پروژه، ساختار زیر کافی است:

```text
app/
└── models/
    ├── __init__.py
    ├── base.py
    ├── user.py
    └── README.md
```

با اضافه شدن بخش‌های جدید می‌توان فایل‌های بیشتری ایجاد کرد:

```text
app/
└── models/
    ├── __init__.py
    ├── base.py
    ├── user.py
    ├── role.py
    ├── post.py
    ├── comment.py
    └── README.md
```

فقط زمانی برای یک موجودیت فایل جدا بساز که واقعاً مدل مستقلی برای آن وجود داشته باشد. لازم نیست از ابتدا همه‌ی فایل‌های نمونه را ایجاد کنی.

### وظیفه‌ی فایل‌ها

| فایل | مسئولیت |
|---|---|
| `__init__.py` | معرفی و export کردن مدل‌ها و کلاس `Base` |
| `base.py` | تعریف `Base` مشترک و mixinهای عمومی مثل زمان ایجاد و ویرایش |
| `user.py` | تعریف جدول و مدل کاربر |
| `role.py` | تعریف نقش‌ها، در صورت نیاز پروژه |
| `post.py` | تعریف پست‌ها، در صورت وجود چنین قابلیتی |
| `comment.py` | تعریف دیدگاه‌ها، در صورت نیاز |

---

## ۴. نصب SQLAlchemy

در صورتی که هنوز نصب نشده است، از `uv` استفاده کن:

```bash
uv add sqlalchemy
```

SQLAlchemy برای پشتیبانی از دیتابیس به Driver هم نیاز دارد. Driver را بر اساس دیتابیس انتخابی نصب کن؛ برای نمونه، برای SQLite معمولاً Driver جداگانه‌ای لازم نیست و برای PostgreSQL باید Driver مناسب پروژه اضافه شود.

---

## ۵. فایل `base.py`

تمام مدل‌های SQLAlchemy باید از یک Base مشترک ارث‌بری کنند. این Base رجیستری metadata را نگه می‌دارد تا ابزارهایی مانند Alembic بتوانند جدول‌های مدل‌ها را شناسایی کنند.

```python
from datetime import datetime

from sqlalchemy import DateTime, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy models."""


class TimestampMixin:
    """Add creation and update timestamps to a model."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
```

### توضیح اجزای `base.py`

- `DeclarativeBase`: کلاس پایه‌ی سبک declarative در SQLAlchemy 2.x است.
- `Base`: تمام مدل‌های دیتابیس از آن ارث‌بری می‌کنند.
- `TimestampMixin`: یک mixin است؛ یعنی مجموعه‌ای از فیلدهای قابل استفاده‌ی مجدد را در اختیار مدل‌ها می‌گذارد.
- `created_at`: هنگام ایجاد رکورد، زمان ایجاد را از دیتابیس می‌گیرد.
- `updated_at`: هنگام updateای که از طریق SQLAlchemy انجام شود، مقدار زمان را به‌روزرسانی می‌کند.

`onupdate` به‌تنهایی trigger دائمی دیتابیس ایجاد نمی‌کند. اگر تغییرات از مسیرهای دیگری غیر از SQLAlchemy انجام شوند، رفتار timestamp ممکن است متفاوت باشد؛ در صورت نیاز به تضمین در سطح دیتابیس باید از قابلیت‌های مخصوص همان دیتابیس استفاده کرد.

---

## ۶. فایل نمونه‌ی `user.py`

این فایل مدل کاربر را تعریف می‌کند:

```python
from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class User(TimestampMixin, Base):
    """Database model for application users."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        primary_key=True,
    )

    username: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
    )

    hashed_password: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<User(id={self.id}, username={self.username!r})>"
```

### توضیح فیلدهای مدل کاربر

- `__tablename__`: نام جدول در دیتابیس را تعیین می‌کند.
- `Mapped[int]`: نوع پایتونی مقداری را که ORM مدیریت می‌کند مشخص می‌کند.
- `mapped_column(...)`: ستون و تنظیمات آن را تعریف می‌کند.
- `primary_key=True`: ستون را کلید اصلی جدول می‌کند.
- `unique=True`: مقدار این ستون را در جدول یکتا می‌کند.
- `nullable=False`: اجازه‌ی ذخیره‌ی مقدار `NULL` را نمی‌دهد.
- `String(50)`: نوع متنی با طول تعریف‌شده را مشخص می‌کند.
- `default=True`: مقدار پیش‌فرض را در زمان درج از مسیر SQLAlchemy تعیین می‌کند.

برای ستون‌هایی که زیاد در جست‌وجو یا مرتب‌سازی استفاده می‌شوند، پس از بررسی نیاز واقعی می‌توان index تعریف کرد. ایجاد index بی‌دلیل ممکن است هزینه‌ی عملیات نوشتن و فضای ذخیره‌سازی را افزایش دهد.

---

## ۷. فایل `__init__.py`

می‌توان مدل‌ها را در این فایل export کرد تا بخش‌های دیگر برنامه import مرتب‌تری داشته باشند:

```python
from app.models.base import Base
from app.models.user import User

__all__ = [
    "Base",
    "User",
]
```

هر زمان مدل جدیدی مثل `Post` ایجاد کردی، آن را نیز در این فایل import و به `__all__` اضافه کن. این کار همچنین باعث می‌شود هنگام بارگذاری مدل‌ها، metadata آن‌ها ثبت شود.

نمونه‌ی استفاده:

```python
from app.models import Base, User
```

از importهای چرخشی (circular imports) بین مدل‌ها پرهیز کن. اگر چند مدل به یکدیگر وابسته‌اند، معمولاً می‌توان از نام کلاس به صورت رشته‌ای در `relationship` استفاده کرد و importها را با دقت سازمان‌دهی کرد.

---

## ۸. ارتباط بین مدل‌ها (Relationships)

در دیتابیس ممکن است جدول‌ها به یکدیگر مرتبط باشند. SQLAlchemy چند نوع رابطه‌ی رایج دارد:

| نوع رابطه | مثال | مفهوم |
|---|---|---|
| One-to-One | کاربر و تنظیمات اختصاصی | هر طرف حداکثر یک رکورد مرتبط دارد |
| One-to-Many | کاربر و پست‌هایش | یک کاربر می‌تواند چند پست داشته باشد |
| Many-to-One | پست و نویسنده | هر پست به یک نویسنده مربوط است |
| Many-to-Many | کاربران و گروه‌ها | هر کاربر می‌تواند عضو چند گروه باشد و هر گروه چند کاربر داشته باشد |

### نمونه‌ی رابطه‌ی One-to-Many

در مدل `User`:

```python
from sqlalchemy.orm import Mapped, relationship

posts: Mapped[list["Post"]] = relationship(
    back_populates="author",
)
```

در مدل `Post`:

```python
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class Post(Base):
    __tablename__ = "posts"

    id: Mapped[int] = mapped_column(primary_key=True)

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    author_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
    )

    author: Mapped["User"] = relationship(
        back_populates="posts",
    )
```

این فقط نمونه‌ی رابطه است؛ برای استفاده‌ی واقعی باید import مدل‌ها و سیاست حذف رکوردهای مرتبط (مانند `CASCADE`) را متناسب با نیاز پروژه تنظیم کنی. `ForeignKey` قید ارتباط در دیتابیس را مشخص می‌کند و `relationship` نحوه‌ی کار ORM با شیءهای مرتبط را تعیین می‌کند.

---

## ۹. چه چیزهایی باید داخل `models` باشند؟

موارد مناسب برای این پکیج:

- تعریف جدول‌ها و ستون‌های دیتابیس
- کلید اصلی و کلید خارجی
- constraintها مانند `unique` و `nullable`
- indexهای موردنیاز
- relationship بین مدل‌ها
- تنظیمات مخصوص نگاشت ORM
- mixinهای مشترک مدل‌ها

### چه چیزهایی نباید داخل `models` باشند؟

| مورد | جای مناسب |
|---|---|
| اعتبارسنجی درخواست HTTP و بدنه‌ی JSON | `schemas/` |
| Routeها و endpointها | `views/` یا `routers/` |
| منطق تجاری مانند ثبت‌نام و انتشار محتوا | `services/` |
| عملیات query و ذخیره‌سازی داده | `repositories/` |
| تنظیمات اتصال و ساخت Session دیتابیس | `database/` یا لایه‌ی زیرساخت دیتابیس |
| HTML و قالب‌های Jinja2 | `templates/` |
| فایل‌های CSS و JavaScript | `static/` |

برای مثال، تابع `create_user()` که ثبت‌نام و قوانین آن را مدیریت می‌کند نباید صرفاً به دلیل مرتبط بودن با کاربر در `models/user.py` قرار بگیرد. تعریف جدول کاربر کار مدل است؛ فرایند ثبت‌نام کار Service است.

---

## ۱۰. تفاوت Model با Repository و Service

این سه لایه با هم کار می‌کنند، اما مسئولیت‌های متفاوتی دارند:

1. **Model:** می‌گوید داده در دیتابیس چه شکلی دارد.
2. **Repository:** عملیات دسترسی به داده را انجام می‌دهد؛ مثلاً پیدا کردن کاربر با ایمیل یا ذخیره‌ی یک کاربر.
3. **Service:** منطق و قوانین کاربردی را اجرا می‌کند؛ مثلاً بررسی می‌کند ایمیل قبلاً ثبت نشده باشد و سپس فرایند ساخت حساب را پیش می‌برد.

نمونه‌ی مسیر معمول درخواست:

```text
HTTP Request
    ↓
View / Router
    ↓
Schema validation
    ↓
Service
    ↓
Repository
    ↓
SQLAlchemy Model
    ↓
Database
```

مدل‌ها معمولاً از Repository یا Service خبر ندارند و نباید به FastAPI `Request`، `Response` یا اشیای مربوط به رابط کاربری وابسته باشند.

---

## ۱۱. مدیریت تغییرات مدل‌ها با Alembic

وقتی ساختار مدل را تغییر می‌دهی، صرفاً تغییر کد پایتون باعث تغییر خودکار جدول موجود در دیتابیس نمی‌شود. برای مدیریت تغییرات ساختار دیتابیس (migration) معمولاً از Alembic استفاده می‌شود.

نصب:

```bash
uv add --dev alembic
```

راه‌اندازی اولیه، در ریشه‌ی پروژه:

```bash
uv run alembic init migrations
```

بعد از تنظیم `migrations/env.py` برای استفاده از `Base.metadata` و بارگذاری تمام مدل‌ها، می‌توان migration ساخت:

```bash
uv run alembic revision --autogenerate -m "create users table"
```

و migration را اجرا کرد:

```bash
uv run alembic upgrade head
```

**هشدار:** فایل migration تولیدشده با `--autogenerate` را همیشه بررسی کن. قبل از اجرا در محیط اصلی، عملیات حذف ستون، تغییر نوع داده و تغییر constraintها را با دقت ارزیابی کن. از ساخت و حذف خودکار جدول‌ها در هر بار اجرای برنامه برای مدیریت schema محیط production استفاده نکن؛ migrationها مسیر قابل‌کنترل‌تری هستند.

---

## ۱۲. نکات طراحی و Best Practices

1. نام کلاس‌ها را `PascalCase` بنویس؛ مانند `User`, `BlogPost`.
2. نام جدول‌ها را معمولاً `snake_case` و اغلب جمع انتخاب کن؛ مانند `users`, `blog_posts`.
3. هر مدل را در فایل مستقل قرار بده، مگر پروژه واقعاً کوچک باشد.
4. مدل‌ها را به FastAPI وابسته نکن؛ آن‌ها باید لایه‌ی دیتابیس باقی بمانند.
5. رمز عبور خام، token محرمانه یا کلید خصوصی را ذخیره نکن.
6. برای داده‌های مالی از `Decimal` و نوع عددی مناسب دیتابیس استفاده کن؛ از `float` برای مبلغ پول پرهیز کن.
7. برای زمان‌ها، timezone را آگاهانه مدیریت کن و در کل برنامه یک سیاست ثابت داشته باش.
8. برای فیلدهای ضروری `nullable=False` را آگاهانه تعیین کن.
9. برای داده‌هایی که باید یکتا باشند، در خود دیتابیس هم `unique` یا constraint مناسب تعریف کن؛ فقط به بررسی سمت برنامه اکتفا نکن.
10. indexها را بر اساس queryهای واقعی انتخاب کن؛ هر فیلدی به index نیاز ندارد.
11. قوانین تجاری پیچیده را در Service نگه دار؛ constraintهای مربوط به یکپارچگی داده را تا جای ممکن در دیتابیس هم اعمال کن.
12. تغییرات schema دیتابیس را با migration مدیریت کن.
13. تمام مدل‌ها باید از همان `Base` مشترک استفاده کنند.
14. از تعریف چند `Base` مستقل برای یک metadata مشترک پرهیز کن.

---

## ۱۳. چک‌لیست اضافه کردن مدل جدید

برای مثال، هنگام اضافه کردن مدل `Post`:

- [ ] فایل `app/models/post.py` را بساز.
- [ ] کلاس `Post` را از `Base` ارث‌بری بده.
- [ ] `__tablename__` را مشخص کن.
- [ ] ستون‌ها و نوع داده‌ی هرکدام را تعریف کن.
- [ ] کلید اصلی، کلیدهای خارجی و constraintهای لازم را مشخص کن.
- [ ] در صورت نیاز، `relationship`ها را تعریف کن.
- [ ] مدل را در `app/models/__init__.py` وارد کن.
- [ ] migration بساز و محتوای آن را بررسی کن.
- [ ] migration را در دیتابیس محیط توسعه اجرا کن.
- [ ] برای Repository و Service و Schema مربوط به قابلیت جدید، فایل‌های جدا و متناسب ایجاد کن.
- [ ] تست‌های لازم را بنویس.

---

## ۱۴. جمع‌بندی

پکیج `models` فقط مسئول تعریف ساختار داده‌های دیتابیس و ارتباط بین آن‌هاست. این پکیج نباید به محل نگهداری تمام کدهای مرتبط با یک موجودیت، مثل ثبت‌نام، اعتبارسنجی HTTP، نمایش صفحه یا queryهای کاربردی تبدیل شود.

برای پروژه‌ی FastAPI، ترکیب پیشنهادی این است:

- **SQLAlchemy Models:** ساختار دیتابیس
- **Pydantic Schemas:** اعتبارسنجی داده‌های ورودی و خروجی
- **Repositories:** دسترسی به داده
- **Services:** منطق کاربردی
- **FastAPI Routers / Views:** دریافت درخواست و برگرداندن پاسخ

با جدا نگه داشتن این مسئولیت‌ها، توسعه و تست پروژه ساده‌تر می‌شود و تغییر یک بخش، وابستگی غیرضروری به بخش‌های دیگر ایجاد نمی‌کند.
