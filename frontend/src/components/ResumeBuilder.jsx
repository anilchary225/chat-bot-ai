import DraftReview from "./DraftReview";
import { preferredTemplate, resumeTemplates } from "./resumeTemplates";
import RequiredSkillProjection from "./RequiredSkillProjection";
import { useEffect, useMemo, useRef, useState } from "react";
import ResumePdfPreview from "./ResumePdfPreview";

const BASICS = [
  ["Full name", "name"], ["Email", "email"], ["Phone", "phone"],
  ["Location", "location"], ["LinkedIn URL", "linkedin"], ["GitHub URL", "github"],
  ["Portfolio URL", "website"], ["Contact note", "note"],
];
const EDUCATION = [["Degree or qualification", "degree"], ["School", "school"], ["Start date", "start"], ["End date", "end"], ["Grade or result", "score"]];
const EXPERIENCE = [["Job title", "title"], ["Employer", "company"], ["Start date", "start"], ["End date", "end"], ["Location", "location"], ["Work highlights", "bullets", true]];
const blank = () => ({
  resume: {
    name: "", template: preferredTemplate(), candidate_type: "fresher", headline: "", summary_title: "Professional Summary", summary: "",
    contact: { email: "", phone: "", location: "", linkedin: "", github: "", website: "", note: "" },
    education: [], skills: [], projects: [], experience: [], activities: [], certifications: [], personal: [],
  },
  job_description: "", target_role: "", page_mode: "auto", step: "basics",
});
export const resumeProfileOrder = {
  fresher: "Professional Summary → Education → Skills → Experience → Projects",
  experienced: "Professional Summary → Experience → Projects → Technical Skills → Education",
};

const stages = [["basics", "Contact and education"], ["projects", "Skills and experience"], ["review", "Review and export"]];
const emptyProject = { name: "", tech: "", live_url: "", bullets: [] };
const lines = (value) => value.split("\n");
const meaningful = (values) => values.filter((value) => value.trim());
const relevanceSections = { projects: "Projects", certifications: "Certificates", activities: "Activities" };

function RelevanceOptions({ matches, excluded, onToggle, onReset }) {
  return <section className="rb-option">
    <h4>Job relevance</h4>
    <p>Entries with more matches appear first in each section. Uncheck any item you want to leave out of this export.</p>
    {Object.entries(matches).map(([section, entries]) => entries.length > 0 && (
      <fieldset key={section} className="rb-entry">
        <legend>{relevanceSections[section]}</legend>
        {entries.map(({ entry, terms, index }) => (
          <label className="rb-field" key={index}>
            <span><input type="checkbox" checked={!excluded.has(entry)} onChange={() => onToggle(entry)} />{" "}
              {entry.name || entry.title}</span>
            <small>{!terms ? "Run the review again to check this edit" : terms.length ? `Matches: ${terms.map(({ term }) => term).join(", ")}` : "No direct job skill match found"}</small>
          </label>
        ))}
      </fieldset>
    ))}
    <button className="rt-ghost" type="button" onClick={onReset}>Include all entries again</button>
  </section>;
}

async function request(api, route, payload, method = "POST", signal) {
  const options = payload === undefined ? { signal } : {
    method, signal,
    ...(payload instanceof FormData ? { body: payload } : {
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    }),
  };
  const response = await fetch(`${api}/api/resume/${route}`, options);
  if (response.ok) return response;
  const data = await response.json().catch(() => ({}));
  throw new Error(typeof data.detail === "string" ? data.detail : "The resume request could not be completed.");
}

function SkillToggles({ options, skills, onToggle }) {
  return <div className="rb-actions">
    {options.map((skill) => {
      const selected = skills.some(({ items }) => items.some((item) => item.trim().toLowerCase() === skill.toLowerCase()));
      return <button type="button" key={skill} aria-pressed={selected} className="rb-skill-toggle"
        onClick={() => onToggle(skill)}>{skill} · {selected ? "Included" : "Off"}</button>;
    })}
  </div>;
}

function Field({ label, value = "", onChange, area, max = 180, placeholder }) {
  const Component = area ? "textarea" : "input";
  return (
    <label className="rb-field">
      <span>{label}</span>
      <Component className="rt-text" value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

function Rows({ title, singular, entries, fields, onChange }) {
  const replace = (index, row) => onChange(entries.map((current, i) => i === index ? row : current));
  return (
    <section className="rb-section">
      <div className="rb-bar">
        <h3>{title}</h3>
        <button type="button" className="rt-ghost" onClick={() => onChange([...entries, {}])}>Add {singular}</button>
      </div>
      {entries.map((row, index) => (
        <fieldset key={index} className="rb-entry">
          <legend>{singular} {index + 1}</legend>
          <div className="rb-grid">
            {fields.map(([label, key, area]) => (
              <Field key={key} label={label} area={area} max={area ? 1000 : 180}
                value={area ? (row[key] || []).join("\n") : row[key]}
                onChange={(value) => replace(index, { ...row, [key]: area ? lines(value) : value })} />
            ))}
          </div>
          <button type="button" className="rt-ghost" onClick={() => onChange(entries.filter((_, i) => i !== index))}>
            Remove {singular.toLowerCase()} {index + 1}
          </button>
        </fieldset>
      ))}
    </section>
  );
}

function ProjectBulletOptimizer({ role, project, value, onChange, skills, toggleSkill, api }) {
  const details = useRef(null);
  const [suggestions, setSuggestions] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(false);
  const [researchByName, setResearchByName] = useState(false);
  const [sourceExcerpt, setSourceExcerpt] = useState("");
  const [researchHint, setResearchHint] = useState("");
  const canResearch = !!project.live_url?.trim() || (researchByName && !!project.name?.trim());

  const optimize = async (confirmedContext = []) => {
    const confirming = confirmedContext.length > 0;
    const references = confirming ? suggestions?.references || [] : [];
    setBusy(true);
    setError("");
    setApplied(false);
    setSuggestions(null);
    try {
      const response = await request(api, "builder/project-optimize", {
        details: value.trim(), target_role: role || "",
        project_name: project.name || "",
        project_tools: project.tech || "",
        project_url: confirming ? "" : project.live_url || "",
        research_by_name: !confirming && researchByName,
        research_hint: confirming ? "" : researchHint.trim(),
        confirmed_context: confirmedContext,
      });
      const result = await response.json();
      setSuggestions(confirming ? { ...result, references, confirmedContext, researched: true } : result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return <section className="rb-coach">
    <label className="rb-field">
      <span>Project details or bullets</span>
      <textarea ref={details} className="rt-text" maxLength={3000} value={value} disabled={busy}
        placeholder="Describe what the project was for, what you built or tested, and what happened."
        onChange={(event) => {
          onChange(event.target.value);
          setSuggestions(null);
          setError("");
          setApplied(false);
        }} />
    </label>
    {project.live_url?.trim() ? (
      <p>If details are missing, Zenoxi can look up the public link above.</p>
    ) : !!project.name?.trim() && (
      <label className="rb-field">
        <span><input type="checkbox" checked={researchByName} disabled={busy}
          onChange={(event) => setResearchByName(event.target.checked)} /> Search online for this public project</span>
      </label>
    )}
    {researchByName && !project.live_url?.trim() && (
      <Field label="Public author or team (optional)" max={100} value={researchHint}
        onChange={setResearchHint} placeholder="A collaborator or organization named in a public source" />
    )}
    <div className="rb-actions">
      <button type="button" className="rt-primary" disabled={busy || (value.trim().length < 15 && !canResearch)} onClick={() => optimize()}>
        {busy ? "Reviewing project details…" : value.trim().length < 15 ? "Find project references" : "AI optimize bullets"}
      </button>
    </div>
    {error && <p className="rt-error" role="alert">{error}</p>}
    {suggestions && <div className="rb-suggestions">
      {!!suggestions.bullets.length && <div className="rb-option">
        <h4>{suggestions.model_assisted ? "AI-rewritten project bullets" : "Project bullets from your notes"}</h4>
        {!!suggestions.warnings?.length && <p role="status">{suggestions.warnings.join(" · ")}</p>}
        <ul>{suggestions.bullets.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul>
        <button type="button" className="rt-ghost" disabled={applied} onClick={() => {
          onChange(suggestions.bullets.join("\n"));
          setApplied(true);
        }}>Use these bullets</button>
        {applied && <p role="status">Bullets applied. You can edit them in the same field.</p>}
      </div>}
      {!!suggestions.references?.length && <div className="rb-option">
        <h4>Public project references</h4>
        <p>Confirm an excerpt only if it describes your project. Zenoxi will regenerate the suggested bullets for you to review.</p>
        <ul>{suggestions.references.map((reference) => <li key={reference.url}>
          <a href={reference.url} target="_blank" rel="noopener noreferrer">{reference.title}</a>
          {reference.snippet.split("\n").filter(Boolean).map((excerpt, index) => {
            const confirmed = suggestions.confirmedContext || [];
            return <div key={index}>
              <p>{excerpt}</p>
              <button type="button" className="rt-ghost"
                disabled={value.includes(excerpt) || confirmed.includes(excerpt) || confirmed.length >= 3 || excerpt.length > 700}
                onClick={() => optimize([...confirmed, excerpt])}>
                Confirm and regenerate bullets
              </button>
            </div>;
          })}
        </li>)}</ul>
      </div>}
      {suggestions.researched && !suggestions.references?.length && !suggestions.confirmedContext?.length && (
        <div className="rb-option">
          <p role="status">{suggestions.research_unavailable
            ? "The search providers didn’t respond. Your project notes are still available."
            : "The search didn’t find a public source that matches this project."}</p>
          {!!project.name?.trim() && <a className="rt-ghost" target="_blank" rel="noopener noreferrer"
            href={`https://www.google.com/search?${new URLSearchParams({ q: project.name.trim() })}`}>
            Search on Google
          </a>}
          <details>
            <summary>Add an excerpt from a public source</summary>
            <Field label="Excerpt that describes your project" area max={700}
              value={sourceExcerpt} onChange={setSourceExcerpt} />
            <button type="button" className="rt-ghost" disabled={!sourceExcerpt.trim()}
              onClick={() => optimize([sourceExcerpt.trim()])}>
              Confirm and regenerate bullets
            </button>
          </details>
        </div>
      )}
      {!!suggestions.prompts.length && <div className="rb-option">
        <h4>Optional details you could add</h4>
        <ul>{suggestions.prompts.map((prompt) => <li key={prompt}>{prompt}</li>)}</ul>
        <button type="button" className="rt-ghost" onClick={() => {
          details.current?.focus();
          details.current?.setSelectionRange(value.length, value.length);
        }}>Add details in the same field</button>
      </div>}
      {!!suggestions.tools.length && <div className="rb-tools">
        <p>Include tools from these bullets in Skills</p>
        <SkillToggles options={suggestions.tools} skills={skills} onToggle={toggleSkill} />
      </div>}
    </div>}
  </section>;
}

function Projects({ api, role, entries, onChange, skills, toggleSkill }) {
  const replace = (index, value) => onChange(entries.map((project, i) => i === index ? value : project));
  return (
    <section className="rb-section">
      <div className="rb-bar"><h3>Projects</h3>
        <button type="button" className="rt-ghost" onClick={() => onChange([...entries, { ...emptyProject, id: crypto.randomUUID() }])}>Add project</button>
      </div>
      {!entries.length && <details className="rb-coach">
        <summary>Need a project to practise?</summary>
        <p>Build a course-notes search page. Record the problem, what you built, and how you tested searches. Add it to your resume after you complete the work.</p>
      </details>}
      {entries.map((project, index) => (
        <fieldset className="rb-entry" key={project.id || index}>
          <legend>Project {index + 1}</legend>
          <div className="rb-grid">
            <Field label="Project name" value={project.name} onChange={(name) => replace(index, { ...project, name })} />
            <Field label="Tools you used" value={project.tech} onChange={(tech) => replace(index, { ...project, tech })} />
          </div>
          <Field label="Repository or demo URL (optional)" max={500} value={project.live_url} onChange={(live_url) => replace(index, { ...project, live_url })} />
          <ProjectBulletOptimizer api={api} role={role} project={project} value={(project.bullets || []).join("\n")}
            onChange={(value) => replace(index, { ...project, description: "", bullets: lines(value) })}
            skills={skills} toggleSkill={toggleSkill} />
          <button className="rt-ghost" type="button" onClick={() => onChange(entries.filter((_, i) => i !== index))}>Remove project {index + 1}</button>
        </fieldset>
      ))}
    </section>
  );
}

function missingSkills(analysis) {
  return [...new Set((analysis.evidence || []).filter(item => item.status === "not_yet")
    .flatMap(item => item.unsupported.length ? item.unsupported : [item.skill])
    .filter(skill => skill.toLowerCase() !== "testing"))];
}

export default function ResumeBuilder({ api, active, onTailor }) {
  const [draft, setDraft] = useState(blank);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState("Loading saved draft…");
  const [busy, setBusy] = useState("load");
  const [error, setError] = useState("");
  const [review, setReview] = useState(null);
  const [relevance, setRelevance] = useState(null);
  const [skillSuggestions, setSkillSuggestions] = useState(null);
  const [gapError, setGapError] = useState(false);
  const [importSource, setImportSource] = useState("");
  const [importFile, setImportFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [generation, setGeneration] = useState(null);
  const currentDraft = useRef(draft);
  currentDraft.current = draft;
  const [summaryError, setSummaryError] = useState("");
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const templateStyle = draft.resume.template || "classic";
  const setTemplateStyle = (template) => edit({ template });
  const heading = useRef(null);

  const load = async (signal) => {
    setBusy("load");
    setError("");
    try {
      const data = await (await request(api, "builder", undefined, "GET", signal)).json();
      setRevision(data.revision);
      setHasSavedDraft(Boolean(data.draft));
      setDraft(data.draft || blank());
      setState(data.draft ? "Saved draft restored" : "No saved draft yet");
      setReview(null);
      setRelevance(null);
      setSkillSuggestions(null);
      setImportFile(null);
      setImportSource("");
    } catch (err) {
      if (!signal?.aborted) {
        setDraft(blank());
        setError(err?.message || "Could not load saved draft.");
        setState("Not saved yet");
      }
    } finally {
      if (!signal?.aborted) setBusy("");
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [api]);

  useEffect(() => {
    const job = draft.job_description.trim();
    if (!active || !job) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const form = new FormData();
        form.append("job_description", job);
        const data = await (await request(api, "roles", form, "POST", controller.signal)).json();
        if (!controller.signal.aborted) setRoleSuggestions(data.roles || []);
      } catch {
        if (!controller.signal.aborted) setRoleSuggestions([]);
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, api, draft.job_description]);

  const change = (next) => {
    setDraft(next);
    setReview(null);
    if (next.job_description !== draft.job_description) {
      setRelevance(null);
      setRoleSuggestions([]);
    }
    setState("Unsaved changes");
  };
  const edit = (fields) => change({ ...draft, resume: { ...draft.resume, ...fields } });
  const move = (step) => {
    change({ ...draft, step });
    requestAnimationFrame(() => heading.current?.focus());
  };

  const perform = async (action, operation) => {
    setError("");
    setBusy(action);
    try {
      await operation();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const save = () => perform("save", async () => {
    const response = await request(api, "builder", { ...draft, revision }, "PUT");
    setRevision((await response.json()).revision);
    setHasSavedDraft(true);
    setState("Draft saved");
  });

  const importResume = () => perform("import", async () => {
    const form = new FormData();
    form.append("file", importFile);
    form.append("candidate_type", draft.resume.candidate_type);
    const data = await (await request(api, "builder/import", form)).json();
    data.resume.projects = data.resume.projects.map((project) => ({ ...project, id: crypto.randomUUID() }));
    data.resume.summary_title = "Professional Summary";
    change({ ...draft, resume: { ...data.resume, template: templateStyle }, step: "basics" });
    setRelevance(null);
    setSkillSuggestions(null);
    setImportSource(data.source_text);
    setImportFile(null);
    setState("Imported fields ready to review");
    heading.current?.focus();
  });

  const reviewDraft = () => perform("review", async () => {
    const data = await (await request(api, "builder/preview", { ...draft, resume: exportResume })).json();
    setReview(data);
    setGapError(false);
    if (data.analysis) setSkillSuggestions(previous => ({
      jd: draft.job_description, options: [...new Set([...(previous?.options || []), ...missingSkills(data.analysis)])],
    }));
  });

  // Keep the initial choices visible so an accidental confirmation can be undone.
  const reviewActive = active && draft.step === "review";
  useEffect(() => {
    if (!reviewActive || draft.job_description.trim().length < 30) return;
    const controller = new AbortController();
    setGapError(false);
    const form = new FormData();
    form.append("job_description", draft.job_description);
    form.append("builder_resume", JSON.stringify({ resume: currentDraft.current.resume }));
    request(api, "analyze", form, "POST", controller.signal)
      .then(response => response.json())
      .then(data => {
        if (!controller.signal.aborted) setSkillSuggestions({ jd: draft.job_description, options: missingSkills(data.analysis) });
      }).catch(() => { if (!controller.signal.aborted) setGapError(true); });
    return () => controller.abort();
  }, [reviewActive, api, draft.job_description]);

  const [relevanceVersion, refreshRelevance] = useState(0);
  const [relevanceError, setRelevanceError] = useState(null);
  const jd = draft.job_description;
  // Changing only the visual template should never trigger another relevance request.
  const { projects, experience, education, skills, certifications, activities, summary, candidate_type } = draft.resume;
  const sourceResume = useMemo(() => ({
    projects, experience, education, skills, certifications, activities, summary, candidate_type,
  }), [projects, experience, education, skills, certifications, activities, summary, candidate_type]);
  const checkRelevance = active && draft.step === "review" && jd.trim().length >= 30;
  useEffect(() => {
    if (!checkRelevance) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await request(api, "builder/relevance",
          { resume: sourceResume, job_description: jd }, "POST", controller.signal);
        const data = await response.json();
        if (controller.signal.aborted) return;
        const scores = Object.entries(data.sections).map(([section, rows]) => [
          section, new Map(rows.map((terms, index) => [sourceResume[section][index], terms])),
        ]);
        setReview(null);
        setRelevance((previous) => ({
          sourceResume, jd, scores, keywords: data.keywords, groups: data.groups,
          excluded: previous?.jd === jd ? previous.excluded : new Set(),
          disabledKeywords: previous?.jd === jd ? previous.disabledKeywords : new Set(),
        }));
        setRelevanceError(null);
      } catch {
        if (!controller.signal.aborted) setRelevanceError({ sourceResume, jd });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [api, checkRelevance, sourceResume, jd, relevanceVersion]);

  const toggleExportKeyword = (keyword) => {
    const disabledKeywords = new Set(relevance.disabledKeywords);
    if (disabledKeywords.has(keyword)) disabledKeywords.delete(keyword);
    else disabledKeywords.add(keyword);
    setRelevance({ ...relevance, disabledKeywords });
    setReview(null);
  };

  const toggleExportEntry = (entry) => {
    const excluded = new Set(relevance.excluded);
    if (excluded.has(entry)) excluded.delete(entry);
    else excluded.add(entry);
    setRelevance({ ...relevance, excluded });
    setReview(null);
  };

  const draftSummary = async (refine = false) => {
    setSummaryBusy(true);
    setSummaryError("");
    try {
      const data = await (await request(api, "builder/suggest-summary", {
        ...draft, refine_work: refine,
      })).json();
      if (currentDraft.current !== draft) {
        setSummaryError("Your draft changed. Generate again to use the latest details.");
        return;
      }
      const updated = { ...draft.resume, summary_title: data.summary_title, summary: data.summary };
      if (refine) {
        for (const section of ["projects", "experience"]) {
          const rows = draft.resume[section];
          if (rows.length !== data[section]?.length) {
            throw new Error("Complete or remove blank project and work entries before generating.");
          }
          updated[section] = data[section].map(({ source_index, bullets }) => ({
            ...rows[source_index], bullets,
          }));
        }
      }
      const next = { ...draft, target_role: draft.target_role.trim() || data.target_role, resume: updated };
      change(next);
      setGeneration({ previous: draft, next, assisted: data.model_assisted, warnings: data.ai_edits?.warnings });
      setRoleSuggestions(data.roles || []);
    } catch (err) {
      setSummaryError(err.message);
    } finally {
      setSummaryBusy(false);
    }
  };

  const download = (format) => perform(format, async () => {
    const file = format === "pdf" && preview?.resume === exportResume && preview.pageMode === pageMode
      ? preview.file : await (await request(api, format, { resume: exportResume, page_mode: pageMode })).blob();
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${draft.resume.name.trim().replace(/[^\p{L}\p{N}]+/gu, "_") || "resume"}.${format}`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  const toggleSkill = (skill) => {
    const groups = draft.resume.skills;
    const matches = (item) => item.trim().toLowerCase() === skill.toLowerCase();
    if (groups.some(({ items }) => items.some(matches))) {
      edit({ skills: groups.map((group) => ({ ...group, items: group.items.filter((item) => !matches(item)) })) });
      return;
    }
    const index = groups.findIndex((group) => group.group === "Technical skills");
    if (index < 0) {
      edit({ skills: [...groups, { group: "Technical skills", items: [skill] }] });
    } else {
      edit({ skills: groups.map((group, i) => i === index ? { ...group, items: [...group.items, skill] } : group) });
    }
  };

  const resume = draft.resume;
  const { exportResume, relevanceMatches } = useMemo(() => {
    if (!relevance || relevance.jd !== jd) return { exportResume: resume, relevanceMatches: {} };
    const next = { ...resume };
    const matches = {};
    for (const [section, scores] of relevance.scores) {
      const rows = resume[section].map((entry, index) => ({
        entry, index, terms: scores.get(entry),
      }));
      for (const row of rows) {
        row.score = (row.terms || []).reduce((sum, term) => sum + (term.required ? 2 : 1), 0);
      }
      rows.sort((a, b) => b.score - a.score);
      matches[section] = rows.filter(({ entry }) => entry.name?.trim() || entry.title?.trim());
      next[section] = rows.filter(({ entry }) => !relevance.excluded.has(entry)).map(({ entry }) => entry);
    }
    const key = (term) => term.trim().toLowerCase();
    const disabled = new Set([...relevance.disabledKeywords].map(key));
    next.skills = resume.skills.map((group) => ({
      ...group, items: group.items.filter((item) => !disabled.has(key(item))),
    }));
    const listed = new Set(next.skills.flatMap(({ items }) => items.map(key)));
    const additional = relevance.keywords.filter((keyword) => {
      const id = key(keyword);
      if (disabled.has(id) || listed.has(id)) return false;
      listed.add(id);
      return true;
    });
    for (const skill of additional) {
      const group = relevance.groups?.[skill] || "Engineering Practices";
      const existing = next.skills.find(row => row.group === group);
      if (existing) existing.items.push(skill);
      else next.skills.push({ group, items: [skill] });
    }
    return { exportResume: next, relevanceMatches: matches };
  }, [resume, relevance, jd]);
  const pageMode = draft.page_mode || "auto";
  const ready = !!exportResume.name.trim() && (exportResume.education.some((row) => row.degree?.trim() || row.school?.trim()) ||
    exportResume.projects.some((row) => row.name?.trim()) || exportResume.experience.some((row) => row.title?.trim()) ||
    exportResume.skills.some((group) => meaningful(group.items).length));
  useEffect(() => {
    if (!active || !ready || (preview?.resume === exportResume && preview.pageMode === pageMode && preview.version === previewVersion)) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await request(api, "pdf", { resume: exportResume, page_mode: pageMode }, "POST", controller.signal);
        const file = await response.blob();
        if (!controller.signal.aborted) setPreview({ file, resume: exportResume, pageMode, pages: Number(response.headers.get("X-Resume-Pages")), version: previewVersion });
      } catch {
        if (!controller.signal.aborted) setPreviewError({ resume: exportResume, pageMode, version: previewVersion });
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, api, ready, exportResume, pageMode, preview, previewVersion]);
  const previewFailed = ready && previewError?.resume === exportResume && previewError.pageMode === pageMode && previewError.version === previewVersion;
  const previewPending = ready && !previewFailed && (preview?.resume !== exportResume || preview.pageMode !== pageMode || preview.version !== previewVersion);
  const pageCount = !previewPending && !previewFailed ? preview?.pages || 0 : 0;
  const pageLimit = pageMode === "two" ? 2 : 1;
  const needsProjectDetails = exportResume.projects.some((project) => project.name?.trim() && !meaningful(project.bullets || []).length && !project.description?.trim());
  const relevanceFailed = relevanceError?.sourceResume === sourceResume && relevanceError.jd === jd;
  const relevancePending = checkRelevance && !relevanceFailed &&
    (relevance?.sourceResume !== sourceResume || relevance.jd !== jd);
  const canExport = !relevancePending && ready && !!pageCount && pageCount <= pageLimit && !needsProjectDetails && !busy;
  const suggestedSkills = skillSuggestions?.jd === draft.job_description ? skillSuggestions.options : [];
  const current = stages.findIndex(([key]) => key === draft.step);
  const hasEdits = state === "Unsaved changes" || state === "Imported fields ready to review";

  return (
    <section className="rb-builder" aria-label="Guided Resume Builder">
      <div className="rb-bar rb-top">
        <div><h2>Guided Resume Builder</h2><p role="status">{state}</p></div>
        <div className="rb-actions">
          <button type="button" className="rt-ghost" disabled={!!busy} onClick={() => {
            if ((hasEdits || hasSavedDraft) && !window.confirm("Start a blank draft? Your saved draft stays available until you save over it.")) return;
            change(blank());
            setImportFile(null);
            setImportSource("");
            setSkillSuggestions(null);
            setRelevance(null);
            setError("");
          }}>Start from scratch</button>
          {error && <button type="button" className="rt-ghost" disabled={!!busy} onClick={() => {
            if (!hasEdits || window.confirm("Replace your unsaved changes with the saved draft?")) load();
          }}>Reload saved draft</button>}
          <button type="button" className="rt-primary" onClick={save} disabled={!!busy || !hasEdits}>
            {busy === "save" ? "Saving…" : "Save draft"}
          </button>
        </div>
      </div>
      <nav className="rb-steps" aria-label="Builder steps">
        {stages.map(([key, label], index) => <button type="button" key={key} aria-current={key === draft.step ? "step" : undefined}
          className="rt-ghost" aria-label={label} disabled={!!busy} onClick={() => move(key)}>
            {index + 1}. <span className="rb-step-full">{label}</span>
            <span className="rb-step-short">{["Basics", "Work", "Review"][index]}</span>
          </button>)}
      </nav>
      {error && <p role="alert" className="rt-error">{error}</p>}
      <div className="rb-workspace">
        <fieldset className="rb-editor" disabled={!!busy || summaryBusy}>
          <legend className="sr-only">Resume editor</legend>
          <h3 tabIndex={-1} ref={heading}>{stages[current][1]}</h3>
          {draft.step === "basics" && <>
            <details className="rb-coach">
              <summary>Import a resume</summary>
              <p>Import fills editable fields. Review them against the original before saving or exporting.</p>
              <label className="rb-field"><span>Resume file</span>
                <input type="file" className="rt-text" accept=".pdf,.docx,.txt,.md"
                  onChange={(event) => setImportFile(event.target.files[0] || null)} />
              </label>
              <button type="button" className="rt-ghost" disabled={!importFile} onClick={() => {
                if ((hasEdits || hasSavedDraft || resume.name.trim()) && !window.confirm("Replace the current resume fields with this import?")) return;
                importResume();
              }}>{busy === "import" ? "Importing…" : "Import fields"}</button>
            </details>
            {importSource && <details className="rb-coach"><summary>Original resume text</summary><pre>{importSource}</pre></details>}
            <label className="rb-field"><span>Profile</span>
              <select className="rt-text" value={resume.candidate_type} onChange={(event) => edit({ candidate_type: event.target.value })}>
                <option value="fresher">Fresher</option><option value="experienced">Experienced</option>
              </select>
              <small>{resumeProfileOrder[resume.candidate_type]}</small>
            </label>
            <section className="rb-target-job" aria-label="Target job">
              <h3>Target job (optional)</h3>
              <p>Enter this whether you import a resume or build one from scratch. We’ll use it to shape the summary and check keyword fit.</p>
              <Field label="Target role" max={100} value={draft.target_role}
                onChange={(target_role) => change({ ...draft, target_role })}
                placeholder="Full Stack Developer" />
              <Field label="Job description (optional)" area max={30000} value={draft.job_description}
                onChange={(job_description) => change({ ...draft, job_description })}
                placeholder="Paste a job description to check keyword fit" />
              {!!roleSuggestions.length && <div className="rb-role-suggestions" aria-label="Suggested roles">
                <span>{draft.job_description.trim() ? "Suggested from the job description" : "Suggested from your resume"}</span>
                {roleSuggestions.map((suggestion) => <button type="button" className="rt-ghost" key={suggestion.title}
                  onClick={() => change({ ...draft, target_role: suggestion.title })}>
                  {suggestion.title}
                </button>)}
              </div>}
            </section>
            <div className="rb-grid">
              {BASICS.map(([label, key]) => <Field key={key} label={label} value={key === "name" ? resume.name : resume.contact[key]}
                onChange={(value) => key === "name" ? edit({ name: value }) : edit({ contact: { ...resume.contact, [key]: value } })} />)}
            </div>
            <Rows title="Education" singular="Education entry" entries={resume.education} fields={EDUCATION} onChange={(education) => edit({ education })} />
          </>}
          {draft.step === "projects" && <>
            <section className="rb-section">
              <div className="rb-bar"><h3>Skills</h3><button type="button" className="rt-ghost"
                onClick={() => edit({ skills: [...resume.skills, { group: "", items: [] }] })}>Add skill group</button></div>
              {resume.skills.map((group, index) => {
                const replace = (fields) => edit({ skills: resume.skills.map((current, i) => i === index ? { ...current, ...fields } : current) });
                return <fieldset className="rb-entry" key={index}>
                  <legend>Skill group {index + 1}</legend>
                  <Field label="Group name" value={group.group} onChange={(value) => replace({ group: value })} />
                  <Field label="Skills (comma separated)" max={900} value={group.items.join(", ")}
                    onChange={(value) => replace({ items: value.split(/,\s*/) })} />
                  <button className="rt-ghost" type="button" onClick={() => edit({ skills: resume.skills.filter((_, i) => index !== i) })}>Remove skill group {index + 1}</button>
                </fieldset>;
              })}
            </section>
            <Projects api={api} role={draft.target_role} entries={resume.projects} onChange={(projects) => edit({ projects })} skills={resume.skills} toggleSkill={toggleSkill} />
            <Rows title="Work experience (optional)" singular="Role" entries={resume.experience} fields={EXPERIENCE} onChange={(experience) => edit({ experience })} />
            <Rows title="Certifications (optional)" singular="Certification" entries={resume.certifications}
              fields={[["Certification name", "name"], ["Issuer", "issuer"]]} onChange={(certifications) => edit({ certifications })} />
          </>}
          {draft.step === "review" && <>
            {!!resume.headline && <Field label="Headline (optional)" value={resume.headline} onChange={(headline) => edit({ headline })} />}
            <DraftReview api={api} resume={resume} role={draft.target_role} jd={jd}
              disabled={!!busy || summaryBusy} onApply={edit} focusSkills={suggestedSkills}
              skills={<>
                {jd.trim().length < 30 ? <p>Add a job description in step 1 to compare skills.</p>
                  : gapError ? <p role="alert">Couldn’t load skill suggestions. Use Check draft below to retry.</p>
                  : !skillSuggestions ? <p role="status">Comparing your skills…</p>
                  : suggestedSkills.length ? <>
                    <p>Only add skills you’ve used. If the job lists alternatives, one is enough.</p>
                    <SkillToggles options={suggestedSkills} skills={resume.skills} onToggle={toggleSkill} />
                  </> : <p>No additional skills to confirm. Check the job requirements below.</p>}
                <p>Currently listed · {resume.skills.flatMap(group => group.items).join(", ") || "None"}</p>
              </>} />
            <div className="rb-summary-help">
              <button type="button" className="rt-primary" disabled={!ready || summaryBusy || !!relevance?.excluded.size}
                onClick={() => draftSummary(true)}>Generate summary and work bullets</button>
              <p>Uses your projects and experience to draft a summary and organize bullets for your target role.
                {!!relevance?.excluded.size && " Choose “Include all entries again” before regenerating."}</p>
              {generation?.next === draft && <div role="status">
                {generation.assisted ? "AI draft ready for review." : "Draft ready for review."}{" "}
                {!!generation.warnings?.length && <p>Check before exporting — {generation.warnings.join(" · ")}</p>}
                <button type="button" className="rt-ghost" onClick={() => {
                  change(generation.previous);
                  setGeneration(null);
                }}>Undo generation</button>
              </div>}
              {summaryError && <p className="rt-error" role="alert">{summaryError}</p>}

            </div>
            {!ready && <p>Add your name and at least one education, project, work, or skills entry to export.</p>}
            {needsProjectDetails && <p role="status">Add at least one bullet to each named project before exporting.</p>}
            {(pageCount > 1 || pageMode !== "auto") && <fieldset className="rb-entry">
              <legend>Resume length</legend>
              {pageMode === "auto" && <p>Your draft takes {pageCount} pages. Choose a length before exporting.</p>}
              <div className="rb-actions">
                {[["one", "One page"], ["two", "Up to two pages"]].map(([mode, label]) =>
                  <label key={mode}><input type="radio" name="resume-length" checked={pageMode === mode}
                    onChange={() => change({ ...draft, page_mode: mode })} /> {label}</label>)}
              </div>
              {pageCount > pageLimit && pageMode !== "auto" && <p role="status">
                The draft still takes {pageCount} pages at 8 pt. {pageMode === "one" ? "Choose up to two pages or shorten the draft." : "Shorten the draft to fit two pages."}
              </p>}
            </fieldset>}
            {checkRelevance && <div className="rb-summary-help">
              {relevancePending && <p role="status">Checking job relevance…</p>}
              {relevanceFailed && <button type="button" className="rt-ghost" onClick={() => {
                setRelevanceError(null);
                refreshRelevance((version) => version + 1);
              }}>Retry job relevance check</button>}
              {!!relevance?.keywords.length && <section className="rb-option">
                <h4>Include supported job keywords in Skills</h4>
                <p>These are included by default. Turn off any you want to omit from Skills in this export.</p>
                <div className="rb-actions">
                  {relevance.keywords.map((keyword) => <button key={keyword} type="button"
                    className="rb-skill-toggle" aria-pressed={!relevance.disabledKeywords.has(keyword)}
                    onClick={() => toggleExportKeyword(keyword)}>
                    {keyword} · {relevance.disabledKeywords.has(keyword) ? "Off" : "Included"}
                  </button>)}
                </div>
              </section>}
              {relevance?.scores.length === 0 && !relevancePending && <p>No job skills could be identified in the description.</p>}
              {Object.values(relevanceMatches).some((rows) => rows.length) &&
                <RelevanceOptions matches={relevanceMatches} excluded={relevance.excluded}
                  onToggle={toggleExportEntry} onReset={() => {
                    setRelevance({ ...relevance, excluded: new Set() });
                    setReview(null);
                  }} />}
            </div>}
            <div className="rb-option" style={{ marginBottom: 12 }}>
              <h4>Resume Template</h4>
              <p>Choose an A4 layout style for your preview and PDF export.</p>
              <div className="ld-chips" style={{ marginTop: 8 }}>
                {resumeTemplates.map(([k, l]) => (
                  <button key={k} type="button" className={templateStyle === k ? "on" : ""} onClick={() => setTemplateStyle(k)}>{l}</button>
                ))}
              </div>
            </div>
            <div className="rb-actions">
              <button type="button" className="rt-primary" disabled={!ready || !!busy || relevancePending} onClick={reviewDraft}>{busy === "review" ? "Checking…" : "Check draft"}</button>
              <button type="button" className="rt-ghost" disabled={!canExport} onClick={() => download("pdf")}>Download PDF</button>
              <button type="button" className="rt-ghost" disabled={!canExport} onClick={() => download("docx")}>Download Word</button>
            </div>
            {review && <>
              <p role="status">{review.layout.one_page ? "The PDF fits on one page." : `The PDF takes ${review.layout.pages} pages.`}</p>
              {review.analysis && <div className="rb-option">
                <h4>Estimated ATS match {review.analysis.score}/100</h4>
                <p>Keyword coverage {review.analysis.keyword_score}%</p>
                <RequiredSkillProjection analysis={review.analysis} />
                {!!review.analysis.missing.length && <p>Missing keywords: {review.analysis.missing.join(", ")}</p>}
                <button type="button" className="rt-ghost"
                  onClick={() => onTailor(exportResume, draft.job_description, draft.target_role, resume.candidate_type)}>
                  Open in ATS tailoring
                </button>
              </div>}
            </>}
            {resume.activities.length > 0 && <details className="rb-coach">
              <summary>Imported activities</summary>
              <Rows title="Activities" singular="Activity" entries={resume.activities}
                fields={[["Title", "title"], ["Detail", "detail"]]} onChange={(activities) => edit({ activities })} />
            </details>}
          </>}
          <div className="rb-actions rb-navigation">
            {current > 0 && <button type="button" className="rt-ghost" onClick={() => move(stages[current - 1][0])}>Back</button>}
            {current + 1 < stages.length && <button type="button" className="rt-primary" onClick={() => move(stages[current + 1][0])}>Continue</button>}
          </div>
        </fieldset>
        <ResumePdfPreview
            file={ready ? preview?.file : null}
            pending={previewPending}
            error={previewFailed}
            onRetry={() => setPreviewVersion((value) => value + 1)}
          />
      </div>
    </section>
  );
}
