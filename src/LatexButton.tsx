import { useState } from "react";
import { FileDown } from "lucide-react";
export function LatexButton({ draft }: { draft: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    draft: string;
    source: string;
    pages: number;
  } | null>(null);
  const [error, setError] = useState("");
  function save(blob: Blob, ext: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download =
      (draft
        .split("\n")[0]
        .replace(/[^\p{L}\d -]/gu, "")
        .trim() || "Resume") +
      " - Resume." +
      ext;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function compile() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const data = await chrome.runtime.sendNativeMessage(
        "local.resumefit.latex",
        { text: draft },
      );
      if (data.error) {
        setError(data.error);
        return;
      }
      save(
        new Blob([Uint8Array.from(atob(data.pdf), (c) => c.charCodeAt(0))], {
          type: "application/pdf",
        }),
        "pdf",
      );
      setResult({ draft, source: data.source, pages: data.pages });
    } catch {
      setError(
        "Chrome could not reach the local compiler. Reload ResumeFit and check the helper setup in README. The browser preview is still available.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button
        className="primary"
        disabled={busy || !draft.trim()}
        onClick={compile}
      >
        <FileDown />
        {busy ? "Compiling locally…" : "Generate LaTeX PDF"}
      </button>
      {error && <aside role="alert">{error}</aside>}
      {result?.draft === draft && (
        <section role="status">
          PDF generated
          {result.pages
            ? " · " + result.pages + (result.pages === 1 ? " page" : " pages")
            : ""}
          . Check Downloads.
          <button
            onClick={() =>
              save(new Blob([result.source], { type: "text/plain" }), "tex")
            }
          >
            Save matching .tex
          </button>
        </section>
      )}
    </div>
  );
}
