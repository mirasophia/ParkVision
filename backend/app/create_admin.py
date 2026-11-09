import getpass
import re

from sqlalchemy import text

from app.auth import ensure_users_table, password_hasher
from app.database import engine


def main() -> None:
    ensure_users_table()
    name = input("Nama admin: ").strip()
    email = input("Email admin: ").strip().lower()
    if not name or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        raise SystemExit("Nama atau format email tidak valid.")

    password = getpass.getpass("Password admin (minimal 8 karakter): ")
    confirmation = getpass.getpass("Ulangi password: ")
    if len(password) < 8:
        raise SystemExit("Password minimal 8 karakter.")
    if password != confirmation:
        raise SystemExit("Password tidak sama.")

    try:
        with engine.begin() as connection:
            connection.execute(
                text("""
                    INSERT INTO users (name, email, password_hash, role)
                    VALUES (:name, :email, :password_hash, 'admin')
                """),
                {"name": name, "email": email, "password_hash": password_hasher.hash(password)},
            )
    except Exception as exc:
        raise SystemExit(f"Gagal membuat admin: {exc}") from exc
    print("Akun admin berhasil dibuat.")


if __name__ == "__main__":
    main()
