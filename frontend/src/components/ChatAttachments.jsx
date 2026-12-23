import { useEffect, useRef, useState } from "react";
import { File, FileText, Image, Plus } from "lucide-react";
import { ACCEPT } from "./Attachments";

const choices = [
  [Image, "Images", "image/jpeg,image/png,image/webp"],
  [FileText, "PDF", ".pdf"],
  [File, "Word, text and code", ACCEPT.replace(".pdf,", "")],
];

export default function ChatAttachments({ disabled, onFiles, buttonRef }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef(null);
  const picker = useRef(null);
  const trigger = buttonRef;
  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!wrapper.current?.contains(event.target)) setOpen(false);
    }
    function escape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={wrapper} className="chat-attach">
      <input ref={picker} type="file" multiple hidden onChange={(event) => {
        onFiles(Array.from(event.target.files));
        event.target.value = "";
      }} />
      <button ref={trigger} type="button" className="attach-btn" disabled={disabled}
        aria-label="Attach files" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Plus size={21} />
      </button>
      {open && <div className="chat-file-popover" role="group" aria-label="Choose attachment type">
        {choices.map(([Icon, label, accept]) => (
          <button key={label} type="button" disabled={disabled} onClick={() => {
            picker.current.accept = accept;
            picker.current.click();
            setOpen(false);
            trigger.current?.focus();
          }}>
            <Icon size={18} /> {label}
          </button>
        ))}
        <small>Images are read by Amazon Bedrock.</small>
      </div>}
    </div>
  );
}
