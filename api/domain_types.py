"""Small shared types with no heavy imports, so light modules can use them."""

from typing import Literal

# Whether the client has chosen the technology or left it open.
TechnologyStatus = Literal["chosen", "open"]
