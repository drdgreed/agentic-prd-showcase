"""Tokens to US dollars at list price, from the one table in pricing.yaml (C-0088). A model the table does not price is
"cost unavailable" (None), never a guess; the warning is logged once per model."""
import yaml

import paths
import protocol

PRICES_FILE = paths.SERVICE_DIR / 'pricing.yaml'
UNAVAILABLE = 'cost unavailable'
_warned = set()


def load(path=PRICES_FILE):
    """{model id: (input, output)} in dollars per million tokens; a blank or non-numeric price leaves the model out."""
    with open(str(path), encoding='utf-8') as f:
        rows = (yaml.safe_load(f) or {}).get('models') or {}
    table = {}
    for model, p in rows.items():
        p = p if isinstance(p, dict) else {}
        pair = (p.get('input'), p.get('output'))
        if all(isinstance(x, (int, float)) and not isinstance(x, bool) and x >= 0 for x in pair):
            table[model] = pair
    return table


def cost(model, tokens_in, tokens_out, table=None):
    """Dollars for these tokens, or None when the model has no price."""
    table = load() if table is None else table
    if model not in table:
        if model not in _warned:
            _warned.add(model)
            protocol.log.warning('pricing: no list price for model %r in pricing.yaml; its cost is shown as unavailable', model)
        return None
    pin, pout = table[model]
    return round((tokens_in * pin + tokens_out * pout) / 1_000_000, 4)
