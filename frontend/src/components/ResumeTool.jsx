import RequiredSkillProjection from "./RequiredSkillProjection";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Download,
  Lightbulb,
  Trash2,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Target,
  Upload,
  X,
  XCircle,
  FileText,
} from "./DrawingIcons";
import Orb from "./Orb";
import ResumeBuilder, { resumeProfileOrder } from "./ResumeBuilder";
import ResumePdfPreview from "./ResumePdfPreview";

const RESUME_ACCEPT = ".pdf,.docx,.txt,.md";
const STEPS = ["Reading your resume", "Matching job keywords", "Checking source details", "Building the resume preview"];

function ScoreRing({ value, label, size = 132, delay = 0 }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v));
  const radius = size / 2 - 10;
  const circumference = 2 * Math.PI * radius;
  const offset = useTransform(mv, (v) => circumference * (1 - v / 100));
  const tone = value >= 75 ? "good" : value >= 50 ? "ok" : "low";

  useEffect(() => {
    const controls = animate(mv, value, { duration: 1.4, delay, ease: [0.2, 0.8, 0.2, 1] });
    return () => controls.stop();
  }, [value, delay, mv]);

  return (
    <div className={`score-ring tone-${tone}`} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={radius} />
        <motion.circle
          className="ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeDasharray={circumference}
          style={{ strokeDashoffset: offset }}
        />
      </svg>
      <div className="ring-center">
        <motion.strong>{rounded}</motion.strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function KeywordList({ title, items, kind }) {
  if (!items.length) return null;
  return (
    <div className="kw-block">
      <div className="kw-title">{kind === "hit" ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {title} · {items.length}</div>
      <div className="kw-chips">
        {items.map((item, i) => (
          <motion.span
            key={item}
            className={`kw-chip ${kind}`}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 400, damping: 22, delay: 0.4 + i * 0.035 }}
          >{item}</motion.span>
        ))}
      </div>
    </div>
  );
}

function Checks({ checks }) {
  return (
    <ul className="ats-checks">
      {checks.map((check, i) => (
        <motion.li
          key={check.id}
          className={check.ok ? "ok" : "bad"}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 + i * 0.06 }}
        >
          {check.ok ? <Check size={15} /> : <X size={15} />}
          <span>
            <strong>{check.label}</strong>
            {check.detail && <em> · {check.detail}</em>}
            {!check.ok && <small>{check.tip}</small>}
          </span>
        </motion.li>
      ))}
    </ul>
  );
}

const evidenceLabels = {
  covered: "Covered",
  needs_evidence: "Needs evidence",
  not_yet: "Not yet shown",
};
const evidencePriorities = { required: "Required", preferred: "Preferred", mentioned: "In the posting" };

function RequirementEvidence({ evidence }) {
  if (!evidence?.length) return null;
  return (
    <section className="rt-evidence">
      <h3>Evidence for job skills</h3>
      <ul>
        {evidence.map((item) => (
          <li key={item.skill}>
            <div className="rt-evidence-heading">
              <strong>{item.skill}</strong>
              <span>{evidencePriorities[item.priority]} · {evidenceLabels[item.status]}</span>
            </div>
            <p>{item.excerpt
              ? <>{item.source} · “{item.excerpt}”</>
              : item.status === "needs_evidence"
                ? `${item.matched_option || item.skill} appears in your resume. Add an example of what you did with it.`
                : "Add an example only if you’ve used this skill."}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SkillReview({ choices, selected, onToggle, busy, draftReady }) {
  if (!choices.length) return null;
  return (
    <section className="rt-evidence">
      <h3>{draftReady ? "Job skills in your draft" : "Add missing skills only if true"}</h3>
      <p>{draftReady
        ? "Turn a skill on only if you’ve used it. These switches edit the Skills section. Mentions in your work and projects still count toward the match."
        : "Turn on a missing skill only if you’ve used it. Confirmed skills will appear in your tailored draft."}</p>
      <ul aria-busy={busy}>
        {choices.map(({ skill, supported, listed, work_only }) => {
          const enabled = selected.includes(skill);
          return (
            <li className="rt-evidence-heading" key={skill}>
              {work_only ? (
                <span><strong>{skill}</strong> · {supported
                  ? "Shown in your work or projects"
                  : "Add what you tested to a relevant work or project entry if you’ve done this."}</span>
              ) : <>
              <span>{skill} · {supported ? "Supported by your resume" : listed ? "Listed in your original skills" : enabled ? "Confirmed for this draft" : "Add only if true"}</span>
              <button className="rb-skill-toggle" type="button" disabled={busy}
                aria-pressed={enabled} aria-label={`Include ${skill} in Skills`} onClick={() => onToggle(skill)}>
                {enabled ? "Included" : supported || listed ? "Include" : "I’ve used this skill"}
              </button>
              </>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

async function fetchResumeFile(api, format, resume, signal) {
  const response = await fetch(`${api}/api/resume/${format}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resume, page_mode: "one" }),
    signal,
  });
  if (!response.ok) throw new Error(`Couldn’t create the ${format.toUpperCase()} file. Try again.`);
  return response.blob();
}

function ProjectDemos({ projects }) {
  const missing = projects.filter((project) => !project.live_url);
  if (!missing.length) return null;
  return (
    <section className="rt-panel rt-project-demos">
      <h3>Can you publish a project demo?</h3>
      <ul>
        {missing.map((project, i) => {
          const context = `${project.name} ${project.tech} ${project.description || ""}`;
          let suggestion = "Publish a small demo that shows the problem, your implementation, and an example result.";
          if (/\b(?:streamlit|react|vue|angular|web app)\b/i.test(context)) {
            suggestion = "Publish a browser demo with sample data and one workflow a recruiter can try.";
          } else if (/\b(?:scikit-learn|machine learning|prediction|pytorch|tensorflow)\b/i.test(context)) {
            suggestion = "Publish a demo with sample inputs, predictions, and the evaluation results you can explain.";
          }
          return <li key={i}><strong>{project.name}</strong><p>{suggestion}</p></li>;
        })}
      </ul>
    </section>
  );
}

export default function ResumeTool({ api }) {
  const [view, setView] = useState("tailor");
  const [builderOpened, setBuilderOpened] = useState(false);
  const [mode, setMode] = useState("file");
  const [file, setFile] = useState(null);
  const [pasted, setPasted] = useState("");
  const [jd, setJd] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const [roleStatus, setRoleStatus] = useState("");
  const [projectName, setProjectName] = useState("");
  const [projectPurpose, setProjectPurpose] = useState("");
  const [projectWork, setProjectWork] = useState("");
  const [projectOutcome, setProjectOutcome] = useState("");
  const [projectLiveUrl, setProjectLiveUrl] = useState("");
  const [candidateType, setCandidateType] = useState("fresher");
  const [stage, setStage] = useState("input"); // input | analyzing | analyzed | tailoring | done
  const [analysis, setAnalysis] = useState(null);
  const [analyzedInputs, setAnalyzedInputs] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [builderResume, setBuilderResume] = useState(null);
  const [over, setOver] = useState(false);
  const [downloading, setDownloading] = useState("");
  const [updatingSkills, setUpdatingSkills] = useState(false);
  const [skillChoices, setSkillChoices] = useState([]);
  const [confirmedSkills, setConfirmedSkills] = useState([]);
  const [pdf, setPdf] = useState(null);
  const [previewAttempt, setPreviewAttempt] = useState(0);
  const draft = result?.resume;
  const scoreChange = result?.after && result.before ? result.after.score - result.before.score : 0;
  const newlyMatched = result?.after?.matched.filter((term) => !result.before.matched.includes(term)) || [];
  const pdfIsCurrent = pdf?.resume === draft && pdf?.attempt === previewAttempt;

  useEffect(() => {
    if (stage !== "done" || !draft) return undefined;
    const controller = new AbortController();
    fetchResumeFile(api, "pdf", draft, controller.signal).then((file) => {
      if (!controller.signal.aborted) setPdf({ resume: draft, attempt: previewAttempt, file });
    }).catch(() => {
      if (!controller.signal.aborted) setPdf({ resume: draft, attempt: previewAttempt, error: true });
    });
    return () => controller.abort();
  }, [api, draft, previewAttempt, stage]);
  const fileRef = useRef(null);
  const resultsRef = useRef(null);

  useEffect(() => {
    if (stage !== "tailoring") return undefined;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2600);
    return () => clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage === "analyzed" || stage === "done") {
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    }
  }, [stage]);

  const hasResume = mode === "builder" ? !!builderResume : mode === "file" ? !!file : pasted.trim().length >= 50;
  const projectNotes = [["Purpose", projectPurpose], ["Implementation", projectWork], ["Outcome", projectOutcome]]
    .filter(([, value]) => value.trim()).map(([label, value]) => `- ${label}: ${value.trim()}`).join("\n");
  const projectComplete = projectName.trim()
    ? Boolean(projectWork.trim())
    : !projectNotes && !projectLiveUrl.trim();
  const canAnalyze = hasResume && jd.trim().length >= 30 && stage !== "analyzing" && stage !== "tailoring";
  const canTailorGeneral = mode !== "builder" && hasResume && projectComplete && stage !== "analyzing" && stage !== "tailoring";
  const resumeInput = mode === "builder" ? builderResume : mode === "file" ? file : pasted.trim();
  const analysisIsCurrent = analyzedInputs?.resumeInput === resumeInput
    && analyzedInputs?.jd === jd.trim() && analyzedInputs?.projectNotes === projectNotes.trim();

  useEffect(() => {
    setRoleSuggestions([]);
    setRoleStatus("");
    const job = jd.trim();
    if (!job && (!hasResume || mode === "builder")) return;
    const controller = new AbortController();
    setRoleStatus("loading");
    const timer = setTimeout(async () => {
      try {
        const form = new FormData();
        if (job) form.append("job_description", job);
        else form.append(mode === "file" ? "file" : "resume_text", resumeInput);
        const response = await fetch(`${api}/api/resume/roles`, {
          method: "POST", body: form, signal: controller.signal,
        });
        if (!response.ok) throw new Error("Suggestions unavailable.");
        const data = await response.json();
        if (controller.signal.aborted) return;
        setRoleSuggestions(data.roles || []);
        setRoleStatus(data.roles?.length ? "" : "empty");
      } catch {
        if (!controller.signal.aborted) setRoleStatus("error");
      }
    }, mode === "paste" || jd.trim() ? 550 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [api, hasResume, mode, resumeInput, jd]);

  const pickFile = (f) => {
    if (!f) return;
    const ext = f.name.split(".").pop().toLowerCase();
    if (!["pdf", "docx", "txt", "md"].includes(ext)) { setError("Use a PDF, Word (.docx) or text resume."); return; }
    if (f.size > 10 * 1024 * 1024) { setError("Resume files can be up to 10 MB."); return; }
    setError("");
    setFile(f);
  };

  const runAnalyze = async () => {
    if (!canAnalyze) return;
    setStage("analyzing");
    setError("");
    setResult(null);
    setAnalysis(null);
    const inputs = { resumeInput, jd: jd.trim(), projectNotes: projectNotes.trim() };
    try {
      const form = new FormData();
      form.append("job_description", inputs.jd);
      form.append("project_notes", inputs.projectNotes);
      if (mode === "builder") form.append("builder_resume", JSON.stringify({ resume: builderResume }));
      else if (mode === "file") form.append("file", file);
      else form.append("resume_text", pasted.trim());
      const res = await fetch(`${api}/api/resume/analyze`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Couldn't analyze this resume.");
      setAnalysis(data.analysis);
      setAnalyzedInputs(inputs);
      setSkillChoices(data.skill_choices || []);
      setConfirmedSkills([]);
      setResumeText(data.resume_text);
      setStage("analyzed");
    } catch (err) {
      setError(err.message || "Couldn't analyze this resume.");
      setStage("input");
    }
  };

  const runTailor = async () => {
    if (!analysisIsCurrent || !projectComplete) return;
    setStage("tailoring");
    setError("");
    try {
      const res = await fetch(`${api}/api/resume/tailor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(mode === "builder" ? { resume: builderResume } : { resume_text: resumeText }),
          job_description: analyzedInputs.jd,
          candidate_type: candidateType,
          project_name: projectName.trim(),
          project_notes: analyzedInputs.projectNotes,
          project_live_url: projectLiveUrl.trim(),
          target_role: targetRole.trim(),
          confirmed_skills: confirmedSkills,
          generation_id: globalThis.crypto?.randomUUID?.(),
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Couldn't generate the resume.");
      setResult(data);
      setStage("done");
    } catch (err) {
      setError(err.message || "Couldn't generate the resume.");
      setStage("analyzed");
    }
  };

  const runGeneralTailor = async () => {
    if (!canTailorGeneral) return;
    setStage("tailoring");
    setError("");
    setAnalysis(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("candidate_type", candidateType);
      form.append("target_role", targetRole.trim());
      form.append("project_name", projectName.trim());
      form.append("project_notes", projectNotes.trim());
      form.append("project_live_url", projectLiveUrl.trim());
      const generationId = globalThis.crypto?.randomUUID?.();
      if (generationId) form.append("generation_id", generationId);
      if (mode === "file") form.append("file", file);
      else form.append("resume_text", pasted.trim());
      const res = await fetch(`${api}/api/resume/tailor-general`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Couldn't generate the resume.");
      setResult(data);
      setStage("done");
    } catch (err) {
      setError(err.message || "Couldn't generate the resume.");
      setStage("input");
    }
  };

  const toggleRequiredSkill = async (skill) => {
    if (updatingSkills || !result?.base_resume) return;
    const selected = new Set(result.selected_skills);
    if (selected.has(skill)) selected.delete(skill);
    else selected.add(skill);
    setUpdatingSkills(true);
    setError("");
    try {
      const response = await fetch(`${api}/api/resume/tailor-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: result.base_resume,
          source_text: resumeText,
          job_description: analyzedInputs.jd,
          selected_skills: [...selected],
        }),
      });
      if (!response.ok) throw new Error("Couldn't update the required skills. Try again.");
      const update = await response.json();
      setResult((current) => current === result ? {
        ...current, ...update, selected_skills: [...selected],
        after: { ...update.after, evidence: current.after.evidence },
      } : current);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingSkills(false);
    }
  };

  const download = async (format) => {
    if (updatingSkills) return;
    setDownloading(format);
    try {
      const blob = format === "pdf" && pdfIsCurrent && pdf.file
        ? pdf.file : await fetchResumeFile(api, format, result.resume);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(result.resume.name || "resume").replace(/[^A-Za-z0-9]+/g, "_")}_ATS_Resume.${format}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError(`Couldn't create the ${format.toUpperCase()} file. Try again.`);
    } finally {
      setDownloading("");
    }
  };

  const reset = () => {
    setStage("input"); setAnalysis(null); setResult(null); setError(""); setFile(null); setPasted(""); setJd("");
    setAnalyzedInputs(null); setResumeText(""); setTargetRole(""); setProjectName("");
    setSkillChoices([]); setConfirmedSkills([]); setPdf(null); setBuilderResume(null);
    if (mode === "builder") setMode("file");
    setProjectPurpose(""); setProjectWork(""); setProjectOutcome(""); setProjectLiveUrl("");
  };

  const openDraftForTailoring = (structuredResume, job, role, profile) => {
    reset();
    setMode("builder");
    setBuilderResume(structuredResume);
    setJd(job);
    setTargetRole(role);
    setCandidateType(profile);
    setView("tailor");
  };

  return (
    <div className={`resume-tool${view === "builder" ? " resume-tool--builder" : ""}`}>
      <motion.div className="rt-hero" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <span className="rt-badge"><Target size={14} /> Resume ATS Match</span>
        <h1>Tailor your resume to <span className="rt-grad">any job</span></h1>
        <p>Tailor your resume to a specific job description or create a general ATS-friendly draft without one. Zenoxi keeps your experience grounded in the resume you provide.</p>
      </motion.div>

      <div className="rb-switch" role="group" aria-label="Resume tools">
        <button type="button" className="rt-ghost" aria-pressed={view === "tailor"} onClick={() => setView("tailor")}>
          ATS Match and Tailoring
        </button>
        <button type="button" className="rt-ghost" aria-pressed={view === "builder"} onClick={() => {
          setBuilderOpened(true);
          setView("builder");
        }}>Guided Resume Builder</button>
      </div>
      {builderOpened && <div hidden={view !== "builder"}>
        <ResumeBuilder api={api} active={view === "builder"} onTailor={openDraftForTailoring} />
      </div>}
      <div hidden={view !== "tailor"}>
      <p className="rt-note">For advanced tailoring and section-by-section editing, use Guided Resume Builder.</p>
      <div className="rt-candidate-type" role="group" aria-label="Resume format">
        <span>Choose your profile</span>
        <div className="rt-candidate-options">
          {[['fresher', 'Fresher'], ['experienced', 'Experienced']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={candidateType === value} className={candidateType === value ? 'selected' : ''} onClick={() => setCandidateType(value)}>{label}</button>
          ))}
        </div>
        <small>{resumeProfileOrder[candidateType]}</small>
      </div>

      <div className="rt-inputs">
        <motion.div className="rt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          <div className="rt-card-head">
            <strong><FileText size={16} /> Your resume</strong>
            <div className="rt-tabs" role="tablist">
              {[["file", "Upload"], ["paste", "Paste"], ...(builderResume ? [["builder", "Builder draft"]] : [])].map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={mode === key} className={mode === key ? "on" : ""} onClick={() => setMode(key)}>
                  {mode === key && <motion.span layoutId="rt-tab" className="rt-tab-bg" />}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
          {mode === "builder" ? (
            <div className="rt-panel">
              <strong>{builderResume?.name || "Guided Resume Builder draft"}</strong>
              <p>Your builder sections and their details are ready to tailor.</p>
            </div>
          ) : mode === "file" ? (
            <div
              className={`rt-drop ${over ? "over" : ""} ${file ? "has-file" : ""}`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOver(false); pickFile(e.dataTransfer.files[0]); }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileRef.current?.click(); }}
            >
              <input ref={fileRef} type="file" accept={RESUME_ACCEPT} hidden onChange={(e) => { pickFile(e.target.files[0]); e.target.value = ""; }} />
              <AnimatePresence mode="wait">
                {file ? (
                  <motion.div key="file" className="rt-file" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
                    <span className="file-icon kind-pdf"><FileText size={18} /></span>
                    <span><strong>{file.name}</strong><em>{(file.size / 1024).toFixed(0)} KB · click to change</em></span>
                  </motion.div>
                ) : (
                  <motion.div key="empty" className="rt-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <motion.span className="drop-icon" animate={{ y: [0, -5, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
                      <Upload size={22} />
                    </motion.span>
                    <strong>Drop your resume here</strong>
                    <span>PDF, Word (.docx) or text · up to 10 MB</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <textarea className="rt-text" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Paste your resume text here…" aria-label="Resume text" />
          )}
        </motion.div>

        <motion.div className="rt-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
          <div className="rt-card-head">
            <strong><ClipboardPaste size={16} /> Job description</strong>
            <span className="rt-count">{jd.trim().split(/\s+/).filter(Boolean).length} words</span>
          </div>
          <textarea className="rt-text" value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the full job description: responsibilities, requirements, nice-to-haves…" aria-label="Job description" />
        </motion.div>
      </div>

      <div className="rt-target-role">
        <label htmlFor="resume-target-role">Target job role <span>(optional)</span></label>
        <input id="resume-target-role" className="rt-text" maxLength={100} value={targetRole}
          onChange={(event) => setTargetRole(event.target.value)} placeholder="e.g. Full Stack Developer" />
        <p role="status">
          {roleStatus === "loading" ? (jd.trim() ? "Checking the job description for a title…" : "Finding roles from your resume…")
            : roleStatus === "empty" ? (jd.trim() ? "Enter the target job title if the posting doesn’t name it clearly." : "No clear role suggestions yet. You can enter your own target.")
            : roleStatus === "error" ? "Role suggestions are unavailable. You can still enter a target role."
            : roleSuggestions.length > 0 ? (jd.trim() ? "Suggested from the job description" : "Suggested roles based on skills in your resume")
            : "The selected role appears in your professional summary."}
        </p>
        {roleSuggestions.length > 0 && (
          <div className="rt-role-options" role="group" aria-label="Suggested roles">
            {roleSuggestions.map(({ title, signals }) => (
              <button key={title} type="button" aria-pressed={targetRole === title} onClick={() => setTargetRole(title)}>
                <strong>{title}</strong><span>{signals.join(" · ")}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <details className="rt-project-notes">
        <summary>Add project details (optional)</summary>
        <p>Include only work you personally did. Your notes will appear in the tailored resume.</p>
        <label>
          <span>Project name</span>
          <input className="rt-text" value={projectName} maxLength={100} onChange={(e) => setProjectName(e.target.value)} />
        </label>
        <label>
          <span>Problem and purpose</span>
          <textarea className="rt-text" value={projectPurpose} maxLength={140}
            onChange={(e) => setProjectPurpose(e.target.value)} placeholder="Who needed this, and what problem did it solve?" />
        </label>
        <label>
          <span>What you built, configured, or tested</span>
          <textarea className="rt-text" value={projectWork} maxLength={250} onChange={(e) => setProjectWork(e.target.value)} />
        </label>
        <label>
          <span>Outcome or impact</span>
          <textarea className="rt-text" value={projectOutcome} maxLength={140}
            onChange={(e) => setProjectOutcome(e.target.value)} placeholder="What worked, changed, or did you measure?" />
        </label>
        <label>
          <span>Live demo URL (optional)</span>
          <input className="rt-text" type="url" value={projectLiveUrl} maxLength={500}
            onChange={(e) => setProjectLiveUrl(e.target.value)} placeholder="https://…" />
        </label>
        {!projectComplete && <p>Add the project name and what you personally did to include these details.</p>}
      </details>

      <AnimatePresence>
        {error && stage !== "done" && (
          <motion.p className="rt-error" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <XCircle size={15} /> {error}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="rt-actions">
        <motion.button type="button" className="rt-primary" disabled={!canAnalyze} onClick={runAnalyze} whileHover={canAnalyze ? { scale: 1.03 } : undefined} whileTap={canAnalyze ? { scale: 0.97 } : undefined}>
          {stage === "analyzing" ? <LoaderCircle size={17} className="spin" /> : <Target size={17} />}
          {stage === "analyzing" ? "Analyzing…" : analysis ? "Re-analyze" : "Analyze match"}
        </motion.button>
        {mode !== "builder" && <motion.button type="button" className="rt-secondary" disabled={!canTailorGeneral} onClick={runGeneralTailor} whileHover={canTailorGeneral ? { scale: 1.03 } : undefined} whileTap={canTailorGeneral ? { scale: 0.97 } : undefined}>
          {stage === "tailoring" && !analysis ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />}
          {stage === "tailoring" && !analysis ? "Building resume…" : "Tailor without a job description"}
        </motion.button>}
        {(analysis || file || jd) && stage !== "tailoring" && (
          <button type="button" className="rt-ghost" onClick={reset}><RotateCcw size={15} /> Start over</button>
        )}
      </div>

      <div ref={resultsRef} />
      <AnimatePresence mode="wait">
        {analysis && stage !== "done" && (
          <motion.section key="analysis" className="rt-results" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="rt-score-row">
              <ScoreRing value={analysis.score} label="estimate" />
              <div className="rt-score-text">
                <h2>Keyword and format estimate</h2>
                <p>Keywords {analysis.keyword_score}% · Format {analysis.format_score}%</p>
                <p className="rt-note">A skills mention can raise keyword overlap. Review the evidence for required skills below.</p>
              </div>
            </div>
            <RequiredSkillProjection analysis={analysis} />
            <RequirementEvidence evidence={analysis.evidence} />
            <KeywordList title="Matched keywords" items={analysis.matched} kind="hit" />
            <KeywordList title="Missing keywords" items={analysis.missing} kind="miss" />
            {analysisIsCurrent && <SkillReview choices={skillChoices.filter((choice) => choice.missing)}
              selected={confirmedSkills} busy={stage === "tailoring"}
              onToggle={(skill) => setConfirmedSkills((skills) => skills.includes(skill)
                ? skills.filter((item) => item !== skill) : [...skills, skill])} />}
            <Checks checks={analysis.checks} />

            {stage === "tailoring" ? (
              <motion.div className="rt-working" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Orb size={64} state="thinking" />
                <div>
                  <AnimatePresence mode="wait">
                    <motion.strong key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                      {STEPS[step]}…
                    </motion.strong>
                  </AnimatePresence>
                  <span>This can take up to a minute on free models.</span>
                </div>
              </motion.div>
            ) : (
              <>
                {!analysisIsCurrent && <p>Re-analyze to include your latest edits.</p>}
                {!projectComplete && <p>Enter both a project name and project notes to include the project.</p>}
                <motion.button type="button" className="rt-primary rt-big" onClick={runTailor} disabled={!analysisIsCurrent || !projectComplete} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  <Sparkles size={18} /> Generate tailored ATS resume <ArrowRight size={17} />
                </motion.button>
              </>
            )}
          </motion.section>
        )}

        {stage === "done" && result && (
          <motion.section key="done" className="rt-results" aria-busy={updatingSkills} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
            {result.mode === "general" ? (
              <div className="rt-score-text rt-general-result">
                <h2>Your general resume draft is ready</h2>
                <p>No job description was used, so this result has no job-match score. Add a job description to check role-specific keyword coverage.</p>
                <p className="rt-note">Use “Clear resume data” to remove the uploaded or pasted resume and generated draft from this page. A PDF you downloaded stays in your device’s downloads.</p>
                <div className="rt-download">
                  <motion.button type="button" className="rt-primary" onClick={() => download("pdf")} disabled={!!downloading || updatingSkills} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    {downloading === "pdf" ? <LoaderCircle size={16} className="spin" /> : <Download size={16} />} Download PDF
                  </motion.button>
                  <button type="button" className="rt-ghost" onClick={() => download("docx")} disabled={!!downloading || updatingSkills}>
                    {downloading === "docx" ? <LoaderCircle size={15} className="spin" /> : <FileText size={15} />} Word (.docx)
                  </button>
                  <button type="button" className="rt-ghost" onClick={reset}><Trash2 size={15} /> Clear resume data</button>
                </div>
              </div>
            ) : <div className="rt-compare">
              <ScoreRing value={result.before.score} label="before" size={112} />
              <motion.span className="rt-arrow" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 }}><ArrowRight size={22} /></motion.span>
              <ScoreRing value={result.after.score} label="after" size={112} delay={0.6} />
              <div className="rt-score-text">
                <h2>Your tailored resume is ready</h2>
                <p aria-live="polite">
                  {scoreChange > 0 ? `Up ${scoreChange} points. ` : scoreChange < 0 ? `Down ${-scoreChange} points. ` : "Score unchanged. "}
                  Keywords {result.before.keyword_score}% → {result.after.keyword_score}% · Format {result.before.format_score}% → {result.after.format_score}%
                </p>
                <div className="rt-download">
                  <motion.button type="button" className="rt-primary" onClick={() => download("pdf")} disabled={!!downloading || updatingSkills} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    {downloading === "pdf" ? <LoaderCircle size={16} className="spin" /> : <Download size={16} />} Download PDF
                  </motion.button>
                  <button type="button" className="rt-ghost" onClick={() => download("docx")} disabled={!!downloading || updatingSkills}>
                    {downloading === "docx" ? <LoaderCircle size={15} className="spin" /> : <FileText size={15} />} Word (.docx)
                  </button>
                  <button type="button" className="rt-ghost" onClick={() => setStage("analyzed")}><RotateCcw size={15} /> Back</button>
                  <button type="button" className="rt-ghost" onClick={reset}><Trash2 size={15} /> Clear resume data</button>
                </div>
              </div>
            </div>}

            {error && <p className="rt-error" role="alert">{error}</p>}
            <SkillReview choices={result.required_skills || []} selected={result.selected_skills || []}
              onToggle={toggleRequiredSkill} busy={updatingSkills || !!downloading} draftReady />
            {result.after && result.after.score <= result.before.score && (
              <p className="rt-note">
                {result.after.keyword_score === result.before.keyword_score && "Keyword coverage stayed the same. "}
                {result.after.format_score < result.before.format_score && "The draft passed fewer format checks. "}
                The estimate measures keywords and format checks, so wording and layout edits alone may leave it unchanged.
              </p>
            )}
            {result.after && <details className="rt-panel">
              <summary>See the tailored draft’s format checks</summary>
              <Checks checks={result.after.checks} />
            </details>}
            <KeywordList title="Newly matched keywords" items={newlyMatched} kind="hit" />
            <KeywordList title="Keywords still missing" items={result.after?.missing || []} kind="miss" />
            <RequiredSkillProjection analysis={result.after} />
            <RequirementEvidence evidence={result.after?.evidence} />
            <div className="rt-two">
              {result.resume.changes.length > 0 && (
                <div className="rt-panel">
                  <h3><CheckCircle2 size={16} /> Changes applied</h3>
                  <ul>{result.resume.changes.map((c, i) => (
                    <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.05 }}>{c}</motion.li>
                  ))}</ul>
                </div>
              )}
              {result.resume.suggestions.length > 0 && (
                <div className="rt-panel warn">
                  <h3><Lightbulb size={16} /> Suggested details to review</h3>
                  <p>Add these details only when they describe work you actually did.</p>
                  <div className="kw-chips">
                    {[...new Set(result.resume.suggestions)].slice(0, 14).map((s) => <span key={s} className="kw-chip miss">{s}</span>)}
                  </div>
                </div>
              )}
            </div>

            <ResumePdfPreview file={pdfIsCurrent && !updatingSkills ? pdf?.file : null}
              pending={updatingSkills || !pdfIsCurrent} error={pdfIsCurrent && pdf?.error}
              onRetry={() => setPreviewAttempt((attempt) => attempt + 1)} />
            <ProjectDemos projects={result.resume.projects} />
          </motion.section>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}
