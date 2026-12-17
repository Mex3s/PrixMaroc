"""Conservative rules for a small, known catalogue. Unknown configurations are skipped."""
import re
import unicodedata
from decimal import Decimal

ACCESSORY = re.compile(r'\b(coque|case|cover|chargeur|charger|cable|protector|verre|housse|etui|protection|remote|telecommande)\b')


def clean(value):
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    value = re.sub(r"[^a-z0-9]+", " ", value).strip()
    value = re.sub(r"iphone\s*(\d+)", r"iphone \1", value)
    value = re.sub(r"(\d+)\s*(gb|go)\b", r"\1gb", value)
    return re.sub(r"\b(pro|max|plus|ultra)(?=\d)", r"\1 ", value)


def centimes(value):
    amount = re.sub(r"\s*(mad|dh|dhs)\s*$", "", value.strip(), flags=re.I)
    if not re.fullmatch(r"(?:\d+|\d{1,3}(?:[\s.]\d{3})+)(?:[.,]\d{1,2})?", amount):
        raise ValueError("Unrecognized MAD amount")
    amount = re.sub(r"\s|\.(?=\d{3}(?:[.,]|$))", "", amount).replace(",", ".")
    result = int(Decimal(amount) * 100)
    if not 0 < result <= 100_000_000:
        raise ValueError("Invalid price")
    return result


def identify(title, category):
    t = clean(title)
    if ACCESSORY.search(t):
        return None
    if category == "phone":
        m = re.fullmatch(r"(?:apple )?iphone (\d{2})( pro max| pro| plus|e)? (\d+)gb", t)
        if m:
            number, variant, storage = m.groups()
            return "iPhone " + number + (variant or "").title(), storage + " GB"
        m = re.fullmatch(r"(?:samsung )?galaxy s(\d{2})( ultra| plus)? (\d+)gb", t)
        if m:
            number, variant, storage = m.groups()
            return "Galaxy S" + number + (variant or "").title(), storage + " GB"
    if category == "TV" and re.fullmatch(r"samsung (?:tv )?55du7000(?: tv)?", t):
        return "Samsung 55DU7000", "55 in"
    if category == "laptop" and re.fullmatch(r"lenovo thinkpad t14 gen 3 i5 16gb 512gb", t):
        return "ThinkPad T14 Gen 3", "i5 / 16 GB / 512 GB"
    return None


def match(row, query, category, condition):
    if row["category"] != category or row["condition"] not in {"used", "new"}:
        return None
    if condition != "all" and row["condition"] != condition:
        return None
    product = identify(row["title"], category)
    if not product:
        return None
    model, variant = product
    words = set(clean(query).split())
    if not words or not words.issubset(clean(row["title"] + " " + model + " " + variant).split()):
        return None
    # A specific iPhone request should not silently bring in a Pro or Pro Max.
    target = re.search(r"\biphone \d{2}e?(?: pro max| pro| plus)?\b", clean(query))
    if target and target.group() != clean(model):
        return None
    return model, variant, row["condition"]
