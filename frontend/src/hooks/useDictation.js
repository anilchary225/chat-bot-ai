import { useCallback, useEffect, useRef, useState } from "react";

const messages = {
  "not-allowed": "Allow microphone access in your browser and device settings, then try again.",
  "service-not-allowed": "Speech recognition is blocked. Check browser permissions or use keyboard dictation.",
  "audio-capture": "No microphone available. Check your input device and try again.",
  "no-speech": "No speech detected. Tap the microphone and try again.",
  network: "Voice recognition could not connect. Check your connection or use keyboard dictation.",
};

export default function useDictation(input, setInput, chatId, view) {
  const active = useRef(null);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState("");

  const cancel = useCallback(() => {
    const session = active.current;
    active.current = null;
    session?.abort();
    setListening(false);
    setNotice("");
  }, []);
  useEffect(() => () => cancel(), [cancel, chatId, view]);

  function toggle() {
    if (active.current) {
      active.current.stop();
      return;
    }
    if (!window.isSecureContext) return setNotice("Open Zenoxi over HTTPS to use your microphone.");
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return setNotice("This browser doesn’t support voice input. Try your keyboard’s microphone.");
    try {
      const session = new Speech();
      active.current = session;
      session.lang = navigator.language || "en-US";
      session.interimResults = true;
      const prefix = input.trimEnd();
      let heard = false;
      session.onresult = ({ results }) => {
        if (active.current !== session) return;
        const words = Array.from(results, (r) => r[0]?.transcript?.trim()).filter(Boolean).join(" ");
        if (words) {
          heard = true;
          setInput([prefix, words].filter(Boolean).join(" "));
        }
      };
      const finish = (message) => {
        if (active.current !== session) return;
        active.current = null;
        setListening(false);
        setNotice(message);
      };
      session.onerror = ({ error }) => finish(messages[error] || "Dictation stopped. Try again or use keyboard dictation.");
      session.onend = () => finish(heard ? "" : messages["no-speech"]);
      setNotice("");
      setListening(true);
      session.start();
    } catch {
      active.current = null;
      setListening(false);
      setNotice("Couldn’t start dictation. Check microphone access and try again.");
    }
  }
  return { listening, notice, toggle, cancel };
}
