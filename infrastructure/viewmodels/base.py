"""Common view models for server-rendered pages."""

from dataclasses import dataclass, field
from typing import Any, Mapping


@dataclass(frozen=True, slots=True)
class PageViewModel:
    """Data required by a Jinja2 page template.

    ``extra`` contains page-specific presentation data. Reserved fields such as
    ``title`` and ``active_page`` are always controlled by this view model.
    """

    title: str
    active_page: str
    description: str | None = None
    extra: Mapping[str, Any] = field(default_factory=dict)

    def to_context(self) -> dict[str, Any]:
        """Return a dictionary suitable for Jinja2Templates context."""
        context = dict(self.extra)
        context["title"] = self.title
        context["active_page"] = self.active_page

        if self.description is not None:
            context["description"] = self.description

        return context
