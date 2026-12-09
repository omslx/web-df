# Schemas

مستند راهنمای پکیج `schemas` در پروژه مبتنی بر **FastAPI، Python 3.11 و Pydantic 2**.

این پوشه قرارداد داده‌های ورودی و خروجی برنامه را تعریف می‌کند. Schemaها اطلاعات دریافتی از کاربر را اعتبارسنجی می‌کنند و مشخص می‌کنند API چه داده‌ای را برمی‌گرداند.

> این مستند بر اساس ساختاری نوشته شده که در حال حاضر برای پروژه پیشنهاد شده است. مثال‌های کاربران نمونه هستند و می‌توان آن‌ها را با موجودیت‌های واقعی پروژه گسترش داد.

---

## 1. وظیفه schemas چیست؟

پکیج `schemas` مسئول این موارد است:

- اعتبارسنجی داده‌های ورودی درخواست‌ها.
- تعیین فیلدهای مجاز و نوع داده هر فیلد.
- تعیین داده‌هایی که API در پاسخ ارسال می‌کند.
- تعریف ساختارهای مشترک، مانند پیام پاسخ و صفحه‌بندی.
- تبدیل و اعتبارسنجی داده‌ها با استفاده از Pydantic.

Schemaها نباید مسئول اجرای منطق تجاری یا اجرای مستقیم Queryهای دیتابیس باشند.

## 2. تفاوت Models و Schemas

| مورد | `models` | `schemas` |
|---|---|---|
| کتابخانه پیشنهادی | SQLAlchemy | Pydantic |
| هدف | تعریف ساختار و ارتباط جداول دیتابیس | تعریف قرارداد داده‌های برنامه و API |
| نمونه | `User` با ستون `hashed_password` | `UserCreate` و `UserResponse` |
| ارتباط مستقیم با دیتابیس | بله، از طریق ORM | خیر |
| اعتبارسنجی ورودی API | وظیفه اصلی آن نیست | یکی از وظایف اصلی آن است |

برای مثال، مدل دیتابیس کاربر ممکن است فیلد `hashed_password` داشته باشد؛ اما Schema پاسخ کاربر نباید این فیلد را نمایش دهد.

## 3. ساختار پیشنهادی پوشه

```text
app/
└── schemas/
    ├── __init__.py
    ├── user.py
    └── common.py
```

### `__init__.py`

این فایل پکیج را معرفی می‌کند و امکان import کردن Schemaهای پرکاربرد از مسیر کوتاه‌تر را فراهم می‌کند.

نمونه:

```python
from app.schemas import UserCreate, UserResponse
```

اگر تعداد Schemaها زیاد شد، می‌توان آن‌ها را از `__init__.py` خارج کرد و مستقیماً از ماژول مربوطه import گرفت.

### `user.py`

Schemaهای مربوط به کاربر در این فایل قرار می‌گیرند:

- `UserBase`: فیلدهای پایه و مشترک کاربر.
- `UserCreate`: داده‌های لازم برای ساخت کاربر.
- `UserUpdate`: فیلدهای مجاز برای ویرایش کاربر.
- `UserResponse`: اطلاعات مجاز برای نمایش در پاسخ.
- `UserLogin`: اطلاعات لازم برای ورود.
- `PasswordChange`: اطلاعات لازم برای تغییر رمز عبور.

نمونه کد:

```python
from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    model_validator,
)


class UserBase(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    email: EmailStr


class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)


class UserUpdate(BaseModel):
    username: str | None = Field(default=None, min_length=3, max_length=50)
    email: EmailStr | None = None

    @model_validator(mode="after")
    def validate_non_null_fields(self):
        for field in ("username", "email"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class UserResponse(BaseModel):
    id: int
    username: str
    email: EmailStr
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserLogin(BaseModel):
    identifier: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)
    confirm_password: str = Field(min_length=8, max_length=128)

    @model_validator(mode="after")
    def validate_passwords(self):
        if self.new_password != self.confirm_password:
            raise ValueError("Passwords do not match")
        if self.current_password == self.new_password:
            raise ValueError("New password must be different")
        return self
```

**نکته درباره `UserUpdate`:** فیلدهای اختیاری به‌صورت پیش‌فرض می‌توانند ارسال نشوند. Validator بالا همچنین جلوی ارسال صریح `null` برای `username` و `email` را می‌گیرد. در منطق به‌روزرسانی باید فقط فیلدهایی تغییر کنند که واقعاً در درخواست ارسال شده‌اند؛ برای این کار از `model_dump(exclude_unset=True)` استفاده کن.

**نکته درباره `UserLogin`:** مقدار `identifier` می‌تواند نام کاربری یا ایمیل باشد. تشخیص نوع شناسه و بررسی رمز عبور در Service انجام می‌شود، نه در Schema.

**نکته امنیتی:** رمز عبور خام فقط برای دریافت ورودی است. آن را در پاسخ API برنگردان و در دیتابیس نیز به‌صورت متن ساده ذخیره نکن؛ Service باید آن را با روش هش امن پردازش کند.

### `common.py`

Schemaهای عمومی و قابل استفاده مجدد در چند بخش پروژه در این فایل قرار می‌گیرند؛ برای نمونه:

- `MessageResponse`: پاسخ ساده شامل یک پیام.
- `PaginationParams`: اعتبارسنجی شماره صفحه و تعداد آیتم‌های هر صفحه.
- `PaginatedResponse[T]`: قالب عمومی پاسخ صفحه‌بندی‌شده برای انواع داده.

نمونه کد سازگار با **Python 3.11**:

```python
from typing import Generic, TypeVar

from pydantic import BaseModel, Field


T = TypeVar("T")


class MessageResponse(BaseModel):
    message: str


class PaginationParams(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    total_pages: int
```

#### چرا از `Generic` و `TypeVar` استفاده شده است؟

سینتکس زیر:

```python
class PaginatedResponse[T](BaseModel):
    ...
```

به قابلیت‌های جدیدتر زبان تعلق دارد و در Python 3.11 قابل استفاده نیست. در Python 3.11 از `TypeVar` و `Generic` استفاده کن:

```python
T = TypeVar("T")

class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
```

در نتیجه می‌توان نوع آیتم‌ها را هنگام استفاده مشخص کرد:

```python
PaginatedResponse[UserResponse]
```

#### معنای فیلدهای صفحه‌بندی

| فیلد | کاربرد |
|---|---|
| `items` | آیتم‌های صفحه فعلی |
| `total` | تعداد کل رکوردهای منطبق با جست‌وجو |
| `page` | شماره صفحه فعلی |
| `page_size` | حداکثر تعداد آیتم در هر صفحه |
| `total_pages` | تعداد کل صفحات |
| `offset` | تعداد رکوردهایی که باید پیش از صفحه فعلی رد شوند؛ در `PaginationParams` محاسبه می‌شود |

محاسبه تعداد صفحات در Service یا Repository انجام می‌شود. برای مثال، اگر `total` صفر باشد، مقدار `total_pages` نیز باید صفر باشد؛ در غیر این صورت می‌توان از تقسیم رو به بالا استفاده کرد:

```python
import math

total_pages = math.ceil(total / page_size) if total else 0
```

## 4. استفاده از Schema در FastAPI

### اعتبارسنجی ورودی

FastAPI با قرار گرفتن یک Pydantic Schema در پارامتر بدنه درخواست، داده ورودی را اعتبارسنجی می‌کند:

```python
from fastapi import APIRouter

from app.schemas.user import UserCreate

router = APIRouter(prefix="/users", tags=["Users"])


@router.post("/")
async def create_user(payload: UserCreate):
    return {"username": payload.username}
```

اگر ورودی با Schema سازگار نباشد، FastAPI پاسخ خطای اعتبارسنجی تولید می‌کند.

### تعیین شکل پاسخ

با `response_model` می‌توان ساختار پاسخ را مشخص کرد:

```python
from app.schemas.user import UserResponse


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(user_id: int):
    ...
```

`response_model` خروجی را مطابق Schema پاسخ اعتبارسنجی و فیلتر می‌کند. بنابراین فیلدهایی که در `UserResponse` تعریف نشده‌اند، مانند `hashed_password`، در پاسخ نمایش داده نمی‌شوند.

### پاسخ صفحه‌بندی‌شده

```python
from app.schemas.common import PaginatedResponse
from app.schemas.user import UserResponse


@router.get("/", response_model=PaginatedResponse[UserResponse])
async def list_users():
    ...
```

این فقط نوع پاسخ را مشخص می‌کند. پیاده‌سازی Query، محاسبه تعداد کل و ساختن خروجی باید در لایه‌های مناسب برنامه انجام شود.

## 5. تبدیل داده SQLAlchemy به Schema

در Pydantic 2 برای خواندن داده از attributeهای یک شیء ORM از تنظیم زیر استفاده می‌شود:

```python
model_config = ConfigDict(from_attributes=True)
```

برای نمونه، اگر `user` یک نمونه SQLAlchemy از مدل `User` باشد:

```python
user_response = UserResponse.model_validate(user)
```

این کار فقط تبدیل و اعتبارسنجی داده است؛ ذخیره یا بازیابی دیتابیس وظیفه Schema نیست.

## 6. به‌روزرسانی جزئی داده‌ها

برای درخواست PATCH معمولاً نباید فیلدهایی که کاربر ارسال نکرده است بازنویسی شوند. از این روش استفاده کن:

```python
update_data = payload.model_dump(exclude_unset=True)
```

تفاوت مهم:

- `exclude_unset=True`: فیلدهایی را حذف می‌کند که در درخواست ارسال نشده‌اند.
- `exclude_none=True`: مقادیر `None` را حذف می‌کند.

این دو گزینه یکسان نیستند. انتخاب آن‌ها باید با قرارداد API هماهنگ باشد.

## 7. قوانین مهم طراحی Schema

1. برای هر عملیات ورودی و خروجی، Schema متناسب تعریف کن؛ لازم نیست یک Schema را برای همه عملیات‌ها استفاده کنی.
2. اطلاعات حساس مانند رمز عبور، Token خصوصی و کلیدهای محرمانه را در Schema پاسخ قرار نده.
3. Schema را به SQLAlchemy Session یا Query وابسته نکن.
4. منطق تجاری، ارسال ایمیل، ثبت‌نام و عملیات دیتابیس را در Schema ننویس.
5. اعتبارسنجی‌های مربوط به شکل و محدودیت داده را در Schema قرار بده؛ بررسی قوانین وابسته به دیتابیس یا وضعیت کسب‌وکار در Service انجام شود.
6. از `Field` برای محدودیت‌هایی مانند حداقل طول، حداکثر طول و بازه عددی استفاده کن.
7. برای فیلدهای ایمیل، `EmailStr` به `email-validator` نیاز دارد.
8. برای سازگاری با Python 3.11، Genericها را با `TypeVar` و `Generic` تعریف کن.

## 8. وابستگی‌های موردنیاز

برای کدهای این مستند:

```bash
uv add "pydantic>=2,<3" email-validator
```

FastAPI جدید با Pydantic 2 سازگار است. نسخه دقیق وابستگی‌ها را با نسخه FastAPI پروژه‌ات هماهنگ و در `uv.lock` ثبت کن.

## 9. مسیر ارتباط با سایر لایه‌ها

یک جریان معمول برای ساخت کاربر به این شکل است:

```text
HTTP Request
    │
    ▼
View / Router
    │
    ▼
Schema (UserCreate)
    │  اعتبارسنجی ورودی
    ▼
Service
    │  اجرای منطق ثبت‌نام
    ▼
Repository
    │  ذخیره و بازیابی داده
    ▼
Model (User)
    │
    ▼
Schema (UserResponse)
    │  آماده‌سازی پاسخ امن
    ▼
HTTP Response
```

این جریان یک الگوی پیشنهادی است؛ جزئیات دقیق آن به پیاده‌سازی Service و Repository پروژه بستگی دارد.

## 10. چه چیزهایی داخل schemas قرار نمی‌گیرند؟

| مورد | محل مناسب |
|---|---|
| تعریف جدول و ستون دیتابیس | `models/` |
| اجرای Query دیتابیس | `repositories/` |
| منطق ثبت‌نام و قوانین تجاری | `services/` |
| مسیرها و Endpointها | `views/` یا `routers/` |
| تنظیمات عمومی برنامه | `core/` |
| آماده‌سازی داده مختص نمایش یک صفحه | `viewmodels/` |

---

## جمع‌بندی

پکیج `schemas` مرز بین داده‌های ورودی/خروجی برنامه و منطق داخلی آن است. در پروژه FastAPI، Pydantic Schemaها ورودی درخواست‌ها را اعتبارسنجی می‌کنند و با `response_model` شکل پاسخ API را مشخص می‌کنند.

برای ساختار فعلی پروژه، نقطه شروع مناسب این است:

```text
schemas/
├── __init__.py
├── user.py
└── common.py
```

با اضافه شدن قابلیت‌های جدید، Schemaهای هر دامنه را در فایل مستقل قرار بده؛ برای مثال `news.py` برای اخبار یا `product.py` برای محصولات.
