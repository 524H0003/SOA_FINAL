"""Vietnam phone number validation and normalization helper (BR-001)."""

import re

_VN_PHONE_PATTERN = re.compile(r"^(?:\+84|84|0)(3|5|7|8|9)\d{8}$")


class PhoneNormalizer:
    """Validate and normalize Vietnam mobile phone numbers to local 10-digit '0...' format."""

    @staticmethod
    def normalize(raw_phone: str | None) -> str | None:
        """Normalize a Vietnam phone number or raise ValueError when invalid."""
        if raw_phone is None:
            return None
        cleaned = re.sub(r"[\s.\-()]", "", raw_phone.strip())
        if not cleaned:
            return None
        if not _VN_PHONE_PATTERN.match(cleaned):
            raise ValueError("Invalid Vietnam phone number format")
        if cleaned.startswith("+84"):
            return f"0{cleaned[3:]}"
        if cleaned.startswith("84"):
            return f"0{cleaned[2:]}"
        return cleaned
