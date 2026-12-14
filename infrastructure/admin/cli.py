"""Local-only command to bootstrap the first administrator account."""

import argparse
import asyncio
import getpass
import re

from infrastructure.admin.models import AdminAccount
from infrastructure.core.security import hash_password
from infrastructure.database.session import SessionFactory, close_database, initialize_database


async def create_super_admin() -> None:
    await initialize_database()
    try:
        async with SessionFactory() as session:
            from sqlalchemy import select
            result = await session.execute(select(AdminAccount.id).limit(1))
            if result.first() is not None:
                raise SystemExit("حساب مدیر از قبل وجود دارد؛ حساب جدید را از داخل پنل ایجاد کنید.")

            username = input("نام کاربری مدیر: ").strip().lower()
            if not re.fullmatch(r"[a-z0-9_.-]{3,50}", username):
                raise SystemExit("نام کاربری باید ۳ تا ۵۰ کاراکتر و شامل حروف انگلیسی، عدد، نقطه، خط تیره یا زیرخط باشد.")
            display_name = input("نام نمایشی: ").strip()
            if not 2 <= len(display_name) <= 100:
                raise SystemExit("نام نمایشی باید بین ۲ تا ۱۰۰ کاراکتر باشد.")
            password = getpass.getpass("رمز عبور (حداقل ۱۲ کاراکتر): ")
            confirmation = getpass.getpass("تکرار رمز عبور: ")
            if len(password) < 12 or len(password) > 128:
                raise SystemExit("رمز عبور باید بین ۱۲ تا ۱۲۸ کاراکتر باشد.")
            if password != confirmation:
                raise SystemExit("تکرار رمز عبور مطابقت ندارد.")

            account = AdminAccount(
                username=username,
                display_name=display_name,
                password_hash=hash_password(password),
                role="super_admin",
                is_active=True,
            )
            session.add(account)
            await session.commit()
            print(f"مدیر ارشد «{username}» با موفقیت ایجاد شد.")
    finally:
        await close_database()


def main() -> None:
    parser = argparse.ArgumentParser(description="ابزار محلی راه‌اندازی مدیر اولیهٔ web-df")
    parser.add_argument("command", choices=["create-super-admin"])
    args = parser.parse_args()
    if args.command == "create-super-admin":
        asyncio.run(create_super_admin())


if __name__ == "__main__":
    main()
