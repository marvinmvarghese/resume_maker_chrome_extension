import test from "node:test";
import assert from "node:assert/strict";
import { analyze, apply, extract, suggest } from "../src/engine.ts";
test("whole names, aliases, punctuation and repetitions", () => {
  const names = extract(
    "JavaScript React.js React C++ C# .NET NodeJS RESTful APIs CI/CD",
  ).map((t) => t.name);
  assert.deepEqual(
    names.sort(),
    [
      "JavaScript",
      "React",
      "C++",
      "C#",
      ".NET",
      "Node.js",
      "REST APIs",
      "CI/CD",
    ].sort(),
  );
  assert.equal(
    analyze("ReactJS", extract("React.js")).results[0].evidence,
    "ReactJS",
  );
});
test("weight example and missing groups", () => {
  const terms = extract(
    "Required: Python SQL Java Git Docker\nPreferred: Figma Jira Tableau\nResponsibilities\nDashboards Reports Testing Documentation Prototyping",
  );
  const resume =
    "Alex Smith\nalex@example.com\nSkills\nPython SQL Java Git Tableau\nExperience\n2025\n• Dashboards Reports Testing";
  assert.equal(analyze(resume, terms).score, 70);
  assert.equal(analyze(resume, extract("SQL")).score, 100);
  assert.equal(analyze(resume, []).score, null);
});
test("skills cannot establish duties", () => {
  assert.ok(
    !analyze("Skills\nDashboards", extract("Responsibilities\nDashboards"))
      .results[0].evidence,
  );
});
test("keeps original roles separate, no missing skills", () => {
  const original =
    "Alex\nSkills\nGit, Python\nExperience\nCompany One\n• Used Git.\n• Built Python tools.\nCompany Two\n• Used Python daily.";
  const terms = extract("Python required. Docker preferred.");
  const result = apply(original, suggest(original, terms));
  assert.match(result, /Python, Git/);
  assert.match(
    result,
    /Company One\n• Built Python tools.\n• Used Git.\nCompany Two/,
  );
  assert.doesNotMatch(result, /Docker/);
  assert.equal(apply(original, []), original);
});
test("inline skills and unsupported terms", () => {
  const resume = "Alex\nSkills: SQL, JavaScript, Docker";
  const terms = extract("Required: Docker, Kubernetes");
  const draft = apply(resume, suggest(resume, terms));
  assert.match(draft, /Skills: Docker, SQL, JavaScript/);
  assert.ok(!draft.includes("Kubernetes"));
  assert.ok(!analyze("No Docker experience", terms).results[0].evidence);
});
test("moves whole project blocks and leaves education intact", () => {
  const text =
    "Name\nProjects\nFirst project\n• Built a website.\n\nSecond project\n• Used SQL.\n\nEducation\nExample College";
  const result = apply(text, suggest(text, extract("SQL")));
  assert.match(
    result,
    /Projects\nSecond project\n• Used SQL.\n\nFirst project\n• Built a website.\n\nEducation/,
  );
});
test("aligns equivalent acronyms without adding new skills", () => {
  const text = "Name\nSkills\nJS, Git\nExperience\n• Wrote JS tools.";
  assert.match(
    apply(text, suggest(text, extract("JavaScript"))),
    /Wrote JavaScript tools/,
  );
});
test("adds supported keywords and preserves degree status, roles and skill groupings", () => {
  const master =
    "Name\nSkills\nAdditional: Salesforce (Apex, LWC, SOQL), Scikit-learn, TensorFlow, Pandas\nEducation\nB.Tech, Computer Science\tExpected 2027";
  const terms = extract(
    "Machine learning, Data science, Bachelor's degree, NumPy, Testing, Algorithms, Data structures",
  );
  const draft = apply(master, suggest(master, terms));
  assert.match(draft, /Salesforce \(Apex, LWC, SOQL\)/);
  assert.match(
    draft,
    /Bachelor of Technology \(B.Tech\), Computer Science\tExpected 2027/,
  );
  assert.deepEqual(
    analyze(draft, terms)
      .results.filter((r) => r.evidence)
      .map((r) => r.name),
    ["Machine learning", "Data science", "Bachelor's"],
  );
  assert.ok(analyze(draft, terms).score > analyze(master, terms).score);
  assert.equal(apply(draft, suggest(draft, terms)), draft);
});
import {importTemplate} from '../src/latex.ts'
test('reads template macros as text, skips unknown commands, preserves columns',()=>{
const tex=String.raw`\def \fullname {Demo}
\begin{document}
\section{\faGears}{Skills}
\resumeEntryS{Tools \& APIs: }{Git}
\section{\faFlask}{Projects}
\resumeEntryTSDL{Editor}{\faGithub\ \href{https://github.com/test/demo}{github.com/test/demo}}{Python}{}
\resumeItem{Reduced latency by 20\%.}
\input{other}
\end{document}`
const parsed=importTemplate(tex)
assert.match(parsed,/Tools & APIs: Git/)
assert.match(parsed,/Editor\tgithub.com\/test\/demo\nPython\n• Reduced latency by 20%\./)
assert.doesNotMatch(parsed,/other/)
})
