"""Import the 2026-27 DemiDec materials from Dropbox into the portal.

    py scripts/import_materials_2026.py plan     # list what would be uploaded
    py scripts/import_materials_2026.py run      # create materials and upload

Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.import
(git-ignored; never printed). Safe to re-run: a material is matched by year + title, and a
file already recorded for a material is skipped.

Rules agreed with the user (2026-12-11):
  * Exams and quizzes: the combined PDF (students) and Word file (coaches).
    Answer guides are separate materials, so coaches can keep them from
    students.
  * Flashcards: "For the Screen" (both orders) and "For Cutting Out" only.
  * Impromptu Topics (IT): Impromptu Resource + impromptu flashcards.
  * Speech, Essay, Interview and Impromptu Resources are sold as part of
    Resource Guides (RGP), so they come with the Complete Course.
  * Not uploaded: USAD's own guides, contracts, drafts, Tests/ and Answers/
    single-quiz files, print-shop "For Publishing" PDFs, zips, CAD Super Quiz.
"""

from __future__ import annotations

import mimetypes
import re
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import quote

import requests

ROOT = Path.home() / "World Scholar's Cup Dropbox" / "Josephine Richstad" / "2026 DemiDec Bot"
REPO = Path(__file__).resolve().parent.parent
# PDFs made here from Word files that had no PDF (outside Dropbox).
CONVERTED = Path.home() / "Projects" / "_Archive" / "portal-import-2026" / "converted"
YEAR = 2026

# folder, subject slug, name used in file names, name for titles, flashcard prefix, flashcard code
SUBJECTS = [
    ("Art", "art", "Art", "Art", "Art", "ARF"),
    ("Econ", "economics", "Economics", "Economics", "Econ", "ECF"),
    ("LangLit", "language-and-literature", "Literature", "Language and Literature", "LangLit", "LLF"),
    ("Math", "math", "Mathematics", "Mathematics", None, None),
    ("Music", "music", "Music", "Music", "Music", "MUF"),
    ("Science", "science", "Science", "Science", "Science", "SCF"),
    ("SocSci", "social-science", "Social Science", "Social Science", "SocSci", "SSF"),
]

NEW_SUBJECTS = [
    ("all-subjects", "All Subjects", 8),
    ("speech-essay-interview", "Speech, Essay & Interview", 9),
]

NEW_TYPES = [
    ("workbook", "Workbook", 6),
    ("focused-quiz", "Focused Quizzes", 7),
    ("section-exam", "Section Exams", 8),
    ("leveled-exam", "Leveled Exams", 9),
    ("comprehensive-exam", "Comprehensive Exams", 10),
    ("powerpoint", "PowerPoint Lectures", 11),
    ("super-quiz-relay", "Super Quiz Relays", 12),
    ("competition-exam", "Mock Competition Exams", 13),
    ("demidanger", "DemiDanger", 14),
    ("listening-test", "Music Listening Tests", 15),
    ("impromptu", "Impromptu Topics", 16),
    ("essay-topics", "Essay Topics", 17),
    ("crunch-kit", "Super Quiz Crunch Kit", 18),
]

EXAM_KINDS = [
    # folder, file-name stem, resource type, product code, title word
    ("Focused Quiz", "Focused Quizzes", "focused-quiz", "FQP", "Focused Quizzes"),
    ("Section Exam", "Section Exam", "section-exam", "SEP", "Section Exams"),
    ("Leveled Exam", "Leveled Exam", "leveled-exam", "LEP", "Leveled Exams"),
    ("Comprehensive Exam", "Comprehensive Exam", "comprehensive-exam", "CEP", "Comprehensive Exams"),
]


@dataclass
class Material:
    title: str
    subject: str
    rtype: str
    code: str
    files: list[Path] = field(default_factory=list)
    description: str | None = None


def is_answers(p: Path) -> bool:
    n = p.name.lower()
    return "answer" in n


def top_files(folder: Path, exts=(".pdf", ".docx")) -> list[Path]:
    if not folder.is_dir():
        return []
    return sorted(p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in exts)


def must(path: Path) -> Path:
    if not path.is_file():
        raise SystemExit(f"Missing expected file: {path}")
    return path


def build() -> list[Material]:
    out: list[Material] = []

    for folder, slug, fname, title, fc_prefix, fc_code in SUBJECTS:
        d = ROOT / folder

        # Resource guide
        rg = Material(f"{title} Resource Guide", slug, "resource-guide", "RGP")
        rg.files += [p for p in top_files(d) if p.stem.endswith("Resource") and "Listening" not in p.stem]
        if folder == "Music":
            rg.files.append(must(d / "Music Resource - Listening Guides.docx"))
        out.append(rg)

        # Power guide
        out.append(Material(f"{title} Power Guide", slug, "power-guide", "PGP",
                            [p for p in top_files(d) if p.stem.endswith("Power Guide")]))

        # Cram kit: subject PDF (not the "nc" variant) + Word source
        ck = Material(f"{title} Cram Kit", slug, "cram-kit", "CKP",
                      [p for p in top_files(d, (".pdf",)) if p.stem.endswith("Cram Kit")])
        word = ROOT / "Crunch Kit" / f"{fname} Cram Kit.docx"
        if word.is_file():
            ck.files.append(word)
        out.append(ck)

        # PowerPoint lectures
        out.append(Material(f"{title} PowerPoint Lectures", slug, "powerpoint", "PPT",
                            sorted(p for p in d.iterdir() if p.suffix.lower() == ".pptx" and "PowerPoint" in p.name)))

        # Exams and quizzes: combined files at the top of each folder
        for kfolder, stem, rtype, code, word_title in EXAM_KINDS:
            if folder == "Math":
                # Math/Ready holds PDFs plus two Word versions of some keys;
                # the underscore-named files are the reviewed Word sources.
                src = [p for p in top_files(d / "Ready") + top_files(d)
                       if word_title.split()[0] in p.name and ("Exam" in p.name or "Quiz" in p.name)
                       and "Competition" not in p.name
                       and (p.suffix.lower() == ".pdf" or "_" in p.name)]
            else:
                # Only the combined files ("1-40", "1-5"), not stray drafts.
                src = [p for p in top_files(d / kfolder)
                       if stem.split()[0] in p.name and re.search(r"\d+-\d+", p.name)]
            q = [p for p in src if not is_answers(p)]
            a = [p for p in src if is_answers(p)]
            if q:
                out.append(Material(f"{title} {word_title}", slug, rtype, code, q))
            if a:
                out.append(Material(f"{title} {word_title} Answer Guides", slug, rtype, code, a))

        if folder != "Math":
            # Workbooks (DemiDrills)
            dd = ROOT / "DemiDrills"
            out.append(Material(f"{title} DemiDrills", slug, "workbook", "WBP", [
                must(dd / f"{fname} DemiDrills (no answers).pdf"),
                must(dd / "_no answer key (docx)" / f"{fname} DemiDrills (no answers).docx"),
            ]))
            ans = [must(dd / f"{fname} DemiDrills.docx")]
            if (d / f"{fname} DemiDrills.pdf").is_file():
                ans.insert(0, d / f"{fname} DemiDrills.pdf")
            out.append(Material(f"{title} DemiDrills Answer Key", slug, "workbook", "WBP", ans))

            # Flashcards
            fcd = ROOT / "Flashcards"
            out.append(Material(f"{title} Flashcards", slug, "flashcards", fc_code, [
                must(fcd / f"{fc_prefix} Flashcards For the Screen Card Order.pdf"),
                must(fcd / f"{fc_prefix} Flashcards For the Screen Random Order.pdf"),
                must(fcd / f"{fc_prefix} Flashcards For Cutting Out.pdf"),
            ]))

            # DemiDanger boards for this subject
            boards = sorted((ROOT / "DemiDanger" / "Boards").glob(f"{fc_prefix} [0-9]*.pptx"))
            if boards:
                out.append(Material(f"{title} DemiDanger", slug, "demidanger", "JEP", boards))

    # ---- Music listening tests ----
    lq = ROOT / "Music" / "Listening Quiz"
    out.append(Material("Music Listening Tests", "music", "listening-test", "MLT",
                        [p for p in top_files(lq) if not is_answers(p)] + sorted(lq.glob("*.mp3"))))
    out.append(Material("Music Listening Tests Answer Guides", "music", "listening-test", "MLT",
                        [p for p in top_files(lq) if is_answers(p)]))

    # ---- All-subject products ----
    boards = ROOT / "DemiDanger" / "Boards"
    out.append(Material("Mixed-Subject DemiDanger", "all-subjects", "demidanger", "JEP",
                        sorted(boards.glob("Mixed [0-9]*.pptx")) + sorted(boards.glob("*Master Tables.docx"))))

    out.append(Material("Super Quiz Relays", "all-subjects", "super-quiz-relay", "SQR",
                        sorted((ROOT / "Relays").glob("Super Quiz Relay [0-9]*.pptx"))))

    for level in ("Bronze", "Silver", "Gold"):
        d = ROOT / "Competition Exams" / level / f"{level} Competition Exam"
        files = [p for p in sorted(d.iterdir()) if p.is_file() and p.suffix.lower() in (".pdf", ".docx", ".pptx", ".mp3")]
        out.append(Material(f"{level} Mock Competition Exam", "all-subjects", "competition-exam", "COMP",
                            [p for p in files if not is_answers(p)]))
        out.append(Material(f"{level} Mock Competition Exam Answer Guides", "all-subjects", "competition-exam", "COMP",
                            [p for p in files if is_answers(p)]))

    # The mock competitions' math section exists only in Word; a PDF copy is
    # made from it before upload (see CONVERTED below).
    mr = ROOT / "Math" / "Ready"
    out.append(Material("Mock Competition Math Exams", "math", "competition-exam", "COMP", [
        CONVERTED / "Math Competition Exams 1-3.pdf", must(mr / "Math_Competition_Exams_01-03.docx")]))
    out.append(Material("Mock Competition Math Exams Answer Keys", "math", "competition-exam", "COMP", [
        CONVERTED / "Math Competition Exams 1-3 Answer Keys.pdf",
        must(mr / "Math_Competition_Exam_Answer_Keys_01-03.docx")]))

    ck = ROOT / "Crunch Kit"
    out.append(Material("Super Quiz Crunch Kit", "all-subjects", "crunch-kit", "SQCK", [
        must(ck / "Super Quiz Crunch Kit (2026).pdf"), must(ck / "Super Quiz Crunch Kit (2026).docx")]))

    sei = ROOT / "Speech, Essay & Interview"
    fcd = ROOT / "Flashcards"
    for name in ("Speech", "Essay", "Interview", "Impromptu"):
        out.append(Material(f"{name} Resource", "speech-essay-interview", "resource-guide", "RGP",
                            [must(sei / f"{name} Resource.pdf")]))
    out.append(Material("Impromptu Topics", "speech-essay-interview", "impromptu", "IT", [
        must(sei / "Impromptu Resource.pdf"),
        must(fcd / "Speech Impromptu For the Screen Card Order.pdf"),
        must(fcd / "Speech Impromptu For the Screen Random Order.pdf"),
        must(fcd / "Speech Impromptu For Cutting Out.pdf"),
    ]))
    out.append(Material("Practice Essay Topics", "speech-essay-interview", "essay-topics", "ET",
                        [must(sei / "Essay Topics.pdf")]))

    for m in out:
        if not m.files:
            raise SystemExit(f"No files found for {m.title}")
    return out


def file_type(p: Path) -> str:
    ext = p.suffix.lower()
    if ext in (".mp3", ".m4a", ".wav"):
        return "audio"
    return "pdf" if ext == ".pdf" else "docx" if ext == ".docx" else "other"


def plan(materials: list[Material]) -> None:
    total = 0
    biggest = 0.0
    for m in materials:
        print(f"{m.code:5} {m.subject:24} {m.title}")
        for p in m.files:
            mb = p.stat().st_size / 1048576
            total += p.stat().st_size
            biggest = max(biggest, mb)
            print(f"        {mb:7.1f} MB  {p.relative_to(ROOT) if p.is_relative_to(ROOT) else p}")
    nfiles = sum(len(m.files) for m in materials)
    print(f"\n{len(materials)} materials, {nfiles} files, {total / 1073741824:.2f} GB, largest {biggest:.0f} MB")


# ---------------- upload ----------------

# The live portal project. .env.local points at a local test database, so
# the import reads the live address and service key from .env.import
# (git-ignored) and refuses any other project.
LIVE_URL = "https://gmsqokjuyxwskfjtsnpa.supabase.co"


def env() -> tuple[str, str]:
    vals = {}
    for line in (REPO / ".env.import").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            vals[k.strip()] = v.strip().strip('"')
    url = vals.get("SUPABASE_URL", "").rstrip("/")
    key = vals.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if url != LIVE_URL:
        raise SystemExit(f".env.import must set SUPABASE_URL={LIVE_URL}")
    if len(key) < 30:
        raise SystemExit(".env.import has no SUPABASE_SERVICE_ROLE_KEY yet")
    return url, key


class Api:
    def __init__(self) -> None:
        self.url, key = env()
        self.s = requests.Session()
        self.s.headers.update({"apikey": key, "Authorization": f"Bearer {key}"})

    def rest(self, method: str, table: str, params=None, body=None, prefer=None):
        headers = {"Prefer": prefer} if prefer else {}
        r = self.s.request(method, f"{self.url}/rest/v1/{table}", params=params, json=body,
                           headers=headers, timeout=60)
        if r.status_code >= 300:
            raise SystemExit(f"{method} {table} failed {r.status_code}: {r.text[:300]}")
        return r.json() if r.text else None

    def upload(self, path: str, local: Path) -> None:
        ctype = mimetypes.guess_type(local.name)[0] or "application/octet-stream"
        for attempt in range(4):
            with local.open("rb") as fh:
                r = self.s.post(f"{self.url}/storage/v1/object/materials/{quote(path)}", data=fh,
                                headers={"Content-Type": ctype, "x-upsert": "true"}, timeout=1800)
            if r.status_code < 300:
                return
            if r.status_code in (400, 413) and "size" in r.text.lower():
                raise SystemExit(f"Upload refused (too large?) for {local.name}: {r.text[:200]}")
            time.sleep(5 * (attempt + 1))
        raise SystemExit(f"Upload failed for {local.name}: {r.status_code} {r.text[:200]}")


def ensure_lookups(api: Api) -> tuple[str, dict, dict]:
    api.rest("POST", "subjects", params={"on_conflict": "slug"},
             body=[{"slug": s, "name": n, "sort_order": o} for s, n, o in NEW_SUBJECTS],
             prefer="resolution=ignore-duplicates")
    api.rest("POST", "resource_types", params={"on_conflict": "slug"},
             body=[{"slug": s, "name": n, "sort_order": o} for s, n, o in NEW_TYPES],
             prefer="resolution=ignore-duplicates")
    year = api.rest("GET", "years", params={"year": f"eq.{YEAR}", "select": "id"})
    if not year:
        raise SystemExit(f"Year {YEAR} not found")
    subjects = {r["slug"]: r["id"] for r in api.rest("GET", "subjects", params={"select": "id,slug"})}
    types = {r["slug"]: r["id"] for r in api.rest("GET", "resource_types", params={"select": "id,slug"})}
    return year[0]["id"], subjects, types


def run(materials: list[Material]) -> None:
    api = Api()
    year_id, subjects, types = ensure_lookups(api)
    for i, m in enumerate(materials, 1):
        found = api.rest("GET", "materials", params={
            "year_id": f"eq.{year_id}", "title": f"eq.{m.title}", "select": "id"})
        if found:
            mid = found[0]["id"]
        else:
            mid = api.rest("POST", "materials", body={
                "year_id": year_id, "subject_id": subjects[m.subject], "resource_type_id": types[m.rtype],
                "title": m.title, "product_code": m.code, "description": m.description,
                "is_headline": True,  # published to schools that bought it
            }, prefer="return=representation")[0]["id"]
        have = {r["filename"] for r in api.rest("GET", "files", params={
            "material_id": f"eq.{mid}", "select": "filename"})}
        for order, p in enumerate(m.files):
            if p.name in have:
                continue
            path = f"{YEAR}/{m.subject}/{mid}/{p.name}"
            print(f"[{i}/{len(materials)}] {m.title}: {p.name} ({p.stat().st_size / 1048576:.1f} MB)", flush=True)
            api.upload(path, p)
            api.rest("POST", "files", body={
                "material_id": mid, "filename": p.name, "storage_path": path,
                "file_type": file_type(p), "sort_order": order,
            })
    print("Done.")


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "plan"
    mats = build()
    if mode == "plan":
        plan(mats)
    elif mode == "run":
        run(mats)
    else:
        raise SystemExit("usage: plan | run")
