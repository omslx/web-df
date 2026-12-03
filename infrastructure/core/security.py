import base64
import hashlib
import hmac
import secrets


ALGORITHM = "scrypt"

N = 2**14
R = 8
P = 1

SALT_SIZE = 16
KEY_LENGTH = 64


def hash_password(password: str) -> str:

    if not password:
        raise ValueError("Password cannot be empty")

    salt = secrets.token_bytes(SALT_SIZE)

    hashed = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=N,
        r=R,
        p=P,
        dklen=KEY_LENGTH
    )

    salt_encoded = base64.urlsafe_b64encode(
        salt
    ).decode("ascii")

    hash_encoded = base64.urlsafe_b64encode(
        hashed
    ).decode("ascii")

    return (
        f"{ALGORITHM}${N}${R}${P}"
        f"${salt_encoded}${hash_encoded}"
    )


def verify_password(
    password: str,
    stored_password: str
) -> bool:

    try:
        algorithm, n, r, p, salt, original_hash = (
            stored_password.split("$")
        )

        if algorithm != ALGORITHM:
            return False

        if (int(n), int(r), int(p)) != (N, R, P):
            return False

        salt = base64.b64decode(
            salt,
            altchars=b"-_",
            validate=True
        )

        original_hash = base64.b64decode(
            original_hash,
            altchars=b"-_",
            validate=True
        )

        if len(salt) != SALT_SIZE:
            return False

        if len(original_hash) != KEY_LENGTH:
            return False

        new_hash = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=N,
            r=R,
            p=P,
            dklen=KEY_LENGTH
        )

        return hmac.compare_digest(
            new_hash,
            original_hash
        )

    except (ValueError, TypeError, UnicodeError):
        return False