from typing import Generic, TypeVar

from pydantic import BaseModel, Field


T = TypeVar("T")


class MessageResponse(BaseModel):
    """
    General response message.
    """

    message: str


class PaginationParams(BaseModel):
    """
    Pagination configuration.
    """

    page: int = Field(
        default=1,
        ge=1,
    )

    page_size: int = Field(
        default=20,
        ge=1,
        le=100,
    )

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


class PaginatedResponse(BaseModel, Generic[T]):
    """
    Generic paginated response.
    """

    items: list[T]

    total: int
    page: int
    page_size: int
    total_pages: int