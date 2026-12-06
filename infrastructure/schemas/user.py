from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    model_validator,
)


class UserBase(BaseModel):
    """
    Base schema for user data.
    """

    username: str = Field(
        min_length=3,
        max_length=50,
    )

    email: EmailStr


class UserCreate(UserBase):
    """
    Schema for creating a new user.
    """

    password: str = Field(
        min_length=8,
        max_length=128,
    )


class UserUpdate(BaseModel):
    """
    Schema for updating user information.
    All fields are optional.
    """

    username: str | None = Field(
        default=None,
        min_length=3,
        max_length=50,
    )

    email: EmailStr | None = None

    @model_validator(mode="after")
    def validate_non_null_fields(self):
        for field in ("username", "email"):
            if (
                field in self.model_fields_set
                and getattr(self, field) is None
            ):
                raise ValueError(
                    f"{field} cannot be null"
                )

        return self


class UserResponse(BaseModel):
    """
    Schema for returning user information.
    """

    id: int
    username: str
    email: EmailStr
    is_active: bool

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class UserLogin(BaseModel):
    """
    Schema for user authentication.
    """

    identifier: str = Field(
        min_length=1,
        max_length=255,
    )

    password: str = Field(
        min_length=1,
        max_length=128,
    )


class PasswordChange(BaseModel):
    """
    Schema for changing user password.
    """

    current_password: str = Field(
        min_length=1,
        max_length=128,
    )

    new_password: str = Field(
        min_length=8,
        max_length=128,
    )

    confirm_password: str = Field(
        min_length=8,
        max_length=128,
    )

    @model_validator(mode="after")
    def validate_passwords(self):
        if self.new_password != self.confirm_password:
            raise ValueError(
                "Passwords do not match"
            )

        if self.current_password == self.new_password:
            raise ValueError(
                "New password must be different"
            )

        return self