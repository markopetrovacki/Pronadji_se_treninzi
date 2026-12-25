"""Pretraga bez kvačica: „Đorđević“ se nalazi i kad neko upiše „dordevic“ ili „djordjevic“."""

from sqlalchemy import func, or_


def plain(text):
    return func.replace(func.translate(func.lower(text), "čćšžđ", "ccszd"), "dj", "d")


def has_word(word: str, *columns):
    """Uslov za upit: reč postoji bar u jednoj koloni."""
    # strpos, a ne LIKE, pa znakovi % i _ nemaju posebno značenje
    return or_(*(func.strpos(plain(column), plain(word)) > 0 for column in columns))
