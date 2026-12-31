import { useState } from "react";
import { addSkills, analyze, suggest, apply, type Term } from "./engine";
import { readFile } from "./io";
type Report = ReturnType<typeof analyze>;
export function Gaps({
  draft,
  terms,
  base,
  report,
  update,
}: {
  draft: string;
  terms: Term[];
  base: Report;
  report: Report;
  update: (text: string) => void;
}) {
  const [selected, select] = useState<string[]>([]);
  const [check, setCheck] = useState("");
  const missing = report.results.filter((t) => !t.evidence);
  const gained = report.results.filter(
    (t, i) => t.evidence && !base.results[i].evidence,
  );
  const delta = Number(report.score) - Number(base.score);
  const fixes = suggest(draft, terms).filter(
    (c) =>
      c.label.startsWith("Spell out") || c.label.startsWith("Name the tools"),
  );
  const choices = missing.filter(
    (t) =>
      t.group !== "Duties" &&
      !/bachelor|master|degree|year|certifi|diploma|phd/i.test(t.name),
  );
  const picked = choices
    .filter((t) => selected.includes(t.name))
    .map((t) => t.name);
  const preview = addSkills(draft, picked);
  return (
    <>
      <section className="gaps">
        <h3>
          Keyword changes{" "}
          {delta !== 0 && (
            <span>
              {delta > 0 ? "+" : ""}
              {delta} points
            </span>
          )}
        </h3>
        {gained.length > 0 ? (
          <>
            {gained.map((t) => (
              <details key={t.name}>
                <summary>✓ {t.name}</summary>
                {t.evidence}
              </details>
            ))}
          </>
        ) : (
          <p>Reordering alone doesn’t add matches.</p>
        )}
        {fixes.length > 0 && (
          <button
            className="outline"
            onClick={() => update(apply(draft, fixes))}
          >
            Apply supported keywords
          </button>
        )}
        {missing.length > 0 ? (
          <>
            <h3>Remaining gaps · {missing.length}</h3>
            {choices.length > 0 && (
              <>
                <p>
                  Select only skills you’ve used or studied. Applying them
                  finishes the edit review below.
                </p>
                <div className="choices">
                  {choices.map((t) => (
                    <label key={t.name}>
                      <input
                        name="confirmed-skill"
                        type="checkbox"
                        checked={picked.includes(t.name)}
                        onChange={(e) =>
                          select(
                            e.target.checked
                              ? [...picked, t.name]
                              : picked.filter((n) => n !== t.name),
                          )
                        }
                      />
                      {t.name}
                    </label>
                  ))}
                </div>
                <button
                  disabled={!picked.length}
                  className="outline"
                  onClick={() => {
                    update(preview);
                    select([]);
                  }}
                >
                  Add confirmed skills
                  {picked.length
                    ? " · " + analyze(preview, terms).score + "/100"
                    : ""}
                </button>
              </>
            )}
            {missing
              .filter((t) => !choices.includes(t))
              .map((t) => (
                <p key={t.name}>
                  <strong>{t.name}</strong> ·{" "}
                  {t.group === "Duties"
                    ? "Describe a real example under Experience or Projects in the draft."
                    : "Check your qualifications and edit the draft if applicable."}
                </p>
              ))}
          </>
        ) : (
          <p>All tracked keywords found.</p>
        )}
      </section>
      <details>
        <summary>Recheck saved PDF</summary>
        <p>
          Compare the exported file with this job without replacing your master.
        </p>
        <input
          name="recheck-file"
          aria-label="Recheck saved PDF"
          type="file"
          accept=".pdf"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            e.target.value = "";
            setCheck("Reading PDF…");
            try {
              const result = analyze(await readFile(f), terms);
              const gaps = result.results
                .filter((t) => !t.evidence)
                .map((t) => t.name);
              setCheck(
                "PDF score " +
                  result.score +
                  "/100 · " +
                  (terms.length - gaps.length) +
                  " of " +
                  terms.length +
                  " matched." +
                  (gaps.length ? " Missing " + gaps.join(", ") + "." : ""),
              );
            } catch {
              setCheck("Unable to read this PDF. Try a text-based export.");
            }
          }}
        />
        <p role="status">{check}</p>
      </details>
    </>
  );
}
