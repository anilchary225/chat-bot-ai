import { useEffect, useRef, useState } from "react";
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
    name: "", candidate_type: "fresher", headline: "", summary_title: "Professional Summary", summary: "",
    contact: { email: "", phone: "", location: "", linkedin: "", github: "", website: "", note: "" },
    education: [], skills: [], projects: [], experience: [], activities: [], certifications: [], personal: [],
  },
  job_description: "", target_role: "", step: "basics",
});
const stages = [["basics", "Contact and education"], ["projects", "Skills and experience"], ["review", "Review and export"]];
const emptyProject = { name: "", tech: "", live_url: "", bullets: [] };
const lines = (value) => value.split("\n");
const meaningful = (values) => values.filter((value) => value.trim());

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

function ProjectCoach({ api, updateBullets, confirmSkill }) {
  const [notes, setNotes] = useState({ problem: "", work: "", outcome: "" });
  const [suggestions, setSuggestions] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState("");
  const change = (key, value) => {
    setNotes({ ...notes, [key]: value });
    setSuggestions(null);
    setError("");
    setApplied("");
  };
  const suggest = async () => {
    setBusy(true);
    setError("");
    setApplied("");
    try {
      const response = await request(api, "project-coach", notes);
      setSuggestions(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <details className="rb-coach">
      <summary>Project Coach</summary>
      <p>Write in English, Telugu, or a mix. Include details you can explain in an interview.</p>
      <fieldset disabled={busy} className="rb-coach-fields">
        <legend className="sr-only">Project notes</legend>
        <Field label="What problem did you solve?" area max={300} value={notes.problem} onChange={(v) => change("problem", v)} />
        <Field label="What did you personally build, fix, or test?" area max={600} value={notes.work} onChange={(v) => change("work", v)} />
        <Field label="What changed or what did you measure?" area max={300} value={notes.outcome} onChange={(v) => change("outcome", v)} />
        <button type="button" className="rt-primary" disabled={notes.work.trim().length < 2} onClick={suggest}>
          {busy ? "Preparing options…" : "Suggest bullets"}
        </button>
      </fieldset>
      {error && <p className="rt-error" role="alert">{error}</p>}
      {suggestions && (
        <div className="rb-suggestions">
          {suggestions.prompts.map((prompt) => <p key={prompt}>{prompt}</p>)}
          <details>
            <summary>Facts used in these options</summary>
            <dl>
              {Object.entries(suggestions.facts).filter(([, facts]) => facts.length).map(([key, facts]) => (
                <div key={key}><dt>{{ problem: "Problem", work: "Your work", outcome: "Result" }[key]}</dt><dd>{facts.join(" ")}</dd></div>
              ))}
            </dl>
          </details>
          {suggestions.options.map((option) => (
            <section className="rb-option" key={option.label}>
              <h4>{option.label}</h4>
              <ul>{option.bullets.map((bullet, i) => <li key={i}>{bullet}</li>)}</ul>
              <button type="button" className="rt-ghost" onClick={() => {
                updateBullets(option.bullets);
                setApplied(option.label);
              }}>Use {option.label.toLowerCase()} bullets</button>
            </section>
          ))}
          {suggestions.tools.length > 0 && (
            <div className="rb-tools">
              <p>Tools mentioned in your work</p>
              <div className="rb-actions">
                {suggestions.tools.map((tool) => <button type="button" key={tool} className="rt-ghost" onClick={() => {
                  confirmSkill(tool);
                  setApplied(`${tool} added to Skills`);
                }}>Add {tool} to Skills</button>)}
              </div>
            </div>
          )}
          {applied && <p role="status">{applied.endsWith("added to Skills") ? applied : "Bullets updated. You can edit them above."}</p>}
        </div>
      )}
    </details>
  );
}

function Projects({ api, entries, onChange, confirmSkill }) {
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
          <Field label="Project bullets (one per line)" area max={1800} value={(project.bullets || []).join("\n")}
            onChange={(value) => replace(index, { ...project, bullets: lines(value) })} />
          <ProjectCoach api={api} updateBullets={(bullets) => replace(index, { ...project, bullets })} confirmSkill={confirmSkill} />
          <button className="rt-ghost" type="button" onClick={() => onChange(entries.filter((_, i) => i !== index))}>Remove project {index + 1}</button>
        </fieldset>
      ))}
    </section>
  );
}

export default function ResumeBuilder({ api, active, onTailor }) {
  const [draft, setDraft] = useState(blank);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState("Loading saved draft…");
  const [busy, setBusy] = useState("load");
  const [error, setError] = useState("");
  const [review, setReview] = useState(null);
  const [importSource, setImportSource] = useState("");
  const [importFile, setImportFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const heading = useRef(null);

  const load = async (signal) => {
    setBusy("load");
    setError("");
    try {
      const data = await (await request(api, "builder", undefined, "GET", signal)).json();
      setRevision(data.revision);
      setDraft(data.draft || blank());
      setState(data.draft ? "Saved draft restored" : "No saved draft yet");
      setReview(null);
      setImportFile(null);
      setImportSource("");
    } catch (err) {
      if (!signal?.aborted) {
        setError(err.message);
        setState("Saved draft unavailable");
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

  const change = (next) => {
    setDraft(next);
    setReview(null);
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
    setState("Draft saved");
  });

  const importResume = () => perform("import", async () => {
    const form = new FormData();
    form.append("file", importFile);
    form.append("candidate_type", draft.resume.candidate_type);
    const data = await (await request(api, "builder/import", form)).json();
    data.resume.projects = data.resume.projects.map((project) => ({ ...project, id: crypto.randomUUID() }));
    data.resume.summary_title = "Professional Summary";
    change({ ...draft, resume: data.resume, step: "basics" });
    setImportSource(data.source_text);
    setImportFile(null);
    setState("Imported fields ready to review");
    heading.current?.focus();
  });

  const reviewDraft = () => perform("review", async () => {
    const data = await (await request(api, "builder/preview", draft)).json();
    setReview(data);
  });

  const draftSummary = async () => {
    setSummaryBusy(true);
    setSummaryError("");
    try {
      const data = await (await request(api, "builder/suggest-summary", draft)).json();
      change({
        ...draft,
        target_role: draft.target_role.trim() || data.target_role,
        resume: { ...draft.resume, summary_title: data.summary_title, summary: data.summary },
      });
      setRoleSuggestions(data.roles || []);
    } catch (err) {
      setSummaryError(err.message);
    } finally {
      setSummaryBusy(false);
    }
  };

  const download = (format) => perform(format, async () => {
    const file = format === "pdf" && preview?.resume === draft.resume
      ? preview.file : await (await request(api, format, { resume: draft.resume })).blob();
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${draft.resume.name.trim().replace(/[^\p{L}\p{N}]+/gu, "_") || "resume"}.${format}`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  const confirmSkill = (tool) => {
    const groups = draft.resume.skills;
    if (groups.some(({ items }) => items.some((item) => item.toLowerCase() === tool.toLowerCase()))) return;
    const first = groups[0] || { group: "Technical skills", items: [] };
    edit({ skills: [{ ...first, items: [...first.items, tool] }, ...groups.slice(1)] });
  };

  const resume = draft.resume;
  const ready = !!resume.name.trim() && (resume.education.some((row) => row.degree?.trim() || row.school?.trim()) ||
    resume.projects.some((row) => row.name?.trim()) || resume.experience.some((row) => row.title?.trim()) ||
    resume.skills.some((group) => meaningful(group.items).length));
  useEffect(() => {
    if (!active || !ready || (preview?.resume === resume && preview.version === previewVersion)) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await request(api, "pdf", { resume }, "POST", controller.signal);
        const file = await response.blob();
        if (!controller.signal.aborted) setPreview({ file, resume, version: previewVersion });
      } catch {
        if (!controller.signal.aborted) setPreviewError({ resume, version: previewVersion });
      }
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, api, ready, resume, preview, previewVersion]);
  const previewFailed = ready && previewError?.resume === resume && previewError.version === previewVersion;
  const previewPending = ready && !previewFailed && (preview?.resume !== resume || preview.version !== previewVersion);
  const current = stages.findIndex(([key]) => key === draft.step);
  const hasEdits = state === "Unsaved changes" || state === "Imported fields ready to review";

  return (
    <section className="rb-builder" aria-label="Guided Resume Builder">
      <div className="rb-bar rb-top">
        <div><h2>Guided Resume Builder</h2><p role="status">{state}</p></div>
        <div className="rb-actions">
          <button type="button" className="rt-ghost" disabled={!!busy} onClick={() => {
            if ((hasEdits || revision) && !window.confirm("Start a blank draft? Your saved draft stays available until you save over it.")) return;
            change(blank());
            setImportFile(null);
            setImportSource("");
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
          className="rt-ghost" disabled={!!busy} onClick={() => move(key)}>{index + 1}. {label}</button>)}
      </nav>
      {error && <p role="alert" className="rt-error">{error}</p>}
      <div className="rb-workspace">
        <fieldset className="rb-editor" disabled={!!busy}>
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
                if ((hasEdits || revision || resume.name.trim()) && !window.confirm("Replace the current resume fields with this import?")) return;
                importResume();
              }}>{busy === "import" ? "Importing…" : "Import fields"}</button>
            </details>
            {importSource && <details className="rb-coach"><summary>Original resume text</summary><pre>{importSource}</pre></details>}
            <label className="rb-field"><span>Profile</span>
              <select className="rt-text" value={resume.candidate_type} onChange={(event) => edit({ candidate_type: event.target.value })}>
                <option value="fresher">Fresher</option><option value="experienced">Experienced</option>
              </select>
            </label>
            <section className="rb-target-job" aria-label="Target job">
              <h3>Target job (optional)</h3>
              <p>Enter this whether you import a resume or build one from scratch. We’ll use it to shape the summary and check keyword fit.</p>
              <Field label="Target role" max={100} value={draft.target_role}
                onChange={(target_role) => change({ ...draft, target_role })}
                placeholder="For example, Full Stack Developer" />
              <Field label="Job description (optional)" area max={30000} value={draft.job_description}
                onChange={(job_description) => change({ ...draft, job_description })}
                placeholder="Paste a job description to check keyword fit" />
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
            <Projects api={api} entries={resume.projects} onChange={(projects) => edit({ projects })} confirmSkill={confirmSkill} />
            <Rows title="Work experience (optional)" singular="Role" entries={resume.experience} fields={EXPERIENCE} onChange={(experience) => edit({ experience })} />
            <Rows title="Certifications (optional)" singular="Certification" entries={resume.certifications}
              fields={[["Certification name", "name"], ["Issuer", "issuer"]]} onChange={(certifications) => edit({ certifications })} />
          </>}
          {draft.step === "review" && <>
            {!!resume.headline && <Field label="Headline (optional)" value={resume.headline} onChange={(headline) => edit({ headline })} />}
            <Field label="Professional Summary" area max={1000} value={resume.summary} onChange={(summary) => edit({ summary })} />
            <div className="rb-summary-help">
              <p>Draft a summary from details you entered or imported. If you leave the role blank, Zenoxi suggests one when the resume supports it. Review and edit the result before exporting.</p>
              <button type="button" className="rt-ghost" disabled={!ready || summaryBusy}
                onClick={draftSummary}>{summaryBusy ? "Drafting summary…" : "Suggest role and draft summary"}</button>
              {summaryError && <p className="rt-error" role="alert">{summaryError}</p>}
              {!!roleSuggestions.length && <div className="rb-role-suggestions" aria-label="Suggested roles">
                <span>Suggested from your resume</span>
                {roleSuggestions.map((suggestion) => <button type="button" className="rt-ghost" key={suggestion.title}
                  onClick={() => change({ ...draft, target_role: suggestion.title })}>
                  {suggestion.title}
                </button>)}
              </div>}
            </div>
            {!ready && <p>Add your name and at least one education, project, work, or skills entry to export.</p>}
            <div className="rb-actions">
              <button type="button" className="rt-primary" disabled={!ready} onClick={reviewDraft}>{busy === "review" ? "Checking…" : "Check draft"}</button>
              <button type="button" className="rt-ghost" disabled={!ready} onClick={() => download("pdf")}>Download PDF</button>
              <button type="button" className="rt-ghost" disabled={!ready} onClick={() => download("docx")}>Download Word</button>
            </div>
            {review && <>
              <p role="status">{review.layout.one_page ? "The PDF fits on one page." : "The PDF exceeds one page. Shorten the draft if you want a one-page export."}</p>
              {review.analysis && <div className="rb-option">
                <h4>Estimated ATS match {review.analysis.score}/100</h4>
                <p>Keyword coverage {review.analysis.keyword_score}%</p>
                {!!review.analysis.missing.length && <p>Missing keywords: {review.analysis.missing.join(", ")}</p>}
                <button type="button" className="rt-ghost"
                  onClick={() => onTailor(review.text, draft.job_description, draft.target_role, resume.candidate_type)}>
                  Open in ATS tailoring
                </button>
              </div>}
            </>}
            {(resume.activities.length > 0 || resume.personal.length > 0) && <details className="rb-coach">
              <summary>Other imported details</summary>
              <Rows title="Activities" singular="Activity" entries={resume.activities}
                fields={[["Title", "title"], ["Detail", "detail"]]} onChange={(activities) => edit({ activities })} />
              <Rows title="Personal details" singular="Detail" entries={resume.personal}
                fields={[["Label", "label"], ["Value", "value"]]} onChange={(personal) => edit({ personal })} />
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
