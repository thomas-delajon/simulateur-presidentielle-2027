#!/usr/bin/env python3
"""Refresh polling averages without replacing official source snapshots."""
import json
import math
import re
import unicodedata
import urllib.request
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://github.com/MieuxVoter/presidentielle2027"
FEED = "https://raw.githubusercontent.com/MieuxVoter/presidentielle2027/refs/heads/main/presidentielle2027.json"


def name_key(name):
    """Match spelling variants without treating a different name as the same candidate."""
    if not isinstance(name, str):
        return ""
    name = "".join(c for c in unicodedata.normalize("NFD", name.casefold())
                   if not unicodedata.combining(c))
    return re.sub(r"[\s\-‐‑’']+", " ", name).strip()


def lineup(names):
    keys = [name_key(n) for n in names]
    # Reject an ambiguous lineup rather than merging two distinct entries.
    return frozenset(keys) if all(keys) and len(set(keys)) == len(keys) else None


def collect(upstream, today):
    hypotheses = {h["id"]: lineup(h.get("candidates", [])) for h in upstream.get("hypotheses", [])}
    polls = upstream.get("polls", [])
    if not hypotheses or not polls:
        raise ValueError("Flux amont incomplet : aucune donnée locale écrasée.")
    cutoff = today - timedelta(days=180)
    by_lineup = {}
    seen = set()
    for poll in polls:
        if poll.get("tour") != "1er Tour":
            continue
        expected = hypotheses.get(poll.get("hypothese"))
        if not expected:
            continue
        rows = [r for r in poll.get("candidats", []) if r.get("intentions") is not None]
        if lineup([r.get("candidat") for r in rows]) != expected:
            continue
        try:
            end = date.fromisoformat(poll["fin_enquete"])
            sample = float(poll["echantillon"])
            values = {name_key(r["candidat"]): float(r["intentions"]) for r in rows}
        except (KeyError, TypeError, ValueError):
            continue
        if not (cutoff <= end <= today and math.isfinite(sample) and sample > 0):
            continue
        if any(not math.isfinite(v) or not 0 <= v <= 100 for v in values.values()):
            continue
        # The feed is rounded; small deviations are fine, partial results are not.
        if not math.isclose(sum(values.values()), 100, abs_tol=1):
            continue
        try:
            start = date.fromisoformat(poll.get("debut_enquete", ""))
        except (TypeError, ValueError):
            start = end
        poll_id = poll.get("poll_id")
        if poll_id and (expected, poll_id) in seen:
            continue
        if poll_id:
            seen.add((expected, poll_id))
        by_lineup.setdefault(expected, []).append((end, min(start, end), sample, poll.get("institut"), values))
    return by_lineup


def refresh(snapshot, catalog, upstream, today):
    by_lineup = collect(upstream, today)
    configs = snapshot["configurations"]
    rolling = {c["automaticFor"]: c for c in configs if c.get("automaticFor")}
    default_id = snapshot["defaultConfiguration"]
    updated = []
    for reference in [c for c in configs if not c.get("automaticFor")]:
        cid = reference["id"]
        previous = rolling.get(cid)
        ids = reference["candidateIds"]
        names = {i: name_key(catalog[i]) for i in ids}
        observations = by_lineup.get(lineup(list(names.values())), [])
        if not observations:
            continue
        latest = max(entry[0] for entry in observations)
        known_ends = [date.fromisoformat(c["fieldEnd"]) for c in (reference, previous) if c and c.get("fieldEnd")]
        if known_ends and latest <= max(known_ends):
            continue
        weights = [math.exp(-math.log(2) * (latest - row[0]).days / 30)
                   * math.sqrt(row[2] / 1000) for row in observations]
        total = sum(weights)
        values = {i: round(sum(w * row[4][name] for w, row in zip(weights, observations)) / total, 1)
                  for i, name in names.items()}
        variant_id = previous["id"] if previous else f"auto-{cid}"
        fresh = {
            "id": variant_id,
            "automaticFor": cid,
            "label": f'Moyenne · {reference["label"]}',
            "candidateIds": sorted(ids, key=lambda i: -values[i]),
            "values": values,
            "pollCount": len(observations),
            "pollingInstitutes": len({row[3] for row in observations if row[3]}),
            "fieldStart": min(row[1] for row in observations if row[0] == latest).isoformat(),
            "fieldEnd": latest.isoformat(),
            "sourceDate": today.isoformat(),
            "sourceLabel": "Mieux Voter · moyenne pondérée, liste identique",
            "sourceUrl": SOURCE,
        }
        if previous:
            configs[configs.index(previous)] = fresh
        else:
            configs.insert(configs.index(reference) + 1, fresh)
        # A newer poll with a different lineup never changes the default scenario.
        if default_id in (cid, variant_id):
            snapshot["defaultConfiguration"] = variant_id
        updated.append(variant_id)
    if updated:
        snapshot["updatedAt"] = today.isoformat()
    return updated


def main():
    path = ROOT / "data/polls.json"
    local = json.loads(path.read_text(encoding="utf-8"))
    catalog = {c["id"]: c["name"] for c in json.loads(
        (ROOT / "data/candidates.json").read_text(encoding="utf-8"))["candidates"]}
    with urllib.request.urlopen(urllib.request.Request(
            FEED, headers={"User-Agent": "Presidentielle2027-Simulator/4.4"}), timeout=45) as response:
        upstream = json.load(response)
    updated = refresh(local, catalog, upstream, date.today())
    if not updated:
        print("Aucun terrain strictement plus récent avec la même liste ; instantanés conservés.")
        return
    path.write_text(json.dumps(local, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Moyennes mises à jour :", ", ".join(updated))


if __name__ == "__main__":
    main()
