"""Deterministic DEMO commerce values (price, stock, discount, popularity).

Nothing here is a real store offer. Prices in the catalogue are Saudi riyals
derived from a US reference price x 3.75 (the fixed SAR/USD peg), rounded to
a whole riyal. Stock, discounts and popularity are pseudo-random but stable
(seeded by the product id) so the demo behaves the same on every run.
"""
import hashlib

SAR_PER_USD = 3.75


def _seed(pid, salt):
    return int(hashlib.sha256((salt + pid).encode()).hexdigest()[:8], 16)


def apply(p, usd, fallback_sar=None):
    """Add price/stock/off/pop/featured to product dict p (in place)."""
    if usd is not None:
        p["price"] = int(round(usd * SAR_PER_USD))
        p["priceBasis"] = "usd"
    else:
        p["price"] = int(fallback_sar)
        p["priceBasis"] = "demo"
    s = _seed(p["id"], "stock")
    p["stock"] = 0 if s % 23 == 0 else (2 if s % 11 == 0 else 4 + s % 21)
    o = _seed(p["id"], "off") % 100
    p["off"] = 0 if p["price"] == 0 else (10 if o < 12 else 15 if o < 20 else 20 if o < 25 else 0)
    p["pop"] = 40 + _seed(p["id"], "pop") % 60
    return p
