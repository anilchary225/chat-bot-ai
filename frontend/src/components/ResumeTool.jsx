import DraftReview, { Questions } from "./DraftReview";
import { preferredTemplate, resumeTemplates } from "./resumeTemplates";
import RequiredSkillProjection from "./RequiredSkillProjection";

import { useEffect, useMemo, useRef, useState } from "react";
import { useKept } from "../useKept";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Bookmark, BookmarkCheck, ChevronDown, ExternalLink } from "lucide-react";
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
  if (!checks?.length) return null;
  const passed = checks.filter((item) => item.ok).length;
  return (
    <div className="rt-format-checks">
    <div className="rt-format-summary" aria-live="polite">
      <strong>Format checks</strong><span>{passed} of {checks.length} passed</span>
      <div className="rt-format-progress" role="progressbar" aria-label="Format checks passed"
        aria-valuemin="0" aria-valuemax={checks.length} aria-valuenow={passed}>
        <span style={{ width: `${(passed / checks.length) * 100}%` }} />
      </div>
    </div>
    <ul className="ats-checks">
      {checks.map((check) => (
        <li
          key={check.id}
          className={check.ok ? "ok" : "bad"}
        >
          {check.ok ? <Check size={15} /> : <X size={15} />}
          <span>
            <strong>{check.label}</strong>
            <em className="rt-check-status">{check.ok ? "Passed" : "Needs attention"}</em>
            {!check.ok && <small>{check.detail && <>{check.detail}. </>}{check.tip}</small>}
          </span>
        </li>
      ))}
    </ul>
    </div>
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
      {draftReady && <p>These switches edit Skills. Your project and work examples stay in the resume.</p>}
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
              <button className={`rb-skill-toggle${enabled ? " is-on" : ""}`} type="button" disabled={busy}
                role="switch" aria-checked={enabled} aria-label={`Mark ${skill} as used and include it in Skills`} onClick={() => onToggle(skill)}>
                <span className="rb-switch-track" aria-hidden="true"><span /></span>
                <span className="rb-switch-copy"><strong>{skill}</strong><small>{enabled ? "Confirmed used · included" : "Not confirmed · excluded"}</small></span>
              </button>
              </>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const STEPS = [["parse", "Reading your resume"], ["match", "Matching the job description"], ["summary", "Professional summary"],
  ["skills", "Skills"], ["experience", "Experience"], ["projects", "Projects"], ["check", "Checking facts"], ["pdf", "Building the draft"]];
const STEP_COPY = {
  parse: "Extracting the resume sections and source details.",
  match: "Comparing documented experience with the job description.",
  summary: "Writing a role-focused summary from your evidence.",
  skills: "Grouping confirmed skills under the right headings.",
  experience: "Editing work bullets while keeping their source order.",
  projects: "Refining project bullets from the project evidence.",
  check: "Checking the draft against the source resume.",
  pdf: "Preparing the selected A4 resume layout.",
};

const BULLET_OUTCOME = /\b(?:improv\w*|reduc\w*|increas\w*|sav\w*|achiev\w*|deliver\w*|result\w*|support\w*|enabl\w*|allow\w*|accurac\w*|performance|response time|users?|customers?|requests?|records?|transactions?|conversion|revenue|cost|time)\b/i;
const HAS_MEASURE = /\b\d[\d,.]*(?:\s*%|\s*x\b|\s*(?:users?|requests?|records?|hours?|minutes?|transactions?))?/i;

function resumeEntryRows(resume, text) {
  if (resume) {
    return [
      ...(resume.experience || []).map((row) => ({ section: "experience", entry: row.title, company: row.company,
        label: [row.title, row.company].filter(Boolean).join(" at "), bullets: row.bullets || [] })),
      ...(resume.projects || []).map((row) => ({ section: "projects", entry: row.name, company: "",
        label: row.name, bullets: row.bullets || [] })),
    ];
  }
  const rows = [];
  let section = "";
  let current = null;
  for (const raw of (text || "").split(/\r?\n/)) {
    const line = raw.trim();
    const heading = line.replace(/^#+\s*/, "").replace(/:$/, "").trim().toLowerCase();
    if (/^(?:experience|work experience|professional experience|employment|employment history)$/.test(heading)) { section = "experience"; current = null; continue; }
    if (/^(?:projects|project experience|portfolio projects)$/.test(heading)) { section = "projects"; current = null; continue; }
    if (/^(?:education|skills|technical skills|summary|professional summary|certifications|certificates|activities)$/.test(heading)) { section = ""; current = null; continue; }
    if (!section || !line) continue;
    const bullet = line.match(/^(?:[-•*▪●◦]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      if (current) current.bullets.push(bullet[1].trim());
      continue;
    }
    if (section === "experience" && current && /^(?:[A-Z][a-z]{2,8}\s+)?\d{4}\b|^(?:remote|hyderabad|bengaluru|chennai|india|usa)\b/i.test(line)) continue;
    if (section === "experience" && current && !current.company) { current.company = line; current.label = `${current.entry} at ${line}`; }
    else {
      const parts = line.split(/\s*[|·]\s*/);
      const company = section === "experience" ? (parts[1] || "").trim() : "";
      current = { section, entry: parts[0].trim(), company, label: company ? `${parts[0].trim()} at ${company}` : parts[0].trim(), bullets: [] };
      rows.push(current);
    }
  }
  return rows;
}

function buildTailoringQuestions({ resume, text, analysis }) {
  const entries = resumeEntryRows(resume, text).filter((row) => row.entry && row.bullets.length);
  const questions = [];
  for (const row of entries) {
    const bulletIndex = row.bullets.findIndex((bullet) => !HAS_MEASURE.test(bullet) && !BULLET_OUTCOME.test(bullet));
    if (bulletIndex < 0) continue;
    questions.push({ id: `${row.section}:${row.entry}:${bulletIndex}`, kind: "outcome", section: row.section,
      entry: row.entry, company: row.company, bullet_index: bulletIndex, label: row.label,
      prompt: `For ${row.label}, what changed after this work? Add a result or scale only if you recorded it.`,
      reason: "We won’t invent numbers or outcomes." });
    if (questions.filter((item) => item.kind === "outcome").length >= 2) break;
  }
  const target = entries[0];
  const missing = (analysis?.evidence || []).find((item) => item.status === "not_yet" && item.priority === "required")
    || (analysis?.evidence || []).find((item) => item.status === "not_yet");
  if (missing && target) {
    const skill = missing.skill.split(/\s+or\s+/i)[0].trim();
    questions.push({ id: `skill:${skill}:${target.section}:${target.entry}`, kind: "skill", section: target.section,
      entry: target.entry, company: target.company, bullet_index: null, skill, label: target.label,
      prompt: `Have you used ${skill} in ${target.label}? If yes, describe what you personally did with it.`,
      reason: "Only a skill you confirm will be added to this entry and the Skills section." });
  }
  return questions.slice(0, 3);
}

function TailoringQuestion({ question, answer, index, total, onAnswer, onContinue, onSkip, onSkipAll }) {
  const prefersReduced = useReducedMotion();
  return <motion.section className="rt-question-card" aria-labelledby="rt-question-title"
    initial={prefersReduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
    exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
    transition={{ duration: prefersReduced ? 0 : .18 }}>
    <div className="rt-question-kicker">One quick check · {index + 1} of {total}</div>
    <h2 id="rt-question-title">{question.prompt}</h2>
    <p>{question.reason}</p>
    <label htmlFor="rt-question-answer">Your answer</label>
    <textarea id="rt-question-answer" maxLength={500} rows={3} value={answer}
      onChange={(event) => onAnswer(event.target.value)} placeholder="Only include details you can confirm." />
    <div className="rt-question-actions">
      <button type="button" className="rt-primary" onClick={onContinue}>Continue</button>
      <button type="button" className="rt-ghost" onClick={onSkip}>Skip</button>
      <button type="button" className="rt-ghost rt-skip-all" onClick={onSkipAll}>Skip all</button>
    </div>
  </motion.section>;
}

function StepList({ steps, onRetry, general = false }) {
  const pipeline = general ? STEPS.filter(([key]) => key !== "match") : STEPS;
  const prefersReduced = useReducedMotion();
  const completed = pipeline.filter(([key]) => steps[key] === "done").length;
  const failed = pipeline.find(([key]) => steps[key] === "failed");
  const running = pipeline.find(([key]) => steps[key] === "running");
  const currentLabel = failed ? `Couldn’t finish ${failed[1].toLowerCase()}`
    : running?.[1] || (completed === pipeline.length ? "Draft ready" : "Preparing your draft");
  const percentage = Math.round((completed / pipeline.length) * 100);
  return <motion.section className="rt-progress-card" aria-label="Resume draft progress"
    initial={prefersReduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: prefersReduced ? 0 : .2 }}>
    <div className="rt-pipeline-head">
      <div><strong>{currentLabel}</strong><span>Preparing your draft · progress is based on completed steps.</span></div>
      <span className="rt-pipeline-count">{completed} of {pipeline.length} steps</span>
    </div>
    <div className="rt-progress-overview">
      <div className="rt-progress-ring" role="progressbar" aria-label="Draft progress" aria-valuemin="0"
        aria-valuemax="100" aria-valuenow={percentage} style={{ "--progress": `${percentage * 3.6}deg` }}>
        <span>{percentage}%</span>
      </div>
      <div className="rt-progress-track" aria-hidden="true"><span style={{ width: `${percentage}%` }} /></div>
    </div>
    <ol className="rt-pipeline" aria-live="polite" aria-atomic="false">
      {pipeline.map(([key, label], index) => {
        const state = steps[key] || "pending";
        return <li key={key} className={`rt-pipe-row is-${state}`} aria-current={state === "running" ? "step" : undefined}>
          <span className="rt-pipe-marker" aria-hidden="true">
            {state === "done" ? <CheckCircle2 size={19} /> : state === "failed" ? <XCircle size={19} /> :
              state === "running" ? <LoaderCircle className="spin" size={19} /> : <span>{index + 1}</span>}
          </span>
          {index < pipeline.length - 1 && <span className="rt-pipe-connector" aria-hidden="true" />}
          <span className="rt-pipe-copy"><strong>{label}</strong><span>{STEP_COPY[key]}</span></span>
          <span className="rt-pipe-state">{state === "running" ? "Working" : state === "done" ? "Done" : state === "failed" ? "Needs retry" : "Waiting"}</span>
          {state === "failed" && onRetry && <button type="button" className="rt-ghost rt-step-retry" onClick={onRetry}>Retry</button>}
        </li>;
      })}
    </ol>
  </motion.section>;
}

async function readSteps(response, onStep) {
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      const event = JSON.parse(line);
      if (event.error) throw new Error(event.error);
      if (event.result) return event.result;
      if (event.step) onStep(event);
    }
    if (done) throw new Error("The connection closed before the draft was ready. Please retry.");
  }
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

export default function ResumeTool({ api, externalView, onViewChange, onHistorySaved, savedItem, onOpened }) {
  const onHistorySavedRef = useRef(onHistorySaved);
  onHistorySavedRef.current = onHistorySaved;
  const [internalView, setInternalView] = useState("tailor");
  const view = externalView || internalView;
  const setView = (next) => {
    setInternalView(next);
    onViewChange?.(next);
  };
  const [builderOpened, setBuilderOpened] = useState(externalView === "builder");

  useEffect(() => {
    if (externalView === "builder") setBuilderOpened(true);
  }, [externalView]);
  const [mode, setMode] = useKept("mode", "file");
  const [file, setFile] = useKept("file", null);
  const [pasted, setPasted] = useKept("pasted", "");
  const [jd, setJd] = useKept("jd", "");
  const [targetRole, setTargetRole] = useKept("targetRole", "");
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const [roleStatus, setRoleStatus] = useState("");
  const [projectName, setProjectName] = useKept("projectName", "");
  const [projectPurpose, setProjectPurpose] = useKept("projectPurpose", "");
  const [projectWork, setProjectWork] = useKept("projectWork", "");
  const [projectOutcome, setProjectOutcome] = useKept("projectOutcome", "");
  const [projectLiveUrl, setProjectLiveUrl] = useKept("projectLiveUrl", "");
  const [candidateType, setCandidateType] = useKept("candidateType", "fresher");
  const [retryGeneral, setRetryGeneral] = useKept("retryGeneral", false);
  const [stage, setStage] = useKept("stage", "input"); // input | analyzing | analyzed | tailoring | done
  const [analysis, setAnalysis] = useKept("analysis", null);
  const [analyzedInputs, setAnalyzedInputs] = useKept("analyzedInputs", null);
  const [resumeText, setResumeText] = useKept("resumeText", "");
  const [result, setResult] = useKept("result", null);
  const [error, setError] = useKept("error", "");

  const [builderResume, setBuilderResume] = useKept("builderResume", null);
  const [over, setOver] = useState(false);
  const [downloading, setDownloading] = useState("");
  const [templateStyle, setTemplateStyle] = useKept("templateStyle", preferredTemplate);
  const [coverLetter, setCoverLetter] = useState("");
  const [coverCopied, setCoverCopied] = useState(false);
  const [coverLoading, setCoverLoading] = useState(false);
  const [coverError, setCoverError] = useState("");
  const [historySaving, setHistorySaving] = useState(false);
  const [historySaved, setHistorySaved] = useState(false);
  const [savedHistoryId, setSavedHistoryId] = useState(null);
  const [workflowDraftId, setWorkflowDraftId] = useKept("workflowDraftId", null);
  const [workflowSaveState, setWorkflowSaveState] = useState("");
  const [workflowSaveError, setWorkflowSaveError] = useState("");
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [historyError, setHistoryError] = useState("");
  const workflowDraftIdRef = useRef(workflowDraftId);
  workflowDraftIdRef.current = workflowDraftId;
  const workflowQueueRef = useRef(Promise.resolve());
  const workflowVersionRef = useRef(0);
  const workflowSourceRef = useRef("");
  const workflowFinalizingRef = useRef(false);
  useEffect(() => {
    setCoverLetter("");
    setCoverError("");
    setHistoryError("");
  }, [result]);
  const [updatingSkills, setUpdatingSkills] = useState(false);
  const [skillChoices, setSkillChoices] = useKept("skillChoices", []);
  const [confirmedSkills, setConfirmedSkills] = useKept("confirmedSkills", []);
  const [pdf, setPdf] = useState(null);
  const [previewAttempt, setPreviewAttempt] = useState(0);
  const [steps, setSteps] = useKept("steps", {});
  const [questionPlan, setQuestionPlan] = useKept("tailorQuestionPlan", []);
  const [questionAnswers, setQuestionAnswers] = useKept("tailorQuestionAnswers", {});
  const [questionIndex, setQuestionIndex] = useKept("tailorQuestionIndex", 0);
  const draft = useMemo(() => result?.resume ? { ...result.resume, template: templateStyle } : null,
    [result?.resume, templateStyle]);
  useEffect(() => {
    setHistorySaved(Boolean(savedHistoryId && savedSnapshot && draft && savedSnapshot === JSON.stringify(draft)));
  }, [draft, savedHistoryId, savedSnapshot]);
  const scoreChange = result?.after && result.before ? result.after.score - result.before.score : 0;
  const newlyMatched = result?.after?.matched.filter((term) => !result.before.matched.includes(term)) || [];
  const pdfIsCurrent = pdf?.resume === draft && pdf?.attempt === previewAttempt;
  const pdfReady = pdfIsCurrent && !!pdf?.file && !pdf?.error;
  const generalResult = result?.mode === "general";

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
    if (stage !== "input") resultsRef.current?.scrollIntoView({ block: "start" });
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
    && analyzedInputs?.jd === jd.trim();

  useEffect(() => {
    if (resumeText) workflowSourceRef.current = resumeText;
  }, [resumeText]);

  useEffect(() => {
    if (!hasResume || historySaved || view !== "tailor") return undefined;
    const savedStage = stage === "analyzing" || stage === "tailoring"
      ? (analysis ? "analyzed" : "input") : stage;
    const sourceText = mode === "paste" ? pasted.trim() : (resumeText || workflowSourceRef.current || "");
    const workflow = {
      version: 1,
      input_mode: mode,
      stage: savedStage,
      candidate_type: candidateType,
      template: templateStyle,
      target_role: targetRole,
      source_text: sourceText,
      pasted: mode === "paste" ? pasted : "",
      file_name: file?.name || "",
      builder_resume: mode === "builder" ? builderResume : null,
      project_name: projectName,
      project_purpose: projectPurpose,
      project_work: projectWork,
      project_outcome: projectOutcome,
      project_live_url: projectLiveUrl,
      analysis,
      analyzed_inputs: analysis ? {
        jd: analyzedInputs?.jd || jd.trim(),
        project_notes: analyzedInputs?.projectNotes || projectNotes.trim(),
      } : null,
      result,
      error,
      steps,
      skill_choices: skillChoices,
      confirmed_skills: confirmedSkills,
      question_plan: questionPlan,
      question_answers: questionAnswers,
      question_index: questionIndex,
      retry_general: retryGeneral,
    };
    const title = targetRole.trim() || file?.name || builderResume?.name || "Resume draft";
    const version = ++workflowVersionRef.current;
    const timer = window.setTimeout(() => {
      workflowQueueRef.current = workflowQueueRef.current.catch(() => {}).then(async () => {
        if (version !== workflowVersionRef.current || workflowFinalizingRef.current) return;
        if (version === workflowVersionRef.current) setWorkflowSaveState("saving");
        setWorkflowSaveError("");
        const form = new FormData();
        form.append("workflow_json", JSON.stringify(workflow));
        form.append("title", title.slice(0, 140));
        form.append("target_role", targetRole.trim());
        form.append("job_description", jd.trim());
        if (sourceText) form.append("source_text", sourceText);
        else if (mode === "file" && file) form.append("file", file);
        const id = workflowDraftIdRef.current;
        if (id) form.append("draft_id", id);
        try {
          let response = await fetch(`${api}/api/resume/history/drafts`, { method: "POST", body: form });
          if (response.status === 404 && id) {
            form.delete("draft_id");
            response = await fetch(`${api}/api/resume/history/drafts`, { method: "POST", body: form });
          }
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.detail || "Could not save resume progress.");
          if (version !== workflowVersionRef.current) return;
          workflowDraftIdRef.current = data.id;
          setWorkflowDraftId(data.id);
          setSavedHistoryId(data.id);
          if (!sourceText && data.source_text) {
            workflowSourceRef.current = data.source_text;
            setResumeText(data.source_text);
          }
          onHistorySavedRef.current?.();
          if (version === workflowVersionRef.current) setWorkflowSaveState("saved");
        } catch (err) {
          if (version === workflowVersionRef.current) {
            setWorkflowSaveState("error");
            setWorkflowSaveError(err?.message || "Could not save resume progress.");
          }
        }
      });
    }, 350);
    // Leave the last pending save alive on component unmount so changing to
    // Home or another tool still writes the most recent workflow snapshot.
    // New edits and explicit resets invalidate stale timers with the version ref.
    return undefined;
  }, [api, view, hasResume, historySaved, mode, file, pasted, jd, targetRole, candidateType, templateStyle,
    builderResume, resumeText, projectName, projectPurpose, projectWork, projectOutcome, projectLiveUrl,
    analysis, analyzedInputs, result, error, steps, skillChoices, confirmedSkills, questionPlan, questionAnswers,
    questionIndex, retryGeneral, stage, projectNotes]);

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
    workflowVersionRef.current += 1;
    workflowFinalizingRef.current = false;
    workflowSourceRef.current = "";
    workflowDraftIdRef.current = null;
    setWorkflowDraftId(null);
    setSavedHistoryId(null);
    setSavedSnapshot("");
    setHistorySaved(false);
    setWorkflowSaveState("");
    setWorkflowSaveError("");
    setResumeText("");
    setAnalysis(null);
    setAnalyzedInputs(null);
    setResult(null);
    setStage("input");
    setSteps({});
    setError("");
    setFile(f);
  };

  const runAnalyze = async () => {
    if (!canAnalyze) return;


    setStage("analyzing");
    setSteps({ parse: "running", match: "running" });
    setQuestionPlan([]); setQuestionAnswers({}); setQuestionIndex(0);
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
      setSteps((current) => ({ ...current, parse: "done", match: "done" }));
      setSkillChoices(data.skill_choices || []);
      setConfirmedSkills([]);
      setResumeText(data.resume_text);
      setStage("analyzed");
    } catch (err) {


      setError(err.message || "Couldn't analyze this resume.");
      setStage("input");
    }
  };

  const runTailor = async (answers = questionAnswers) => {
    if (!analysisIsCurrent || !projectComplete) return;
    setRetryGeneral(false);
    setStage("tailoring");
    setSteps({});
    setError("");
    try {
      const res = await fetch(`${api}/api/resume/tailor-stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(mode === "builder" ? { resume: builderResume } : { resume_text: resumeText }),
          job_description: analyzedInputs.jd, template: templateStyle,
          candidate_type: candidateType,
          project_name: projectName.trim(),
          project_notes: projectNotes.trim(),
          project_live_url: projectLiveUrl.trim(),
          target_role: targetRole.trim(),
          confirmed_skills: confirmedSkills,
          confirmed_facts: questionPlan.flatMap((item) => {
            const fact = (answers[item.id] || "").trim();
            return fact ? [{ section: item.section, entry: item.entry, company: item.company || "",
              bullet_index: item.bullet_index, fact, skill: item.kind === "skill" ? item.skill : "" }] : [];
          }),

          generation_id: globalThis.crypto?.randomUUID?.(),
        })
      });
      if (!res.ok) {
        const problem = await res.json().catch(() => ({}));
        throw new Error(typeof problem.detail === "string" ? problem.detail : "Couldn't generate the resume.");
      }
      const data = await readSteps(res, ({ step, status }) => setSteps((all) => ({ ...all, [step]: status })));
      setResult(data);
      setStage("done");
    } catch (err) {
      setError(err.message || "Couldn't generate the resume.");
      setRetryGeneral(false); setStage("failed");
    }
  };

  const beginTailoring = () => {
    const plan = buildTailoringQuestions({ resume: mode === "builder" ? builderResume : null, text: resumeText, analysis });
    setQuestionPlan(plan); setQuestionAnswers({}); setQuestionIndex(0);
    if (!plan.length) runTailor({});
    else setStage("questioning");
  };

  const advanceQuestion = (skip = false) => {
    const question = questionPlan[questionIndex];
    const nextAnswers = { ...questionAnswers };
    if (skip) delete nextAnswers[question.id];
    setQuestionAnswers(nextAnswers);
    if (questionIndex + 1 < questionPlan.length) setQuestionIndex(questionIndex + 1);
    else runTailor(nextAnswers);
  };

  const skipAllQuestions = () => {
    setQuestionAnswers({});
    runTailor({});
  };

  const runGeneralTailor = async () => {
    if (!canTailorGeneral) return;
    setRetryGeneral(true);
    setSteps({ parse: "running" });
    setStage("tailoring");
    setError("");
    setAnalysis(null);
    setResult(null);
    try {
      const form = new FormData();
      form.append("template", templateStyle);
      form.append("candidate_type", candidateType);
      form.append("target_role", targetRole.trim());
      form.append("project_name", projectName.trim());
      form.append("project_notes", projectNotes.trim());
      form.append("project_live_url", projectLiveUrl.trim());
      const generationId = globalThis.crypto?.randomUUID?.();
      if (generationId) form.append("generation_id", generationId);
      if (mode === "file") form.append("file", file);
      else form.append("resume_text", pasted.trim());
      const res = await fetch(`${api}/api/resume/tailor-general?stream=true`, { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(typeof data.detail === "string" ? data.detail : "Couldn't generate the resume.");
      }
      const data = res.headers.get("content-type")?.includes("application/x-ndjson")
        ? await readSteps(res, ({ step, status }) => setSteps((all) => ({ ...all, [step]: status })))
        : await res.json();
      setResult(data);
      setStage("done");
    } catch (err) {
      const connectionError = err instanceof TypeError || ["AbortError", "TimeoutError"].includes(err.name);
      setError(connectionError
        ? "The connection timed out or was interrupted. Your inputs are still here. Please retry the draft."
        : err.message || "Couldn't generate the resume.");
      setSteps(all => Object.fromEntries(Object.entries(all).map(([key, value]) => [key, value === "running" ? "failed" : value])));
      setRetryGeneral(true); setStage("failed");
    }
  };

  const toggleRequiredSkill = async (skill) => {
    if (updatingSkills || !result?.base_resume) return;
    const selected = new Set(result.selected_skills);
    if (selected.has(skill)) selected.delete(skill);
    else selected.add(skill);
    try {
      await updateDraft({}, [...selected]);
    } catch (err) {
      setError(err.message);
    }
  };

  const updateDraft = async (changes, selected = result.selected_skills || []) => {
    setUpdatingSkills(true);
    setError("");
    try {
      const general = result.mode === "general";
      const base = { ...(result.base_resume || result.resume), ...changes, template: templateStyle };
      const response = await fetch(`${api}/api/resume/${general ? "builder/preview" : "tailor-review"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume: base, page_mode: "one", source_text: resumeText,
          job_description: general ? "" : analyzedInputs.jd, selected_skills: selected }),
      });
      const update = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof update.detail === "string" ? update.detail : "Couldn’t update your draft. Try again.");
      setResult(current => current === result ? {
        ...current, ...update, base_resume: base, selected_skills: selected,
        ai_edits: current.ai_edits,
        resume: general ? { ...base, changes: [] } : update.resume,
      } : current);
    } finally {
      setUpdatingSkills(false);
    }
  };

  const download = async (format) => {
    if (updatingSkills) return;
    setDownloading(format);
    try {
      const blob = format === "pdf" && pdfIsCurrent && pdf.file
        ? pdf.file : await fetchResumeFile(api, format, draft);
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
    workflowVersionRef.current += 1;
    workflowFinalizingRef.current = false;
    workflowSourceRef.current = "";
    workflowDraftIdRef.current = null;
    setWorkflowDraftId(null);
    setWorkflowSaveState("");
    setWorkflowSaveError("");
    setStage("input"); setAnalysis(null); setResult(null); setError(""); setFile(null); setPasted(""); setJd("");
    setTemplateStyle("classic");
    setAnalyzedInputs(null); setResumeText(""); setTargetRole(""); setProjectName("");
    setSkillChoices([]); setConfirmedSkills([]); setPdf(null); setBuilderResume(null);
    setSavedHistoryId(null); setSavedSnapshot(""); setHistorySaved(false); setHistoryError("");
    if (mode === "builder") setMode("file");
    setProjectPurpose(""); setProjectWork(""); setProjectOutcome(""); setProjectLiveUrl("");
  };

  const openDraftForTailoring = (structuredResume, job, role, profile) => {
    reset();
    setMode("builder");
    setBuilderResume(structuredResume);
    setTemplateStyle(structuredResume.template || "classic");
    setJd(job);
    setTargetRole(role);
    setCandidateType(profile);
    setView("tailor");
  };

  useEffect(() => {
    if (!savedItem?.resume) return;
    if (savedItem.status === "in_progress" && savedItem.workflow) {
      const workflow = savedItem.workflow;
      const sourceText = savedItem.source_text || workflow.source_text || workflow.pasted || "";
      const inputMode = workflow.input_mode === "builder" && workflow.builder_resume ? "builder" : "paste";
      const restoredBuilder = inputMode === "builder" ? workflow.builder_resume : null;
      const restoredPaste = inputMode === "paste" ? (workflow.pasted || sourceText) : "";
      const restoredJob = savedItem.job_description || "";
      const restoredProjectNotes = [
        ["Purpose", workflow.project_purpose || ""],
        ["Implementation", workflow.project_work || ""],
        ["Outcome", workflow.project_outcome || ""],
      ].filter(([, value]) => value.trim()).map(([label, value]) => `- ${label}: ${value.trim()}`).join("\n");
      const restoredAnalysis = workflow.analysis || null;
      const restoredStage = workflow.stage === "analyzing" || workflow.stage === "tailoring"
        ? (restoredAnalysis ? "analyzed" : "input") : (workflow.stage || "input");

      setMode(inputMode);
      setFile(null);
      setPasted(restoredPaste);
      setBuilderResume(restoredBuilder);
      setJd(restoredJob);
      setTargetRole(savedItem.target_role || workflow.target_role || "");
      setTemplateStyle(workflow.template || savedItem.resume.template || preferredTemplate);
      setCandidateType(workflow.candidate_type || "fresher");
      setResumeText(sourceText);
      workflowSourceRef.current = sourceText;
      setAnalysis(restoredAnalysis);
      setAnalyzedInputs(restoredAnalysis ? {
        resumeInput: inputMode === "builder" ? restoredBuilder : restoredPaste,
        jd: workflow.analyzed_inputs?.jd || restoredJob.trim(),
        projectNotes: workflow.analyzed_inputs?.project_notes || restoredProjectNotes,
      } : null);
      setResult(workflow.result || null);
      setError(workflow.error || "");
      setSteps(workflow.steps || {});
      setSkillChoices(workflow.skill_choices || []);
      setConfirmedSkills(workflow.confirmed_skills || []);
      setQuestionPlan(workflow.question_plan || []);
      setQuestionAnswers(workflow.question_answers || {});
      setQuestionIndex(workflow.question_index || 0);
      setRetryGeneral(Boolean(workflow.retry_general));
      setProjectName(workflow.project_name || "");
      setProjectPurpose(workflow.project_purpose || "");
      setProjectWork(workflow.project_work || "");
      setProjectOutcome(workflow.project_outcome || "");
      setProjectLiveUrl(workflow.project_live_url || "");
      setSavedHistoryId(savedItem.id);
      workflowDraftIdRef.current = savedItem.id;
      setWorkflowDraftId(savedItem.id);
      setSavedSnapshot("");
      setHistorySaved(false);
      setWorkflowSaveState("saved");
      setWorkflowSaveError("");
      setStage(restoredStage);
      onOpened?.();
      return;
    }
    const savedResume = { ...savedItem.resume, template: savedItem.resume.template || "classic" };
    const savedJob = savedItem.job_description || "";
    setBuilderResume(null);
    setFile(null);
    setPasted("");
    setMode("file");
    setJd(savedJob);
    setTargetRole(savedItem.target_role || "");
    setTemplateStyle(savedResume.template);
    setResumeText(savedItem.source_text || "");
    setAnalyzedInputs({ resumeInput: null, jd: savedJob, projectNotes: "" });
    setAnalysis(null);
    setResult({
      resume: savedResume,
      base_resume: savedResume,
      mode: savedJob ? "tailored" : "general",
      before: savedItem.before || null,
      after: savedItem.after || null,
      ai_edits: { summary: false, projects: [], experience: [], warnings: [], suggestions: [] },
      required_skills: [], selected_skills: [], saved_id: savedItem.id,
    });
    setSavedHistoryId(savedItem.id);
    workflowDraftIdRef.current = savedItem.id;
    setWorkflowDraftId(savedItem.id);
    setSavedSnapshot(JSON.stringify(savedResume));
    setHistorySaved(true);
    setError("");
    setStage("done");
    onOpened?.();
  }, [savedItem, onOpened]);

  const saveToHistory = async () => {
    if (!draft || historySaving) return;
    setHistorySaving(true);
    setHistoryError("");
    workflowFinalizingRef.current = true;
    workflowVersionRef.current += 1;
    try {
      await workflowQueueRef.current.catch(() => {});
      const scoreVal = result?.after?.score ?? result?.before?.score ?? null;
      const roleLabel = targetRole || result.resume?.headline || "Saved Resume";
      const title = scoreVal != null ? `${roleLabel} · ATS ${scoreVal}%` : roleLabel;
      const itemId = savedHistoryId || workflowDraftIdRef.current;
      const payload = {
        title: title.slice(0, 140),
        job_description: result.mode === "general" ? "" : (analyzedInputs?.jd || jd || ""),
        target_role: targetRole || "",
        score: scoreVal,
        resume: draft,
        before: result.before || null,
        after: result.after || null,
        source_text: resumeText || workflowSourceRef.current || (mode === "paste" ? pasted.trim() : ""),
      };
      const url = itemId ? `${api}/api/resume/history/${itemId}` : `${api}/api/resume/history`;
      const response = await fetch(url, {
        method: itemId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Could not save resume. Try again.");
      setSavedHistoryId(data.id);
      workflowDraftIdRef.current = data.id;
      setWorkflowDraftId(data.id);
      setSavedSnapshot(JSON.stringify(draft));
      setHistorySaved(true);
      setResult((current) => current ? { ...current, saved_id: data.id } : current);
      onHistorySavedRef.current?.();
    } catch (err) {
      setHistoryError(err?.message || "Could not save resume. Try again.");
    } finally {
      workflowFinalizingRef.current = false;
      setHistorySaving(false);
    }
  };

  const [lookup, setLookup] = useState(null);
  async function findReferences() {
    const name = projectName.trim();
    setLookup({name, busy: true});
    try {
      const response = await fetch(api + "/api/resume/builder/project-optimize", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({project_name:name, research_by_name:true})
      });
      const data = await response.json();
      if (!response.ok || data.research_unavailable) throw new Error();
      setLookup({name, refs:data.references || []});
    } catch { setLookup({name, failed:true}); }
  }
  const projectFields = (<>
        <p>Include only work you personally did. Your notes will appear in the tailored resume.</p>
        <label>
          <span>Project name</span>
          <input className="rt-text" value={projectName} maxLength={100} onChange={(e) => setProjectName(e.target.value)} />
        </label>
        <button type="button" className="rt-ghost" disabled={!projectName.trim() || lookup?.busy} onClick={findReferences}>Search web by public project name</button>
        {lookup?.name === projectName.trim() && <div role="status">
          {lookup.busy ? "Searching…" : lookup.failed ? "Search unavailable. Try again." : !lookup.refs.length ? "No matching public sources found." :
            <>Verify the source and describe your own contribution below.
            {lookup.refs.map(ref => <p key={ref.url}><a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.title}</a> {ref.snippet}</p>)}</>}
        </div>}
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
  </>);

  return (
    <div className={`resume-tool${view === "builder" ? " resume-tool--builder" : ""}`}>
      {!externalView && (
        <>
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
        </>
      )}
      {builderOpened && <div hidden={view !== "builder"}>
        <ResumeBuilder api={api} active={view === "builder"} onTailor={openDraftForTailoring} />
      </div>}
      <div hidden={view !== "tailor"}>
      {!externalView && <p className="rt-note">For advanced tailoring and section-by-section editing, use Guided Resume Builder.</p>}
      <div hidden={["done","tailoring","failed"].includes(stage)}>
      <div className="rt-candidate-type" role="group" aria-label="Resume format">
        <small>{resumeProfileOrder[candidateType]}</small>
        <div className="rt-profile-right">
          <span>Choose your profile</span>
          <div className="rt-candidate-options">
            {[['fresher', 'Fresher'], ['experienced', 'Experienced']].map(([value, label]) => (
              <button key={value} type="button" aria-pressed={candidateType === value} className={candidateType === value ? 'selected' : ''} onClick={() => setCandidateType(value)}>{label}</button>
            ))}
          </div>
        </div>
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

      {!analysis && (      <details className="rt-project-notes">
        <summary>
          <span>Add project details (optional)</span>
          <ChevronDown size={16} className="rt-project-chevron" aria-hidden="true" />
        </summary>
        {projectFields}
      </details>

      )}
      <AnimatePresence>
        {error && stage !== "failed" && stage !== "done" && (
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
      {hasResume && <p className={`rt-autosave-status${workflowSaveState === "error" ? " is-error" : ""}`} role={workflowSaveState === "error" ? "alert" : "status"} aria-live="polite">
        {workflowSaveState === "saving" ? <><LoaderCircle size={14} className="spin" /> Saving progress to Recent resumes…</>
          : workflowSaveState === "saved" ? <><CheckCircle2 size={14} /> Progress saved to Recent resumes. You can continue later.</>
            : workflowSaveState === "error" ? <><XCircle size={14} /> {workflowSaveError || "Could not save progress."}</>
              : <><Bookmark size={14} /> Your progress will be saved to Recent resumes.</>}
      </p>}

      </div>
      <div ref={resultsRef} style={{scrollMarginTop: 96}} />
      <AnimatePresence mode="wait">
        {stage === "analyzing" && (
          <section className="rt-results rt-pipeline-card" role="status" aria-live="polite">
            <StepList steps={steps} onRetry={runAnalyze} />
          </section>
        )}
        {stage === "questioning" && questionPlan[questionIndex] && (
          <section className="rt-results rt-pipeline-card rt-question-stage" aria-live="polite">
            <StepList steps={steps} onRetry={() => runTailor()} />
            <AnimatePresence mode="wait">
              <TailoringQuestion key={questionPlan[questionIndex].id} question={questionPlan[questionIndex]}
                index={questionIndex} total={questionPlan.length} answer={questionAnswers[questionPlan[questionIndex].id] || ""}
                onAnswer={(value) => setQuestionAnswers((current) => ({ ...current, [questionPlan[questionIndex].id]: value }))}
                onContinue={() => advanceQuestion(false)} onSkip={() => advanceQuestion(true)} onSkipAll={skipAllQuestions} />
            </AnimatePresence>
          </section>
        )}
        {stage === "tailoring" && (
          <section className="rt-results rt-pipeline-card" role="status" aria-live="polite">
            <StepList steps={steps} general={retryGeneral} />
          </section>
        )}
        {stage === "failed" && <section className="rt-results rt-pipeline-card rt-failed-card" role="alert" aria-live="assertive">
          <div className="rt-failed-heading"><XCircle size={20} /><div><h3>We couldn’t finish this draft</h3><p>{error || "Your inputs are still here. Retry the failed step or review the inputs."}</p></div></div>
          <StepList steps={steps} general={retryGeneral} />
          <div className="rt-failed-actions">
            <button type="button" className="rt-primary" onClick={() => retryGeneral ? runGeneralTailor() : runTailor()}>Retry draft</button>
            <button type="button" className="rt-ghost" onClick={() => {setError(""); setStage(analysis ? "analyzed" : "input");}}>Review inputs</button>
          </div>
        </section>}

        {analysis && stage === "analyzed" && (() => {
          const canGenerate = analysisIsCurrent && projectComplete;
          return (
          <motion.section key="analysis" className="rt-results" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="rt-score-row">
              <ScoreRing value={analysis.score} label="estimate" />
              <div className="rt-score-text">
                <h2>Keyword and format estimate</h2>
                <p>Keywords {analysis.keyword_score}% · Format {analysis.format_score}%</p>
                <p className="rt-note">A skills mention can raise keyword overlap. Review the evidence for required skills below.</p>
              </div>
            </div>
            {analysisIsCurrent && <Questions title="Before we tailor your resume" labels={["Skills", "Projects", "Role"]}>
              <div>
                <h3>Which missing skills have you used?</h3>
                <p>Confirm only skills you can discuss. When the job lists alternatives, one is enough.</p>
                {!skillChoices.some(choice => choice.missing) && <p>No additional skills to confirm.</p>}
                <SkillReview choices={skillChoices.filter(choice => choice.missing)}
                  selected={confirmedSkills} onToggle={skill => setConfirmedSkills(prev =>
                    prev.includes(skill) ? prev.filter(item => item !== skill) : [...prev, skill])} />
                <RequiredSkillProjection analysis={analysis} />
              </div>
              <div>
                <h3>Is there another example you want to include?</h3>
                <p>Use an existing project’s exact name to add details, or enter a new project. Leave this blank to skip.</p>
                {confirmedSkills.length > 0 && <p>Did you use {confirmedSkills.join(" or ")} in this project?</p>}
                {projectFields}

              </div>
              <div>
                <h3>Which role should your summary target?</h3>
                <label>Job title<input className="rt-text" maxLength={100} value={targetRole} placeholder={roleSuggestions[0]?.title || "Use the job description"}
                  onChange={event => setTargetRole(event.target.value)} /></label>
                <p>{confirmedSkills.length ? "Skills you confirmed · " + confirmedSkills.join(", ") : "No extra skills selected."}</p>
                <p>{projectName.trim() ? "Project · " + projectName : "Using the projects already in your resume."}</p>
                <p>You can review the summary and add bullets after generation.</p>
              </div>
            </Questions>}
            <details className="rt-panel rt-checks-details"><summary>Compare your resume with the job description</summary>
            <RequirementEvidence evidence={analysis.evidence} />
            <div className="rt-kw-grid">
              <KeywordList title="Matched keywords" items={analysis.matched} kind="hit" />
              <KeywordList title="Missing keywords" items={analysis.missing} kind="miss" />
            </div>
            </details>
            <details className="rt-panel"><summary>Format checks</summary><Checks checks={analysis.checks} /></details>

            <div className="rt-results-foot">
              <div className="rt-results-foot-note">
                {!analysisIsCurrent && <p>Re-analyze to include your latest edits.</p>}
                {!projectComplete && <p>Open Projects and add the project name and your contribution, or clear the fields to skip.</p>}
                {canGenerate && (
                  <p>Ready to rewrite bullets and optimize formatting for this role.</p>
                )}
              </div>
              <motion.button type="button" className="rt-primary rt-big" onClick={beginTailoring} disabled={!canGenerate} whileHover={canGenerate ? { scale: 1.01 } : undefined} whileTap={canGenerate ? { scale: 0.98 } : undefined}>
                <Sparkles size={16} /> Generate tailored ATS resume <ArrowRight size={15} />
              </motion.button>
            </div>
          </motion.section>
          );
        })()}

        {stage === "done" && result && (
          <motion.section key="done" className="rt-results rt-result-full" aria-busy={updatingSkills} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
            <header className="rt-result-head">
              {result.before && result.after && <div className="rt-result-rings">
                <ScoreRing value={result.before.score} label="before" size={88} />
                <ArrowRight size={19} aria-hidden="true" />
                <ScoreRing value={result.after.score} label="after" size={88} delay={0.3} />
              </div>}
              <div className="rt-result-title">
                <h2>{generalResult ? "Your general resume is ready" : "Your tailored resume is ready"}</h2>
                {result.before && result.after ? <p aria-live="polite">
                  {scoreChange > 0 ? `Up ${scoreChange} points. ` : scoreChange < 0 ? `Down ${-scoreChange} points. ` : "Score unchanged. "}
                  Keywords {result.before.keyword_score}% → {result.after.keyword_score}% · Format {result.before.format_score}% → {result.after.format_score}%
                </p> : <p>{generalResult ? "No job description was used, so this result has no job-match score." : `Saved for ${targetRole || result.resume.headline || "your target role"}.`}</p>}
                <p className="rt-meta-strip">{pdfReady ? `${(pdf.file.size / 1024).toFixed(1)} KB` : "A4 PDF preview updates with your selection"} · A4 (210 × 297 mm)</p>
              </div>
              <div className="rt-save-wrap">
                <button type="button" className={`rt-save-button${historySaved ? " is-saved" : ""}`}
                  disabled={historySaving || historySaved} onClick={saveToHistory}
                  aria-label={historySaved ? "Resume saved" : historySaving ? "Saving resume" : "Save resume"}
                  title={historySaved ? "Saved" : "Save resume"}>
                  {historySaved ? <BookmarkCheck size={17} fill="currentColor" /> : historySaving ? <LoaderCircle size={17} className="spin" /> : <Bookmark size={17} />}
                  {historySaving ? "Saving…" : historySaved ? "Saved" : "Save"}
                </button>
                {historyError && <p className="rt-error" role="alert">{historyError}
                  <button type="button" className="rt-inline-retry" onClick={saveToHistory}>Retry save</button>
                </p>}
              </div>
            </header>

            {result.after && result.before && result.after.score <= result.before.score && <p className="rt-note rt-result-alert">
              {result.after.keyword_score === result.before.keyword_score && "Keyword coverage stayed the same. "}
              {result.after.format_score < result.before.format_score && "The draft passed fewer format checks. "}
              The estimate measures keywords and format checks, so wording and layout edits alone may leave it unchanged.
            </p>}
            {!!result.ai_edits?.warnings?.length && <div className="rt-panel warn rt-result-alert" role="status">
              <strong>Review before exporting</strong><p>{result.ai_edits.warnings.join(" · ")}</p>
            </div>}
            {!!result.resume.changes?.length && <div className="rt-panel rt-result-alert">
              <h3><CheckCircle2 size={16} /> Changes applied</h3>
              <ul>{result.resume.changes.map((change, index) => <li key={index}>{change}</li>)}</ul>
            </div>}
            {!!result.ai_edits?.suggestions?.length && <details className="rt-panel rt-checks-details rt-result-alert" open>
              <summary>AI suggestions held for review ({result.ai_edits.suggestions.length})</summary>
              <ul>{result.ai_edits.suggestions.map((item, index) => <li key={`${item.section}-${item.entry || "summary"}-${index}`}>
                <strong>{item.entry || (item.section === "summary" ? "Professional Summary" : item.section)}</strong>
                {item.bullet_index != null && ` · bullet ${item.bullet_index + 1}`}
                {item.suggestion && <p>{item.suggestion}</p>}
                {item.suggestion && <button type="button" className="rt-ghost" disabled={updatingSkills || !pdfReady} onClick={async () => {
                  const base = result.base_resume || result.resume;
                  const changes = item.section === "summary" ? { summary: item.suggestion } : {
                    [item.section]: base[item.section].map((row) => [row.name, row.company, row.title].includes(item.entry)
                      ? { ...row, bullets: row.bullets.map((bullet, i) => i === item.bullet_index ? item.suggestion : bullet) } : row) };
                  try {
                    await updateDraft(changes);
                    setResult((current) => ({ ...current, ai_edits: { ...current.ai_edits,
                      suggestions: current.ai_edits.suggestions.filter((other) => other !== item) } }));
                  } catch (err) { setError(err.message); }
                }}>I checked this, use it</button>}
              </li>)}</ul>
            </details>}

            <div className="rt-template-panel">
              <div><h3>Resume template</h3><p>Choose a layout. Your preview and exports update together.</p></div>
              <div className="ld-chips rt-template-strip" role="group" aria-label="Resume template">
                {resumeTemplates.map(([key, label]) => <button key={key} type="button" aria-pressed={templateStyle === key}
                  className={templateStyle === key ? "on" : ""} onClick={() => setTemplateStyle(key)}>{label}</button>)}
              </div>
            </div>
            <ResumePdfPreview file={pdfReady ? pdf.file : null} pending={!pdfReady || updatingSkills}
              error={pdfIsCurrent && pdf.error} onRetry={() => setPreviewAttempt((attempt) => attempt + 1)} />
            <div className="rt-export-actions" aria-label="Resume export actions">
              <motion.button type="button" className="rt-primary" onClick={() => download("pdf")} disabled={!pdfReady || !!downloading || updatingSkills} whileHover={pdfReady ? { scale: 1.02 } : undefined} whileTap={pdfReady ? { scale: 0.98 } : undefined}>
                {downloading === "pdf" ? <LoaderCircle size={16} className="spin" /> : <Download size={16} />} Download PDF
              </motion.button>
              <button type="button" className="rt-ghost" disabled={!pdfReady || !!downloading || updatingSkills}
                onClick={() => { const url = URL.createObjectURL(pdf.file); window.open(url, "_blank", "noopener,noreferrer"); setTimeout(() => URL.revokeObjectURL(url), 60000); }}>
                <ExternalLink size={15} /> Preview PDF
              </button>
              <button type="button" className="rt-ghost" onClick={() => download("docx")} disabled={!pdfReady || !!downloading || updatingSkills}>
                {downloading === "docx" ? <LoaderCircle size={15} className="spin" /> : <FileText size={15} />} Word (.docx)
              </button>
              <button type="button" className="rt-ghost" disabled={!pdfReady || !!downloading || updatingSkills} onClick={() => {
                const blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob); const link = document.createElement("a");
                link.href = url; link.download = `${(result.resume?.name || "resume").toLowerCase().replace(/\s+/g, "-")}.json`;
                link.click(); URL.revokeObjectURL(url);
              }}><Download size={15} /> JSON</button>
            </div>
            <div className="rt-result-quiet-actions">
              <button type="button" className="rt-ghost" onClick={() => setStage(analysis ? "analyzed" : "input")}><RotateCcw size={15} /> Back</button>
              <button type="button" className="rt-ghost" onClick={() => { setResult(null); setSavedHistoryId(null); setSavedSnapshot(""); setStage(analysis ? "analyzed" : "input"); }}><Trash2 size={15} /> Delete draft</button>
              <button type="button" className="rt-ghost" onClick={reset}><Trash2 size={15} /> Clear all</button>
            </div>
            {error && <p className="rt-error" role="alert">{error}</p>}

            <details className="rt-panel rt-checks-details rt-result-details">
              <summary>Edit resume sections and skills<ChevronDown size={16} aria-hidden="true" /></summary>
              <DraftReview api={api} resume={result.resume} jd={generalResult ? "" : (analyzedInputs?.jd || jd)}
                role={targetRole} disabled={updatingSkills || !!downloading || historySaving || coverLoading || !pdfReady}
                onApply={updateDraft} focusSkills={(result.after?.evidence || []).filter((item) => item.status !== "covered").map((item) => item.skill)}
                skills={result.required_skills?.length
                  ? <SkillReview choices={result.required_skills} selected={result.selected_skills || []}
                      onToggle={toggleRequiredSkill} busy={updatingSkills} draftReady />
                  : <p>{result.resume.skills?.flatMap((group) => group.items || []).join(", ") || "No skills listed."} Edit individual skills in Guided Resume Builder.</p>} />
            </details>
            {result.after && <details className="rt-panel rt-checks-details rt-result-details">
              <summary>Skills and job evidence<ChevronDown size={16} aria-hidden="true" /></summary>
              <RequiredSkillProjection analysis={result.after} />
              <RequirementEvidence evidence={result.after.evidence} />
            </details>}
            {result.after && <details className="rt-panel rt-checks-details rt-result-details">
              <summary>Keyword lists<ChevronDown size={16} aria-hidden="true" /></summary>
              <div className="rt-kw-grid">
                <KeywordList title="Newly matched keywords" items={newlyMatched} kind="hit" />
                <KeywordList title="Keywords still missing" items={result.after.missing || []} kind="miss" />
              </div>
            </details>}
            {result.after && <details className="rt-panel rt-checks-details rt-result-details">
              <summary>Format checks<ChevronDown size={16} aria-hidden="true" /></summary>
              <Checks checks={result.after.checks} />
            </details>}
            <details className="rt-panel rt-checks-details rt-result-details">
              <summary>Version diff<ChevronDown size={16} aria-hidden="true" /></summary>
              <div className="rt-diff-grid">
                <div className="rt-diff-col"><strong>Original input</strong><p>{resumeText || "Original file not retained in this saved draft."}</p></div>
                <div className="rt-diff-col is-tailored"><strong>Tailored output</strong><p>{result.resume.summary || "Resume summary"}</p></div>
              </div>
            </details>
            <details className="rt-panel rt-checks-details rt-result-details">
              <summary>Cover letter<ChevronDown size={16} aria-hidden="true" /></summary>
              <div className="rt-cover-tools">
                <p>Generate a letter from this resume and target role.</p>
                <div className="rt-download">
                  <button type="button" className="rt-primary" disabled={coverLoading} onClick={async () => {
                    setCoverLoading(true); setCoverError("");
                    try {
                      const response = await fetch(`${api}/api/resume/cover-letter`, { method: "POST", headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ resume: draft, job_description: generalResult ? "" : (analyzedInputs?.jd || jd), target_role: targetRole || result.resume?.headline || "" }) });
                      const data = await response.json().catch(() => ({}));
                      if (!response.ok) throw new Error(data.detail || `HTTP ${response.status}`);
                      if (data.cover_letter) setCoverLetter(data.cover_letter);
                    } catch (err) { setCoverError(err.message || "Failed to generate cover letter"); }
                    finally { setCoverLoading(false); }
                  }}><Sparkles size={14} /> {coverLoading ? "Generating…" : coverLetter ? "Regenerate cover letter" : "Generate cover letter"}</button>
                  {coverLetter && <button type="button" className="rt-ghost" onClick={() => { navigator.clipboard?.writeText(coverLetter); setCoverCopied(true); setTimeout(() => setCoverCopied(false), 1600); }}>{coverCopied ? "Copied ✓" : "Copy"}</button>}
                </div>
                {coverError && <p className="rt-error" role="alert">{coverError}</p>}
                {coverLetter && <textarea className="rt-text" rows={8} value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} />}
              </div>
            </details>
            <details className="rt-panel rt-checks-details rt-result-details">
              <summary>Project demos and publication tips<ChevronDown size={16} aria-hidden="true" /></summary>
              <ProjectDemos projects={result.resume.projects || []} />
            </details>
          </motion.section>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}
