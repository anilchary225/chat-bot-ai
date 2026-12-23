import { useEffect, useRef, useState } from "react";
import "./DraftReview.css";

async function suggest(api, path, payload, signal) {
  const response = await fetch(`${api}/api/resume/builder/${path}`, {
    method: "POST", signal, headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Couldn’t prepare a suggestion. Check your details and try again.");
  return data;
}

export function Questions({ children, labels, title, disabled, initial = 0 }) {
  const [step, setStep] = useState(initial);
  const buttons = useRef([]);
  const jump = (i) => {
    setStep(i);
    buttons.current[i]?.focus();
  };
  return <section className="draft-questions" aria-label={title}>
    <div className="dq-head"><strong>{title}</strong><span aria-live="polite">{step + 1} of {labels.length}</span></div>
    <div className="dq-steps" role="group" aria-label="Review questions">
      {labels.map((label, i) => <button type="button" key={label} disabled={disabled}
        ref={(el) => { buttons.current[i] = el; }} aria-current={step === i ? "step" : undefined}
        onClick={() => jump(i)}>{label}</button>)}
    </div>
    {labels.map((label, i) => <div key={label} hidden={step !== i} className="dq-panel">{children[i]}</div>)}
    <div className="dq-actions">
      {step > 0 && <button type="button" className="rt-ghost" disabled={disabled} onClick={() => jump(step - 1)}>Back</button>}
      {step < labels.length - 1 && <button type="button" disabled={disabled} className="rt-ghost"
        onClick={() => jump(step + 1)}>Next · {labels[step + 1]}</button>}
    </div>
  </section>;
}

export default function DraftReview({ api, resume, role, jd, onApply, skills, disabled, focusSkills = [] }) {
  const [projectIndex, setProjectIndex] = useState(0);
  const [notes, setNotes] = useState({});
  const [suggestion, setSuggestion] = useState(null);
  const [search, setSearch] = useState(false);
  const [summary, setSummary] = useState(null);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const request = useRef(null);
  const projects = resume.projects || [];
  const index = Math.min(projectIndex, projects.length - 1);
  const project = projects[index];
  const key = project?.id || JSON.stringify([project?.name, index]);
  const detail = notes[key] || "";
  const busy = disabled || !!pending;
  const current = summary?.resume === resume && summary.role === role && summary.jd === jd;
  const proposed = suggestion?.project === project ? suggestion : null;
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    request.current?.abort();
    setPending("");
    setError("");
  }, [resume, jd, role]);

  async function run(label, action) {
    const controller = new AbortController();
    request.current = controller;
    setPending(label);
    setError("");
    setStatus("");
    try {
      await action(controller.signal);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setPending("");
    }
  }

  const generateBullets = (confirmed = []) => run("bullets", async (signal) => {
    const existing = project.bullets?.length ? project.bullets.join("\n") : project.description || "";
    const details = [existing, detail.trim()].filter(Boolean).join("\n");
    if (details.length > 3000) throw new Error("Shorten your notes to fit 3,000 characters including existing bullets.");
    const data = await suggest(api, "project-optimize", {
      details, project_name: (project.name || "").slice(0, 100),
      project_tools: (project.tech || "").slice(0, 300), target_role: role || "",
      project_url: search && !confirmed.length ? project.live_url || "" : "",
      research_by_name: search && !confirmed.length, confirmed_context: confirmed,
    }, signal);
    if (signal.aborted) return;
    const references = confirmed.length ? proposed?.references : data.references;
    setSuggestion({ project, text: data.bullets.join("\n"), prompts: data.prompts || [],
      assisted: data.model_assisted, references, confirmed });
    if (data.researched && !references?.length) setStatus(data.research_unavailable
      ? "Search unavailable. Only your details were used." : "No matching public source found. Only your details were used.");
  });
  const addBullets = () => run("apply", async () => {
    const bullets = [...new Set(proposed.text.split("\n").map(s => s.replace(/^\s*[-•]\s*/, "").trim()).filter(Boolean))];
    if (!bullets.length) throw new Error("Keep at least one project bullet.");
    await onApply({ projects: projects.map((p, i) => i === index ? { ...p, bullets, description: bullets.join(" ") } : p) });
    setSuggestion(null);
    setNotes(prev => ({ ...prev, [key]: "" }));
    setStatus("Project updated. Review your summary to include the new work.");
  });
  const generateSummary = () => run("summary", async (signal) => {
    const data = await suggest(api, "suggest-summary", { resume, job_description: jd, target_role: role }, signal);
    if (!data.summary) throw new Error("Add a project or work example before generating a summary.");
    if (!signal.aborted) setSummary({ resume, role, jd, text: data.summary });
  });
  const editSummary = (text) => setSummary({ resume, role, jd, text });

  return <fieldset className="dq-wrap" disabled={busy}>
    <Questions title="Review your draft" labels={["Skills", "Projects", "Summary"]} disabled={busy}>
      <div>
        <h3>{jd ? "Which job skills have you used?" : "Are your skills up to date?"}</h3>
        {skills}
      </div>
      <div>
        <h3>Is there something else you built or fixed?</h3>
        {project ? <>
          <label>Which project?
            <select className="rt-text" value={index} onChange={e => { setSearch(false); setProjectIndex(Number(e.target.value)); setSuggestion(null); setError(""); }}>
              {projects.map((p, i) => <option key={i} value={i}>{p.name || `Project ${i + 1}`}</option>)}
            </select>
          </label>
          <details><summary>Current bullets ({project.bullets?.length || 0})</summary>
            <ul>{project.bullets?.map((b, i) => <li key={i}>{b}</li>)}</ul>
          </details>
          {focusSkills.length > 0 && <p>Did you use {focusSkills.slice(0, 3).join(" or ")} here? Include it only if you did.</p>}
          <label>What did you do, how did you do it, and what changed?
            <textarea className="rt-text" value={detail} maxLength={1600} onChange={e => {
              setNotes(prev => ({ ...prev, [key]: e.target.value })); setSuggestion(null); setError("");
            }} placeholder="Describe your contribution in your own words. Include a result if you observed one." />
          </label>
          <label><input type="checkbox" checked={search} onChange={e => { setSearch(e.target.checked); setSuggestion(null); }} />
            Search public sources using this project’s name or link. Review any facts before adding them.</label>
          <button type="button" className="rt-ghost" onClick={() => generateBullets()}>
            {pending === "bullets" ? "Preparing bullets…" : "Optimize project bullets"}</button>
          {proposed && <>
            {proposed.references?.map(ref => <div key={ref.url}>
              <a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.title}</a>
              {ref.snippet.split("\n").filter(Boolean).map((fact, n) => <div key={n}>
                <p>{fact}</p>
                <button type="button" className="rt-ghost" disabled={proposed.confirmed.includes(fact) || proposed.confirmed.length >= 3 || fact.length > 700}
                  onClick={() => generateBullets([...proposed.confirmed, fact])}>Confirm this fact and regenerate</button>
              </div>)}
            </div>)}
            <p>{proposed.assisted ? "AI rewrite" : "Source-based draft"} · Check the full list before replacing the current bullets.</p>
            <label>Project bullets · one per line
              <textarea className="rt-text" value={proposed.text} maxLength={2400}
                onChange={e => setSuggestion({ ...proposed, text: e.target.value })} />
            </label>
            {proposed.prompts[0] && <p>{proposed.prompts[0]} You can revise your notes and try again.</p>}
            <button type="button" className="rt-primary" disabled={!proposed.text.trim()} onClick={addBullets}>Replace project bullets</button>
          </>}
        </> : <p>Add a named project in the project details section to generate bullets.</p>}
      </div>
      <div>
        <h3>How should you introduce yourself{role ? ` for the ${role} role` : ""}?</h3>
        <p>Use your strongest relevant work. You can edit the suggestion before applying it.</p>
        <button type="button" className="rt-ghost" onClick={generateSummary}>
          {pending === "summary" ? "Drafting…" : "Suggest a summary"}</button>
        {current && <details><summary>Current summary</summary><p>{resume.summary || "No summary yet."}</p></details>}
        <label>{current ? "Proposed summary" : "Professional summary"}
          <textarea className="rt-text" maxLength={1000} value={current ? summary.text : resume.summary || ""}
            onChange={e => editSummary(e.target.value)} />
        </label>
        {current && <div className="dq-actions">
          <button type="button" className="rt-ghost" onClick={() => setSummary(null)}>Discard</button>
          <button type="button" className="rt-primary" disabled={!summary.text.trim()} onClick={() => run("apply", async () => {
            await onApply({ summary: summary.text.trim() });
            setSummary(null);
            setStatus("Summary updated.");
          })}>Apply summary</button>
        </div>}
      </div>
    </Questions>
    {error && <p className="rt-error" role="alert">{error}</p>}
    <div role="status">{pending === "apply" ? "Updating draft…" : status}</div>
    {(current || proposed) && <p>Unapplied suggestions won’t appear in your download.</p>}
  </fieldset>;
}
