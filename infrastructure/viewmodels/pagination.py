"""Presentation model for pagination controls in HTML templates."""

from dataclasses import asdict, dataclass


@dataclass(frozen=True, slots=True)
class PaginationViewModel:
    """Pagination information and navigation flags for a template."""

    total: int
    page: int
    page_size: int
    total_pages: int
    has_previous: bool
    has_next: bool
    previous_page: int | None
    next_page: int | None

    @classmethod
    def build(
        cls,
        *,
        total: int,
        page: int,
        page_size: int,
    ) -> "PaginationViewModel":
        """Build pagination state from query results and requested page."""
        if total < 0:
            raise ValueError("total cannot be negative")
        if page < 1:
            raise ValueError("page must be at least 1")
        if page_size < 1:
            raise ValueError("page_size must be at least 1")

        total_pages = (total + page_size - 1) // page_size
        has_previous = page > 1
        has_next = page < total_pages

        return cls(
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
            has_previous=has_previous,
            has_next=has_next,
            previous_page=page - 1 if has_previous else None,
            next_page=page + 1 if has_next else None,
        )

    def to_context(self) -> dict[str, int | bool | None]:
        """Return pagination values suitable for a Jinja2 template."""
        return asdict(self)
