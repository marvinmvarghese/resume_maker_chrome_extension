import { LatexButton } from "./LatexButton";
import { Gaps } from "./Gaps";
import { Compact } from "./Compact";
import { useState, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowLeft,
  UploadCloud,
  FileText,
  Check,
  ScanText,
  LockKeyhole,
  Settings2,
  Printer,
  Plus,
  X,
  Sparkles,
  Link2,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import {
  duplicate,
  extract,
  analyze,
  suggest,
  apply,
  heading,
  bullet,
  type Term,
  type Group,
} from "./engine";
import { capture, readFile, rewriteAvailability, polish } from "./io";
import "./style.css";
const empty = { job: "", terms: [] as Term[], draft: "", step: 0 };
type State = typeof empty;
const root = createRoot(document.querySelector("#root")!);
function Paper({ text }: { text: string }) {
  return (
    <article>
      {text
        .trim()
        .split("\n")
        .map((s, i) =>
          !i ? (
            <h1 key={i}>{s}</h1>
          ) : heading(s) ? (
            <h2 key={i}>{s}</h2>
          ) : bullet.test(s) ? (
            <p className="bullet" key={i}>
              • {s.replace(bullet, "")}
            </p>
          ) : (
            <p key={i}>{s}</p>
          ),
        )}
    </article>
  );
}
function Print({ text }: { text: string }) {
  const [compact, setCompact] = useState(
    text.includes("\t") || text.includes("Activities & Certifications"),
  );
  useEffect(() => {
    document.title =
      (text.split("\n")[0] || "Resume").slice(0, 60) + " - Resume";
  }, []);
  return (
    <div className="print">
      <header>
        <label>
          Layout{" "}
          <select
            name="layout"
            value={compact ? "compact" : "simple"}
            onChange={(e) => setCompact(e.target.value === "compact")}
          >
            <option value="compact">Compact serif</option>
            <option value="simple">Simple</option>
          </select>
        </label>
        <span>Save as PDF · Default margins · Headers and footers off</span>
        <button onClick={() => window.print()}>
          <Printer />
          Print / Save PDF
        </button>
      </header>
      {compact ? (
        <>
          <style>{"@page { size: letter; margin: 15pt 35pt; }"}</style>
          <Compact text={text} />
        </>
      ) : (
        <Paper text={text.replaceAll("\t", "   ")} />
      )}
    </div>
  );
}
function App({
  initial,
  master,
  storageKey,
}: {
  initial: State;
  master: string;
  storageKey: string;
}) {
  const [s, set] = useState(initial),
    [saved, save] = useState(master),
    [resume, edit] = useState(master),
    [editing, toggle] = useState(!master);
  const [message, msg] = useState(""),
    [url, link] = useState(""),
    [custom, keyword] = useState(""),
    [settings, gear] = useState(false),
    [busy, wait] = useState(false);
  const [availability, available] = useState("unavailable"),
    [ai, setAI] = useState<{ index: number; text: string } | null>(null);
  const { step, job, terms, draft } = s;
  function patch(o: Partial<State>) {
    set((prev) => ({ ...prev, ...o }));
  }
  function go(n: number, o: Partial<State> = {}) {
    patch({ ...o, step: n });
    msg("");
    setAI(null);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    chrome.storage.session
      .set({ [storageKey]: s })
      .catch(() => msg("Session storage full. Keep this panel open."));
  }, [s]);
  useEffect(() => {
    rewriteAvailability()
      .then(available)
      .catch(() => {});
  }, []);
  const base = useMemo(() => analyze(saved, terms), [saved, terms]);
  const report = useMemo(
    () => (step === 3 ? analyze(draft, terms) : base),
    [base, step, draft, terms],
  );
  const changes = useMemo(
    () => (step >= 2 ? suggest(saved, terms) : []),
    [saved, terms, step],
  );
  const [skip, reject] = useState<number[]>([]);
  const [review, reviewing] = useState(
    initial.step === 3 && initial.draft === apply(master, changes),
  );
  function tailor() {
    reject([]);
    reviewing(true);
    go(3, { draft: apply(saved, changes) });
  }
  async function run(fn: () => Promise<void>, fallback = "") {
    wait(true);
    msg("");
    try {
      await fn();
    } catch (e) {
      msg(fallback || (e instanceof Error ? e.message : "Try again."));
    } finally {
      wait(false);
    }
  }
  function next(name: string, fn: () => void, disabled = false) {
    return (
      <button className="primary" disabled={busy || disabled} onClick={fn}>
        {name}
        <ArrowRight />
      </button>
    );
  }
  function updateTerm(i: number, group?: Group) {
    patch({
      terms: group
        ? terms.map((t, k) => (i === k ? { ...t, group } : t))
        : terms.filter((_, k) => k !== i),
    });
  }
  function back() {
    if (
      step === 3 &&
      draft !== apply(saved, changes) &&
      !confirm("Discard your draft edits and return to the match?")
    )
      return;
    go(step - 1, { draft: "" });
  }
  return (
    <>
      <header>
        <img src="/icon.png" />
        <b>
          Resume<span>Fit</span>
        </b>
        <button aria-label="Settings" onClick={() => gear(!settings)}>
          <Settings2 />
        </button>
      </header>
      <main>
        {settings && (
          <section>
            <h3>Device storage</h3>
            <p>
              Your master stays in this Chrome profile. Job text and drafts last
              for this browser session.
            </p>
            <button
              className="danger"
              onClick={async () => {
                if (
                  confirm("Delete the saved resume and all ResumeFit sessions?")
                ) {
                  await chrome.storage.local.clear();
                  await chrome.storage.session.clear();
                  location.reload();
                }
              }}
            >
              Delete local data
            </button>
          </section>
        )}
        <nav>
          {["Resume", "Job", "Match", "Draft"].map((label, i) => (
            <div key={label} className={i <= step ? "on" : ""}>
              <i>{i < step ? <Check /> : i + 1}</i>
              {label}
            </div>
          ))}
        </nav>
        {step > 0 && (
          <button className="back" disabled={busy} onClick={back}>
            <ArrowLeft /> Back
          </button>
        )}
        <h1>
          {
            [
              "Your master resume",
              "Add a job posting",
              "Review your match",
              "Your tailored resume",
            ][step]
          }
        </h1>
        <p>
          {
            [
              "Start with the resume you want to reuse. Each job gets its own editable copy.",
              "Capture a posting from this tab or paste the description below.",
              "Check the keywords and their priorities before tailoring.",
              "Check every claim before exporting. Your master stays unchanged.",
            ][step]
          }
        </p>
        {message && <aside role="status">{message}</aside>}
        {step === 0 &&
          (editing ? (
            <>
              <label className="upload">
                <UploadCloud />
                <strong>{busy ? "Reading…" : "Choose a resume"}</strong>
                <small>PDF, template .tex or TXT · Up to 12 MB</small>
                <input
                  name="master-file"
                  type="file"
                  accept=".pdf,.txt,.tex"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f)
                      run(async () => {
                        edit((await readFile(f)).replace(/\r/g, "").trim());
                        msg(
                          "Check the reading order, headings and bullet breaks before saving.",
                        );
                      });
                  }}
                />
              </label>
              <label>
                Resume text
                <textarea
                  name="master"
                  rows={10}
                  placeholder={
                    "Paste your resume here…\n\nName and contact details\nSkills\nExperience\nEducation"
                  }
                  value={resume}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              {next(
                "Save & continue",
                () =>
                  run(async () => {
                    const text = resume.trim();
                    await chrome.storage.local.set({ master: text });
                    save(text);
                    edit(text);
                    toggle(false);
                    go(1, { terms: [], draft: "" });
                  }),
                resume.trim().length < 10,
              )}
              {saved && (
                <button
                  onClick={() => {
                    edit(saved);
                    toggle(false);
                  }}
                >
                  Cancel
                </button>
              )}
            </>
          ) : (
            <>
              <section>
                <h3>
                  <FileText />
                  {saved.split("\n")[0]}
                </h3>
                <button onClick={() => toggle(true)}>
                  Edit or replace resume
                </button>
              </section>
              {next("Continue to job", () => go(1))}
            </>
          ))}
        {step === 1 && (
          <>
            <button
              className="outline"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const text = await capture();
                  if (!text) throw Error();
                  patch({ job: text, terms: [] });
                  msg(
                    "Check that the full description belongs to the selected job.",
                  );
                }, "Select the job text, click the toolbar icon again and retry, or paste below.")
              }
            >
              <ScanText />
              Use current tab
            </button>
            <details>
              <summary>
                <Link2 />
                Open a job link
              </summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () => {
                    const u = new URL(url);
                    if (!/^https?:$/.test(u.protocol)) throw Error();
                    await chrome.tabs.create({ url: u.href });
                    msg(
                      "Click the extension icon on the job tab, then use current tab.",
                    );
                  }, "Enter a valid https:// job link.");
                }}
              >
                <input
                  name="job-link"
                  type="url"
                  required
                  placeholder="https://…"
                  value={url}
                  onChange={(e) => link(e.target.value)}
                />
                <button>Open</button>
              </form>
            </details>
            <label>
              Job description
              <textarea
                name="description"
                rows={12}
                placeholder="Paste the responsibilities, required skills and qualifications…"
                value={job}
                onChange={(e) => patch({ job: e.target.value, terms: [] })}
              />
            </label>
            {next(
              "Analyze match",
              () => go(2, { terms: terms.length ? terms : extract(job) }),
              !job.trim(),
            )}
          </>
        )}
        {step >= 2 && (
          <>
            <section className="score">
              <div
                className="ring"
                style={{
                  background:
                    "conic-gradient(#5944db " +
                    (report.score || 0) +
                    "%,#eae8f8 0)",
                }}
              >
                <b>
                  {report.score ?? "–"}
                  <small>/100</small>
                </b>
              </div>
              <div>
                <h3>ATS match estimate</h3>
                <p>
                  {step === 3 ? "Original " + base.score + "/100 · " : ""}
                  {report.results.filter((t) => t.evidence).length} of{" "}
                  {terms.length} matched
                </p>
                <small>
                  Keyword estimate only. Employers may score differently.
                </small>
              </div>
            </section>
            <details>
              <summary>Score breakdown</summary>
              {report.breakdown.map((g) => (
                <p key={g.group}>
                  {g.group} ·{" "}
                  {g.size
                    ? g.count +
                      " of " +
                      g.size +
                      " (" +
                      g.weight +
                      " pts possible)"
                    : "Excluded"}
                </p>
              ))}
              <p>Readability · 2 points per check</p>
              {report.checks.map(([label, ok]) => (
                <small key={label}>
                  {ok ? "✓" : "–"} {label}
                  <br />
                </small>
              ))}
              <p>
                Empty groups are excluded. Points are scaled to 100. Duties
                require a keyword in Experience or Projects.
              </p>
            </details>
          </>
        )}
        {step === 2 && (
          <>
            <h3>Job keywords</h3>
            <p>
              Expand a keyword to see its source. Remove false matches and add
              any missing criteria.
            </p>
            {!terms.length && (
              <aside>Add a keyword below to calculate your score.</aside>
            )}
            {report.results.map((t, i) => (
              <div key={t.name} className="term">
                <details>
                  <summary>
                    <i className={t.evidence ? "yes" : "no"}>
                      {t.evidence ? <Check /> : "–"}
                    </i>
                    {t.name}
                    <ChevronRight />
                  </summary>
                  <small>Job · {t.source}</small>
                  <p>{t.evidence || "Not found in resume"}</p>
                </details>
                <select
                  name="priority"
                  aria-label={"Priority for " + t.name}
                  value={t.group}
                  onChange={(e) => updateTerm(i, e.target.value as Group)}
                >
                  {["Required", "Preferred", "Duties"].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
                <button
                  aria-label={"Remove " + t.name}
                  onClick={() => updateTerm(i)}
                >
                  <X />
                </button>
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = custom.trim();
                if (name && !duplicate(terms, name))
                  patch({
                    terms: [
                      ...terms,
                      { name, group: "Required", source: "Added manually" },
                    ],
                  });
                keyword("");
              }}
            >
              <input
                name="keyword"
                placeholder="Add keyword"
                maxLength={60}
                value={custom}
                onChange={(e) => keyword(e.target.value)}
              />
              <button aria-label="Add">
                <Plus />
              </button>
            </form>
            {next("Tailor my resume", tailor, !terms.length)}
          </>
        )}
        {step === 3 && (
          <>
            <Gaps
              draft={draft}
              terms={terms}
              base={base}
              report={report}
              update={(text) => {
                reviewing(false);
                setAI(null);
                patch({ draft: text });
              }}
            />
            {changes.length > 0 && review ? (
              <>
                <h3>Suggested edits</h3>
                {changes.map((c, i) => (
                  <section key={i}>
                    <label className="row">
                      <input
                        name="change"
                        type="checkbox"
                        checked={!skip.includes(i)}
                        onChange={() => {
                          const list = skip.includes(i)
                            ? skip.filter((n) => n !== i)
                            : [...skip, i];
                          reject(list);
                          patch({
                            draft: apply(
                              saved,
                              changes.filter((_, n) => !list.includes(n)),
                            ),
                          });
                        }}
                      />
                      {c.label}
                    </label>
                    {c.before && <del>{c.before}</del>}
                    <ins>{c.after}</ins>
                  </section>
                ))}
                <button className="outline" onClick={() => reviewing(false)}>
                  Finish review & edit
                </button>
              </>
            ) : null}
            <label>
              Editable draft
              <textarea
                name="draft"
                rows={16}
                disabled={busy}
                value={draft}
                onChange={(e) => {
                  reviewing(false);
                  setAI(null);
                  patch({ draft: e.target.value });
                }}
              />
            </label>
            {availability !== "unavailable" && (
              <details>
                <summary>
                  <Sparkles />
                  Optional on-device rewrite
                </summary>
                <p>
                  Choose a bullet to rephrase. Chrome may download a model
                  first. Verify the meaning before accepting.
                </p>
                {draft.split("\n").map(
                  (line, index) =>
                    bullet.test(line) && (
                      <button
                        className="line"
                        key={index}
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            setAI({
                              index,
                              text: await polish(
                                line.replace(bullet, ""),
                                report.results
                                  .filter((t) => t.evidence === line.trim())
                                  .map((t) => t.name),
                              ),
                            });
                          })
                        }
                      >
                        {line}
                      </button>
                    ),
                )}
                {busy && <p>Preparing suggestion…</p>}
                {ai && (
                  <section>
                    <ins>{ai.text}</ins>
                    <button
                      onClick={() => {
                        patch({
                          draft: draft
                            .split("\n")
                            .map((l, i) =>
                              i === ai.index ? "• " + ai.text : l,
                            )
                            .join("\n"),
                        });
                        setAI(null);
                        reviewing(false);
                      }}
                    >
                      Accept rewrite
                    </button>
                    <button onClick={() => setAI(null)}>Reject</button>
                  </section>
                )}
              </details>
            )}
            <LatexButton draft={draft} />
            {next(
              "Preview & save PDF",
              () =>
                run(async () => {
                  const id = crypto.randomUUID();
                  await chrome.storage.session.set({ [id]: draft });
                  await chrome.tabs.create({
                    url: chrome.runtime.getURL("index.html?print=" + id),
                  });
                }),
              !draft.trim(),
            )}
            <button
              className="back"
              disabled={busy}
              onClick={() => {
                if (
                  confirm("Clear this job and draft? Your master stays saved.")
                )
                  go(1, { ...empty, step: 1 });
              }}
            >
              <RotateCcw />
              New job
            </button>
          </>
        )}
        <footer>
          <LockKeyhole />
          Processed on this device
        </footer>
      </main>
    </>
  );
}
async function start() {
  const id = new URLSearchParams(location.search).get("print");
  if (id) {
    const text = (await chrome.storage.session.get(id))[id] as string;
    if (text) await chrome.storage.session.remove(id);
    root.render(
      text ? (
        <Print text={text} />
      ) : (
        <p>Preview expired. Open a new preview from the draft.</p>
      ),
    );
    return;
  }
  const key = "session-" + (await chrome.windows.getCurrent()).id;
  const master =
    ((await chrome.storage.local.get("master")).master as string) || "";
  root.render(
    <App
      initial={
        master
          ? ((await chrome.storage.session.get(key))[key] as State) || {
              ...empty,
              step: 1,
            }
          : empty
      }
      master={master}
      storageKey={key}
    />,
  );
}
start();
