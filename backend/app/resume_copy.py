"""Advisory checks for AI resume text. These heuristics do not verify every claim."""
import re
from collections import Counter
from functools import lru_cache

from . import resume as r

_TECH = list(r.PROSE_SKILLS) + [name for _, terms, _ in r.SKILL_GROUPS for name in terms.split("|")] + (
    "Kafka|Spark|Hadoop|Airflow|Terraform|Ansible|Jenkins|GraphQL|Firebase|Supabase|Figma|Jira|"
    "Snowflake|Databricks|Kubernetes|Docker|Nginx|RabbitMQ|Elasticsearch|Selenium|Cypress|Jest|"
    "microservices|serverless|blockchain|machine learning|deep learning|agile|scrum"
).split("|")
_AREAS = {"Frontend development", "Frontend frameworks", "Backend development"}
# Claims that change what the person says they did. Allowed only when the evidence uses them.
_CLAIMS = (
    "led lead leading managed managing mentored mentoring architected headed owned senior expert "
    "expertise extensive seasoned proven years award awarded team production enterprise clients "
    "increased reduced improved boosted accelerated doubled eliminated saved grew lowered users revenue sales leadership supervised "
    "customers certified deployed scalable secure real-time thousands millions"
).split()
_NUMBER_WORDS = "two three four five six seven eight nine ten dozen hundred thousand million".split()
_HEDGES = re.compile(r"\b(?:helped|assisted|contributed|team|planned|prototype|partially|not|never|only)\b", re.I)
_BAD = re.compile(r"https?://|\[|\]|<|>|##|\bTBD\b|\bX%", re.I)
_FIRST_PERSON = re.compile(r"\b(?:I|my|me|we|our)\b", re.I)


def _numbers(text):
    return Counter(n.replace(",", "") for n in re.findall(r"\d+(?:[.,]\d+)*(?:[%+x])?", text))


def _words(text):
    return set(re.findall(r"[a-z][a-z-]*", text.casefold()))


@lru_cache(maxsize=512)
def _pattern(term):
    aliases = [re.escape(r._norm(alias).strip()) for alias in r.job_skill_terms(term)]
    return re.compile(r"(?:^| )(?:" + "|".join(aliases) + r")(?= |$)")


def _has(normalized, term):
    return bool(_pattern(term).search(normalized))


def problem(text: str, evidence: str, extra_terms=()) -> str:
    """Return why the text is unsupported, or an empty string when it is acceptable."""
    if not text.strip() or _BAD.search(text) or _FIRST_PERSON.search(text):
        return "format"
    if not _numbers(text) <= _numbers(evidence):
        return "new number"
    words, known = _words(text), _words(evidence)
    if words & set(_NUMBER_WORDS) - known:
        return "new number"
    claims = (words & set(_CLAIMS)) - known
    if re.search(r"\b(?:seeking|aims to|hopes to)\b[^.!?]*\bteam\b", text, re.I) and text.lower().split().count("team") <= 1:
        claims.discard("team")
    if claims:
        return "new claim"
    new, old = r._norm(text), r._norm(evidence)
    for term in dict.fromkeys([*_TECH, *extra_terms]):
        if term in _AREAS:  # "backend endpoints" is description, not a new skill
            continue
        # Single letters and "Go" are ordinary English too; the name check below covers them.
        if len(term) > 2 and _has(new, term) and not _has(old, term):
            return f"new skill: {term}"
    # Names and acronyms (Kafka, AWS, NodeJS) must come from the evidence.
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        for index, token in enumerate(re.findall(r"[A-Za-z][A-Za-z0-9+#.]*", sentence)):
            token = token.rstrip(".")
            if token in ("API", "APIs") and re.search(r"\b(?:FastAPI|APIs?|endpoints?)\b", evidence, re.I):
                continue
            named = any(c.isupper() for c in token[1:]) or any(c in "+#0123456789" for c in token) \
                or (index > 0 and token[:1].isupper())
            if (named and not r.contains_term(evidence, token) and not r.contains_term(evidence, token.rstrip("s"))
                    and not any(_has(old, term) and _has(r._norm(token), term) for term in _TECH if len(term) > 2)):
                return f"new name: {token}"
    return ""


def apply_ai_copy(draft, guidance, source, role="", jd="", *, edit_projects=True, confirmed_facts=()):
    """Review is advisory. Never replace prose or rank entries by keyword overlap."""
    edits = {"summary": False, "projects": [], "experience": [], "warnings": [], "suggestions": []}
    # Job-description keywords are emphasis only and never factual evidence.
    extra = []

    def warn(field, reason):
        if reason:
            edits["warnings"].append(f"{field} — {reason}")

    def row_facts(section, row, keys, bullet_index):
        primary = row.get(keys[0], "")
        company = row.get("company", "") if section == "experience" else ""
        values = []
        for item in confirmed_facts:
            if item.get("section") != section or r._norm(item.get("entry", "")) != r._norm(primary):
                continue
            if item.get("company") and r._norm(item["company"]) != r._norm(company):
                continue
            if item.get("bullet_index") is not None and item.get("bullet_index") != bullet_index:
                continue
            if item.get("fact", "").strip():
                values.append(item["fact"].strip())
        return " ".join(values)

    for label in guidance.get("unmatched", []):
        warn(label, "check this entry against the original resume")
    summary = guidance.get("summary")
    if summary:
        checked = re.sub(re.escape(role), "the role", summary, count=1, flags=re.I) if role else summary
        kept = [sentence.strip() for sentence in re.split(r"(?<=[.!?])\s+", summary)
                if sentence.strip() and not problem(
                    re.sub(re.escape(role), "the role", sentence, count=1, flags=re.I) if role else sentence,
                    source, extra)]
        if kept:
            draft["summary"] = " ".join(kept)
            edits["summary"] = True
        if len(kept) != len(re.split(r"(?<=[.!?])\s+", summary)):
            warn("Summary", "unsupported sentence removed")
            edits["suggestions"].append({"section": "summary", "suggestion": summary})
        elif not kept:
            warn("Summary", problem(checked, source, extra) or "unsupported content; original retained")
            edits["suggestions"].append({"section": "summary", "suggestion": summary})
    elif "summary" in guidance and not draft.get("summary"):
        warn("Summary", "no AI summary returned")
    if not edit_projects:
        return edits

    for section, keys in (("projects", ("name",)), ("experience", ("title", "company"))):
        def identity(row):
            return tuple(r._norm(row.get(key, "")) for key in keys)

        rows = draft[section]
        generated = guidance.get(section, [])
        if section == "projects":
            generated = [item for item in generated if any(
                identity(row) == identity(item) for row in rows)]
        # Match named rows first. If the model paraphrased a title, use its
        # original slot only if that slot wasn't claimed by another entry.
        remaining = set(range(len(rows)))
        by_index = {}
        for index, item in enumerate(generated):
            match = next((i for i in sorted(remaining) if identity(rows[i]) == identity(item)), None)
            if match is not None:
                by_index[index] = match
                remaining.remove(match)
        for index, position in by_index.items():
            row = rows[position]
            bullets = generated[index].get("bullets", [])
            label = row.get("name") or row.get("company") or row.get("title")
            old = row.get("bullets", [])
            if len(old) != len(bullets):
                warn(label, "bullet count changed")
                edits["suggestions"].append({"section": section, "entry": label, "bullets": bullets})
                continue
            if not bullets:
                continue
            for n, bullet in enumerate(bullets):
                fact = old[n] if n < len(old) else ""
                evidence = " ".join([row.get("tech", ""), *(row.get(k, "") for k in keys), fact,
                                     row_facts(section, row, keys, n)])
                reason = problem(bullet, evidence, extra)
                if fact and _HEDGES.findall(fact.lower()) != _HEDGES.findall(bullet.lower()):
                    reason = "check attribution"
                warn(f"{label} · bullet {n + 1}", reason)
            accepted = []
            for n, bullet in enumerate(bullets):
                fact = old[n]
                evidence = " ".join([row.get("tech", ""), *(row.get(k, "") for k in keys), fact,
                                     row_facts(section, row, keys, n)])
                reason = problem(bullet, evidence, extra)
                if fact and _HEDGES.findall(fact.lower()) != _HEDGES.findall(bullet.lower()):
                    reason = "check attribution"
                if reason:
                    accepted.append(fact)
                    edits["suggestions"].append({"section": section, "entry": label,
                                                 "bullet_index": n, "suggestion": bullet})
                else:
                    accepted.append(bullet)
            row["bullets"] = accepted
            if section == "projects":
                row["description"] = " ".join(accepted)
            edits[section].append(label)
        for i in sorted(remaining):
            if rows[i].get("bullets"):
                warn(rows[i].get("name") or rows[i].get("title"), "no AI bullets returned, original retained")
    # Keep every skill the candidate listed; drop only names the resume never mentions.
    listed = [item.strip() for line in r._listed_resume_skills(source).splitlines()
              for item in re.split(r"[,|;•]", line.split(":", 1)[-1]) if item.strip(" -")]
    for group in draft.get("skills", []):
        group["items"] = [skill for skill in group["items"] if r.contains_term(source, skill)]
    have = {r._norm(skill) for group in draft.get("skills", []) for skill in group["items"]}
    draft["skills"] = [group for group in draft.get("skills", []) if group["items"]]
    r.regroup_skills(draft, [skill.strip(" -") for skill in listed if r._norm(skill.strip(" -")) not in have])
    return edits
