import ChristmasGreeting from "./ChristmasGreeting";
import { useEffect, useState } from "react";
import { FilePenLine, FileText, ScanText, Trash2 } from "lucide-react";
import WorkspaceBanner from "./WorkspaceBanner";
import { resumeTemplates } from "./resumeTemplates";

function savedDate(value) {
  if (!value) return null;
  const date = new Date(/(Z|[+-]\d\d:\d\d)$/.test(value) ? value : value + "Z");
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(undefined, {
    month: "short", day: "numeric", year: "numeric",
  });
}

function templateLabel(value) {
  return resumeTemplates.find(([id]) => id === value)?.[1] || value || "Resume";
}

export default function ResumeHome({ api, resumes, loading, error, retry, onSelect, onOpen, onDelete }) {
  const [draft, setDraft] = useState(null);
  const [draftError, setDraftError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState(true);
  const [confirmingDelete, setConfirmingDelete] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    setPending(true);
    setDraftError("");
    fetch(`${api}/api/resume/builder`, { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const { draft, revision, updated_at } = await res.json();
        if (!controller.signal.aborted) setDraft(draft ? {
          id: "guided", title: draft.target_role || draft.resume?.name || "Untitled resume",
          mode: "Guided draft", created_at: updated_at, revision,
        } : null);
      })
      .catch(() => { if (!controller.signal.aborted) setDraftError("Couldn’t load your guided draft."); })
      .finally(() => { if (!controller.signal.aborted) setPending(false); });
    return () => controller.abort();
  }, [api, refresh]);

  async function removeDraft() {
    setPending(true);
    setDraftError("");
    try {
      const res = await fetch(`${api}/api/resume/builder?revision=${draft.revision}`, { method: "DELETE" });
      if (res.status === 409) {
        setDraft(null);
        setDraftError("The draft changed in another tab. Reload it before deleting.");
      } else if (!res.ok) throw new Error();
      else { setDraft(null); return true; }
    } catch {
      setDraftError("Couldn’t delete your guided draft.");
    } finally {
      setPending(false);
    }
    return false;
  }

  const items = draft ? [draft, ...resumes].sort((a, b) => (b.updated_at || b.created_at || "").localeCompare(a.updated_at || a.created_at || "")) : resumes;
  return (
    <div className="resume-home">
      <ChristmasGreeting />
      <WorkspaceBanner kind="resume" title="Build a resume for your next role"
        description="Start with a guided draft or compare your resume with a job description to see which skills to highlight.">
        <button type="button" onClick={() => onSelect("builder")}><FilePenLine size={17} />{draft ? "Continue draft" : "Guided Resume"}</button>
        <button type="button" onClick={() => onSelect("tailor")}><ScanText size={17} />ATS Match &amp; Tailoring</button>
      </WorkspaceBanner>
      <h2>Recent resumes and drafts</h2>
      {(draftError || error) && <p role="alert">{draftError} {error && "Couldn’t load saved resumes."}
        <button type="button" className="rt-ghost" onClick={() => { setRefresh((n) => n + 1); retry(); }}>Reload</button>
      </p>}
      {(loading || pending) && <p role="status">Updating resumes…</p>}
      {!items.length && !pending && !loading && !error && !draftError &&
        <p className="resume-empty">Choose “Save draft” in Guided Resume or “Save to History” after tailoring to find your work here.</p>}
      {items.map((item) => {
        const guided = item.id === "guided";
        const inProgress = item.status === "in_progress";
        const Icon = guided || inProgress ? FilePenLine : FileText;
        const template = item.resume?.template || item.workflow?.template;
        return (
          <div key={item.id} className={`resume-entry${confirmingDelete === item.id ? " is-confirming" : ""}`}>
            <button type="button" className="resume-open" onClick={() => guided ? onSelect("builder") : onOpen(item)}>
              <Icon size={21} />
              <span><strong>{item.title}</strong>
                <small>{[guided ? item.mode : templateLabel(template), inProgress && "In progress", savedDate(item.updated_at || item.created_at), item.tagged && "Tagged"].filter(Boolean).join(" · ")}</small>
              </span>
              <span>{guided || inProgress ? <><FilePenLine size={14} /> Continue</> : "Open"}</span>
            </button>
            <button type="button" className="resume-remove" aria-label={`Delete ${item.mode} — ${item.title}`}
              title="Delete" disabled={guided && pending} onClick={() => setConfirmingDelete(confirmingDelete === item.id ? null : item.id)}>
              <Trash2 size={17} />
            </button>
            {confirmingDelete === item.id && <div className="resume-delete-confirm" role="group" aria-label={`Confirm deleting ${item.title}`}>
              <span>Delete this resume?</span>
              <button type="button" className="rt-ghost" disabled={guided && pending} onClick={async () => {
                if (guided) { if (await removeDraft()) setConfirmingDelete(null); }
                else if (await onDelete(item)) setConfirmingDelete(null);
              }}>Delete</button>
              <button type="button" className="rt-ghost" onClick={() => setConfirmingDelete(null)}>Cancel</button>
            </div>}
          </div>
        );
      })}
    </div>
  );
}
