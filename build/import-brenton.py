"""Build the native Brenton reading text from the pinned eBible USFM archive."""
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile

source = Path("build/cache/brenton-research/eng-Brenton_usfm.zip")
digest = "03e4fc1f728326e8924c40869eaeedbf3a2c19b4b134896a1c3b6f00f227db23"
if hashlib.sha256(source.read_bytes()).hexdigest() != digest:
    raise ValueError("Unexpected Brenton archive")

def reading(raw):
    # Remove apparatus before removing inline formatting. Retain added words.
    text = re.sub(r"\\(f|x) .*?\\\1\*", "", raw)
    text = re.sub(r"\\(?:sc|add)(?:\*| )", "", text)
    if "\\" in text:
        raise ValueError(text[:160])
    return text.strip()

books = []
with zipfile.ZipFile(source) as archive:
    for name in sorted(archive.namelist()):
        if not name.endswith(".usfm"):
            continue
        raw = archive.read(name).decode("utf-8-sig")
        code = raw.split()[1]
        if code in "FRT INT XXB XXC BAK OTH XXA".split():
            continue
        label = re.search(r"^\\h (.+)", raw, re.M)[1].strip()
        chapters = []
        for block in raw.split("\\c ")[1:]:
            number, *lines = block.splitlines()
            rows = []
            for line in lines:
                line = line.strip()
                if not line or line in (r"\p", r"\nb", r"\b", r"\d"):
                    continue
                if line.startswith(("\\d ", "\\p ")):
                    rows.append(["", reading(line[3:])])
                elif line.startswith("\\v "):
                    parts = line.split(maxsplit=2)
                    rows.append([parts[1], reading(parts[2]) if len(parts)>2 else ""])
                else:
                    raise ValueError((code, line[:100]))
            chapters.append(dict(n=number.strip(), rows=rows))
        books.append(dict(id=code, label=label, chapters=chapters))

counts = (len(books), sum(len(b["chapters"]) for b in books),
          sum(bool(v) for b in books for c in b["chapters"] for v,t in c["rows"]))
if counts != (53, 1117, 29005):
    raise ValueError(counts)
target = Path("data/brenton.js")
payload = ("window.MARANATHA_BRENTON=" + json.dumps(books, ensure_ascii=False,
           separators=(",", ":")) + ";\n").encode()
if "--check" in sys.argv:
    if target.read_bytes() != payload:
        raise ValueError("Brenton output differs")
else:
    target.write_bytes(payload)
print("Brenton books, chapters and numbered rows:", counts)
