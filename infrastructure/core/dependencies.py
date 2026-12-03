from typing import Annotated

from fastapi import Depends

from infrastructure.core.config import Settings, get_settings


SettingsDep = Annotated[
    Settings,
    Depends(get_settings)
]