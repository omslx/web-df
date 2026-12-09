# تحویل فرانت‌اند به بک‌اند

**برای:** محمد امین احمدی (MSLX)  **از:** جواد بهارلو (VEXOR)

فرانت‌اند بدون بک‌اند کامل و قابل‌استفاده است (حالت‌های خالی و خطا طراحی شده‌اند). این سند ساختار جدید پروژه را در نظر می‌گیرد: `statics/` و `templates/` در ریشه هستند. هیچ فایل پایتونی توسط فرانت‌اند تغییر نکرده است.

## ۱. مواردی که برای بالا آمدن سایت لازم است

بر اساس چیزی که در نسخه‌ی فعلی مخزن دیده شد:

1. **`main.py` خالی است (۰ بایت)** و `Dockerfile` دستور `uvicorn main:app` را اجرا می‌کند. باید برنامه‌ی FastAPI ساخته شود، routerها وصل شوند، استاتیک سوار شود و handler صفحه‌ی ۴۰۴ اضافه شود.
2. **آدرس استاتیک باید `/statics` باشد** (نه `/static`)، چون همه‌ی HTMLها `/statics/css/...`, `/statics/js/...` و `/statics/images/...` را صدا می‌زنند. پوشه‌ی روی دیسک: `statics/`.
3. **قالب‌ها در `templates/` هستند.** بعضی نام‌های `infrastructure/views/pages.py` با فایل‌های موجود نمی‌خواند: `pages/home.html` (فایل ما `index.html` است) و `pages/program.html` (چنین صفحه‌ای نداریم).
4. **`infrastructure/views/users.py` از پکیج `app` ایمپورت می‌کند** که وجود ندارد (باید `infrastructure` باشد).
5. **`docker-compose.yaml`** پوشه‌ی `./data` را سوار می‌کند که دیگر وجود ندارد.

## ۲. routeهای صفحه‌ها

| مسیر | قالب |
|---|---|
| `/` | `index.html` |
| `/about` | `pages/about.html` |
| `/fields` | `pages/fields.html` |
| `/teachers` | `pages/teachers.html` |
| `/news` | `pages/news.html` |
| `/news-detail` (با `?id=`) | `pages/news-detail.html` |
| `/announcements` | `pages/announcements.html` |
| `/gallery` | `pages/gallery.html` (جدید) |
| `/library` | `pages/library.html` (جدید) |
| `/status` | `pages/status.html` (جدید؛ اطلاعیه‌ی تعطیلی و تغییر وضعیت) |
| `/pre-registration` | `pages/pre-registration.html` (جدید) |
| `/search` (با `?q=`) | `pages/search.html` (جدید) |
| `/contact` | `pages/contact.html` |
| `/developers` | `pages/developers.html` |
| هر مسیر ناموجود | `pages/404.html` **با status code ۴۰۴** |

قالب‌ها هیچ نشانه‌ی Jinja (`{{ }}` یا `{% %}`) ندارند و همان‌طور که هستند با `TemplateResponse` سرو می‌شوند.

**صفحه‌ی ۴۰۴ عمداً جدا از سایت است** (بدون هدر، فوتر و JS) و `noindex` دارد. باید با کد ۴۰۴ برگردد، نه ۲۰۰.

## ۳. endpointهای مورد نیاز

شرح کامل در `API_INTEGRATION_REQUIREMENTS.md`. همه **پیشنهادی** هستند:

- `GET /api/news`, `GET /api/news/{id}`
- `GET /api/announcements`
- `GET /api/fields` (فقط رشته‌های فعال)
- `GET /api/teachers`
- `GET /api/gallery`, `GET /api/library`, `GET /api/teaser` (جدید)
- `GET /api/status-notices?state=active|archive` (جدید؛ فقط موارد تأییدشده)
- `POST /api/pre-registrations` و `POST /api/pre-registrations/status` (جدید؛ فرانت‌اند تا تأیید قرارداد چیزی ارسال نمی‌کند)
- نظرسنجی مدرسان: **هنوز طراحی نشده**
- اختیاری: `GET /api/search/suggest`, `GET /api/school-info`, `GET /api/health`

## ۴. رشته‌های تحصیلی و پنل مدیریت

انتخاب رشته‌ها از میان رشته‌های کشوری **کار بک‌اند** است: کاتالوگ در دیتابیس، پنل مدیریت برای فعال/غیرفعال‌کردن، و `GET /api/fields` که فقط فعال‌ها را بدهد. فرانت‌اند هیچ رشته‌ای ثابت ندارد. نیازمندی‌های پنل مدیریت در بخش ۹.۳ سند API است.

## ۵. چه چیزی منتظر شماست

| قابلیت | وضعیت |
|---|---|
| اخبار، اطلاعیه‌ها، رشته‌ها، مدرسان، گالری، کتابخانه، تیزر، اطلاعیه‌ی وضعیت | رابط آماده؛ منتظر endpoint |
| پیش‌ثبت‌نام و پیگیری | فرم و اعتبارسنجی آماده؛ قفل `PRE_REGISTRATION_CONTRACT_APPROVED=false` تا آماده‌شدن بک‌اند |
| جزئیات خبر | رابط آماده؛ منتظر `/api/news/{id}` و route صفحه |
| جست‌وجو | کار می‌کند (صفحه‌های ثابت)؛ با آمدن API داده‌ها هم جست‌وجو می‌شوند |
| نظرسنجی مدرسان | غیرفعال و ایمن؛ **هیچ درخواستی ارسال نمی‌شود** |
| فرم تماس | عمداً ساخته نشده |
| پنل مدیریت | کار بک‌اند؛ فرانت‌اند ظاهرش را بعداً می‌سازد |

## ۶. نقاط اتصال در کد

همه‌ی ارتباط‌ها از **یک فایل** عبور می‌کنند: `statics/js/api.js`.

- آدرس پایه: `API_BASE_URL`
- مسیرها: `ENDPOINTS`
- نام فیلدها: بخش **FIELD MAPPING** (`normalizeNews` و ...)
- کامنت‌های `BACKEND CONNECTION` / `API DATA` / `TODO` در همان فایل و صفحه‌ها محل‌ها را نشان می‌دهند.

## ۷. چیزهایی که باید با هم تصمیم بگیریم

ساختار پاسخ فهرست، نام فیلدها، قالب تاریخ، قالب متن خبر، مدل رشته‌ها، طراحی نظرسنجی و رأی تکراری، مدیریت تصاویر، و فیلدهای فرم پیش‌ثبت‌نام و مدت نگهداری داده، و آدرس‌های سئوپسند (`SEO_TECHNICAL.md`).

## ۷.۱ مواردی که بک‌اند باید اضافه کند

`robots.txt` و `sitemap.xml` پویا، ریدایرکت ۳۰۱، SSR برای محتوای دینامیک و پنل مدیریت (جزئیات: `SEO_TECHNICAL.md` و بخش ۹.۷ سند API). **کلاس آنلاین** در این سایت نیست؛ اپلیکیشن جدا با میکروتیک است و فقط یک لینک به آن اضافه می‌شود.

## ۸. تضادهای مستندات که تیم باید حل کند

- **نام کاری حسین بهارلو:** «AVSBRA» (قوانین) یا «AVSPRA» (دستور کار). فعلاً AVSBRA است (فقط در `developers.html`).
- **فونت:** قوانین Vazirmatn می‌گویند؛ پروژه از ابتدا Estedad دارد و استفاده می‌کند.
- **فایل `DEVELOPMENT_RULES.md` در مخزن خالی (۰ بایت) است** و `infrastructure/a.md` هم خالی است. نسخه‌ی کامل قوانین باید بازگردانده شود.
