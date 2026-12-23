import { useEffect, useRef, useState } from "react";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export default function ResumePdfPreview({ file, pending, error, onRetry }) {
  const pages = useRef(null);
  const [loaded, setLoaded] = useState(null);

  useEffect(() => {
    if (!file) {
      pages.current?.replaceChildren();
      return undefined;
    }
    let disposed = false;
    let loading;
    let rendering;

    async function draw() {
      const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (disposed) return;
      GlobalWorkerOptions.workerSrc = workerUrl;
      loading = getDocument({ data: bytes, isEvalSupported: false });
      const pdf = await loading.promise;
      const canvases = [];
      for (let number = 1; number <= pdf.numPages && !disposed; number++) {
        const page = await pdf.getPage(number);
        if (disposed) return;
        const width = pages.current?.clientWidth || 700;
        const scale = width * (window.devicePixelRatio || 1) / page.getViewport({ scale: 1 }).width;
        const viewport = page.getViewport({ scale: Math.max(1.5, Math.min(scale, 2.5)) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `Resume PDF page ${number} of ${pdf.numPages}`);
        rendering = page.render({ canvas, viewport });
        await rendering.promise;
        canvases.push(canvas);
      }
      if (disposed) return;
      pages.current.replaceChildren(...canvases);
      setLoaded({ file, pages: pdf.numPages });
    }
    draw().catch(() => {
      if (!disposed) setLoaded({ file, error: true });
    });
    return () => {
      disposed = true;
      rendering?.cancel();
      loading?.destroy().catch(() => {});
    };
  }, [file]);

  const [download, setDownload] = useState(null);
  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setDownload({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const result = loaded?.file === file ? loaded : null;
  const updating = pending || (!!file && !result && !error);
  const failed = error || result?.error;
  const rendered = !!loaded?.pages && !!file;
  return (
    <section className="rb-preview" aria-label="Live PDF preview">
      <div className="rb-bar rb-preview-head">
        <div>
          <h3>Live PDF preview</h3>
          <p role="status">
            {failed ? "The PDF preview could not be displayed." : updating ? "Updating PDF preview…" :
              result?.pages ? `A4 · ${result.pages} ${result.pages === 1 ? "page" : "pages"}` : "A4 · 210 × 297 mm"}
          </p>
        </div>
        <div className="rb-actions">
          {failed && <button type="button" className="rt-ghost" onClick={onRetry}>Retry preview</button>}
          {!pending && download?.file === file && download?.url && (
            <a className="rt-ghost" href={download.url} target="_blank" rel="noopener noreferrer">Open PDF</a>
          )}
        </div>
      </div>
      <div className="rb-pdf-pages" ref={pages} aria-busy={updating} hidden={!rendered} />
      {!rendered && <div className="rb-paper-empty">
        {failed ? "You can still download the PDF from Review and export." :
          updating ? "Preparing your PDF…" : "Add your name and one section to preview the PDF."}
      </div>}
    </section>
  );
}
