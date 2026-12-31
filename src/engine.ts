export type Group = "Required" | "Preferred" | "Duties";
export type Term = { name: string; group: Group; source: string };
const dictionary =
  `Python|JavaScript/JS|TypeScript/TS|Java|React/React.js/ReactJS|Node.js/NodeJS|Next.js/NextJS|Vue/Vue.js|Angular|HTML/HTML5|CSS/CSS3|Tailwind CSS/Tailwind|Git|GitHub|SQL|MySQL|PostgreSQL/Postgres|MongoDB|Redis|Excel/Microsoft Excel|Power BI|Tableau|Looker|AWS/Amazon Web Services|Azure|Google Cloud/GCP|Docker|Kubernetes/K8s|Terraform|Linux|REST APIs/REST API/RESTful APIs/RESTful API|GraphQL|Spring Boot|Django|FastAPI|Flask|Express.js|C++|C#|C|.NET|Golang|Rust|PHP|Ruby|Kotlin|Swift|Flutter|React Native|Android|iOS|Figma|Jira|Agile|Scrum|Jenkins|Selenium|PyTorch|TensorFlow|Pandas|NumPy|Spark|Kafka|Snowflake|dbt|Airflow|ETL|Machine learning/ML|Artificial intelligence/AI|Natural language processing/NLP|LLMs/LLM|Data science|Data structures|Algorithms|OOP/Object-oriented programming|Statistics|Linear algebra|Computer science|Engineering|Bachelor's/Bachelor/Bachelors|Master's/Masters|Communication|Problem solving/Problem-solving|Teamwork|Leadership|Project management|Product management|Salesforce|CRM|Sales|Marketing|SEO/Search engine optimization|Google Analytics|Social media|Copywriting|Customer service|Finance|Accounting|Budgeting|Forecasting|Auditing|Recruitment|Operations|Supply chain|AutoCAD|SolidWorks|Canva|Photoshop|Illustrator|User research|UX|UI|Accessibility|Testing|Unit tests/Unit testing|Debugging/Debug|Data analysis/Analyze data/Analyzed data|Data visualization|Dashboards/Dashboard|Reports/Reporting|Documentation|Web development|API development|Microservices|Automation|Performance optimization|Code reviews/Code review|Prototyping|Content creation|Market research|Stakeholder management`
    .split("|")
    .map((s) => s.split("/"));
dictionary.push(["CI/CD"]);
const aliases = (name: string) =>
  dictionary.find((a) =>
    a.some((t) => t.toLowerCase() === name.toLowerCase()),
  ) || [name];
export function duplicate(terms: Term[], name: string) {
  return terms.some((t) =>
    aliases(t.name).some((w) => w.toLowerCase() === name.toLowerCase()),
  );
}
function pattern(word: string) {
  return new RegExp(
    "(?<![\\w#+.])" +
      word.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+") +
      "(?![\\w#+]|\\.\\w)",
    "i",
  );
}
function found(text: string, a: string[]) {
  return a.some((w) => {
    const m = pattern(w).exec(text);
    return (
      m &&
      !/\b(no|not|without|lack|learning|unfamiliar with)\s+(?:experience (?:in|with) )?$/i.test(
        text.slice(0, m.index),
      )
    );
  });
}
export function extract(job: string) {
  let section: Group = "Required",
    skip = false;
  const terms = new Map<string, Term>();
  for (const source of job
    .split(/[\n;]|(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    if (
      /^(benefits|perks|what we offer|about us|equal opportunity)/i.test(source)
    ) {
      skip = true;
      continue;
    }
    const preference = /preferred|bonus|nice to have|plus\b|desirable/i;
    const duty = /responsibilities|what you.ll do|duties|your role/i;
    const required =
      /requirements|qualifications|must have|required|what you.ll need/i;
    if (
      skip &&
      !required.test(source) &&
      !duty.test(source) &&
      !preference.test(source)
    )
      continue;
    skip = false;
    if (source.length < 70 && !/[,:].+\w/.test(source)) {
      if (duty.test(source)) section = "Duties";
      else if (/^(preferred|nice to have|bonus)/i.test(source))
        section = "Preferred";
      else if (
        /^(required|minimum|basic|qualifications|requirements|must have)/i.test(
          source,
        )
      )
        section = "Required";
    }
    const group = preference.test(source)
      ? "Preferred"
      : required.test(source)
        ? "Required"
        : duty.test(source)
          ? "Duties"
          : section;
    for (const a of dictionary) {
      if (!found(source, a) || /not required/i.test(source)) continue;
      const name = a[0];
      if (!terms.has(name) || group === "Required")
        terms.set(name, { name, group, source });
    }
  }
  return [...terms.values()];
}
export const bullet = /^[•●▪◦‣*–-]\s*/;
export function heading(line: string) {
  const s = line.trim().replace(/:$/, "");
  if (
    /^(technical |core |key |professional |relevant )?(skills|competencies|technologies|skills and tools|tech stack)$/i.test(
      s,
    )
  )
    return "skills";
  if (/^(personal |academic |selected |key |relevant )?projects?$/i.test(s))
    return "projects";
  if (
    /^(work |professional |relevant |employment |industry |internship )?(experience|history|internships?)$/i.test(
      s,
    )
  )
    return "work";
  if (
    /^(professional |career |personal )?(summary|profile|objective|about me)$/i.test(
      s,
    )
  )
    return "summary";
  return /^(education|qualifications|certifications?|awards|languages|interests|achievements|references|volunteering|publications|activities( (&|and) certifications)?|leadership|training|additional information)$/i.test(
    s,
  )
    ? "other"
    : "";
}
function rows(text: string) {
  let section = "";
  return text.split("\n").map((line) => {
    const title = heading(line);
    if (title) section = title;
    return { line: line.trim(), section, title };
  });
}
export function analyze(text: string, terms: Term[]) {
  const lines = rows(text);
  const results = terms.map((t) => ({
    ...t,
    evidence: lines.find(
      ({ line, title, section }) =>
        !title &&
        !/@|https?:/.test(line.split(" ")[0]) &&
        (t.group !== "Duties" ||
          section === "work" ||
          section === "projects") &&
        found(line, aliases(t.name)),
    )?.line,
  }));
  const dates = text.match(/\b(?:19|20)\d{2}\b/g);
  const checks = [
    ["Readable text", text.trim().length >= 80 && !text.includes("�")],
    ["Standard headings", lines.filter((l) => l.title).length >= 2],
    [
      "Simple reading order",
      !/ {6}|\uFFFD/.test(text) && !lines.some((l) => l.line.length > 600),
    ],
    ["Email or phone", /\S+@\S+\.\w+|\d[\d ()+-]{7,}\d/.test(text)],
    ["Year shown", !!dates],
  ] as const;
  let earned = checks.filter((c) => c[1]).length * 2,
    total = 10;
  const breakdown = Object.entries({
    Required: 50,
    Preferred: 15,
    Duties: 25,
  }).map(([group, weight]) => {
    const items = results.filter((r) => r.group === group);
    const count = items.filter((r) => r.evidence).length;
    if (items.length) {
      total += weight;
      earned += (weight * count) / items.length;
    }
    return { group, weight, count, size: items.length };
  });
  return {
    score: terms.length ? Math.round((100 * earned) / total) : null,
    results,
    checks,
    breakdown,
  };
}
export type Change = {
  start: number;
  end: number;
  before: string;
  after: string;
  label: string;
};
export function suggest(text: string, terms: Term[]) {
  const lines = rows(text),
    changes: Change[] = [];
  const report = analyze(text, terms);
  const gaps = new Set(
    report.results
      .filter((t) => !t.evidence && t.group !== "Duties")
      .map((t) => t.name.toLowerCase()),
  );
  const matches = report.results
    .filter((t) => t.evidence)
    .sort(
      (a, b) =>
        Number(a.group === "Preferred") - Number(b.group === "Preferred"),
    );
  function rank(s: string) {
    return matches.reduce(
      (n, t) =>
        n + (found(s, aliases(t.name)) ? (t.group === "Preferred" ? 1 : 3) : 0),
      0,
    );
  }
  // Use only equivalent spellings and only when the posting uses the target spelling.
  function align(line: string) {
    for (const t of matches) {
      if (
        ![
          "JavaScript",
          "TypeScript",
          "React",
          "Node.js",
          "Next.js",
          "PostgreSQL",
          "Kubernetes",
          "AWS",
          "Google Cloud",
          "Machine learning",
          "Artificial intelligence",
          "Natural language processing",
        ].includes(t.name)
      )
        continue;
      const words = aliases(t.name);
      const target = words.find((w) => pattern(w).test(t.source));
      if (!target || pattern(target).test(line) || /https?:|@/.test(line))
        continue;
      for (const word of words) {
        if (word === target || word.length > target.length) continue;
        if (word === "AI" && /\bAI-/i.test(line)) continue;
        line = line.replace(pattern(word), target);
      }
    }
    return line;
  }
  function add(start: number, end: number, after: string, label: string) {
    const before = lines
      .slice(start, end)
      .map((l) => l.line)
      .join("\n");
    if (before !== after) changes.push({ start, end, before, after, label });
  }
  const focus = matches
    .filter((t) =>
      lines.some(
        (l) =>
          !l.title &&
          (["skills", "work", "projects"].includes(l.section) ||
            /^(technical )?skills:/i.test(l.line)) &&
          found(l.line.replace(/^[^:]+ tools:\s*/i, ""), aliases(t.name)),
      ),
    )
    .slice(0, 5);
  if (focus.length) {
    const first = lines.findIndex(
      (l) => l.title || /^(technical )?skills:/i.test(l.line),
    );
    if (first > 0 && !lines.some((l) => l.title === "summary"))
      add(
        first,
        first,
        "Professional Summary\nRelevant skills and experience: " +
          focus.map((t) => t.name).join(", ") +
          ".\n",
        "Highlight matching experience",
      );
  }
  for (let i = 0; i < lines.length; i++) {
    const { line, section, title } = lines[i];
    if (title === "projects") {
      // Only move complete blocks with explicit titles, bullets and blank separators.
      let end = i + 1;
      while (end < lines.length && !lines[end].title) end++;
      const body = lines
        .slice(i + 1, end)
        .map((l) => l.line)
        .join("\n");
      const blocks = body.trim().split(/\n{2,}/);
      if (
        blocks.length > 1 &&
        blocks.every((block) => {
          const [name, ...items] = block.split("\n");
          return (
            !bullet.test(name) &&
            items.length > 0 &&
            items.every((item) => bullet.test(item))
          );
        })
      ) {
        blocks.sort((a, b) => rank(b) - rank(a));
        add(
          i + 1,
          end,
          blocks.join("\n\n") + (body.endsWith("\n") ? "\n" : ""),
          "Prioritize matching projects",
        );
        i = end - 1;
        continue;
      }
    }
    if (title || !line) continue;
    if (
      section === "other" &&
      gaps.has("bachelor's") &&
      /^b\.?\s?tech\b/i.test(line)
    ) {
      add(
        i,
        i + 1,
        line.replace(/^b\.?\s?tech\b/i, "Bachelor of Technology ($&)"),
        "Spell out the degree • Bachelor’s",
      );
      continue;
    }
    if (
      (section === "skills" || /^(technical )?skills:/i.test(line)) &&
      !bullet.test(line)
    ) {
      const prefix = line.match(/^[^,:]+:\s*/)?.[0] || "";
      const skills = line
        .slice(prefix.length)
        .split(/,(?![^()]*\))/)
        .map((s) => s.trim());
      if (skills.some((s) => !s || s.length > 60)) continue;
      const groups = [
        [
          "Machine learning",
          /^(scikit[- ]learn|sklearn|tensorflow|pytorch|keras|xgboost)$/i,
        ],
        ["Data science", /^(pandas|numpy|scipy)$/i],
        ["Testing", /^(pytest|jest|junit|selenium|playwright|cypress|mocha)$/i],
        [
          "Web development",
          /^(react(\.js)?|angular|vue(\.js)?|django|next\.js)$/i,
        ],
        ["Data visualization", /^(tableau|power bi|matplotlib|seaborn)$/i],
      ] as const;
      const labels: string[] = [],
        tools: string[] = [],
        other: string[] = [];
      for (const item of skills) {
        const group = groups.find(
          ([name, re]) => gaps.has(name.toLowerCase()) && re.test(item),
        );
        // Keep proficiency labels and qualifiers attached to their original tools.
        if (
          group &&
          /^(additional|tools|skills|technologies|libraries|technical skills)?:?\s*$/i.test(
            prefix,
          )
        ) {
          if (!labels.includes(group[0])) labels.push(group[0]);
          tools.push(item);
        } else other.push(item);
      }
      const expanded = other
        .map((item) => {
          if (
            /^DSA$/i.test(item) &&
            (gaps.has("data structures") || gaps.has("algorithms"))
          )
            return "Data structures and algorithms (DSA)";
          return align(item);
        })
        .sort((a, b) => rank(b) - rank(a));
      const result = [];
      if (labels.length) {
        result.push(labels.join(" & ") + " tools: " + tools.join(", "));
        labels.forEach((l) => gaps.delete(l.toLowerCase()));
      }
      if (expanded.length) result.push(prefix + expanded.join(", "));
      add(
        i,
        i + 1,
        result.join("\n"),
        labels.length
          ? "Name the tools’ categories • " + labels.join(", ")
          : "Prioritize relevant skills",
      );
    } else if (
      (section === "work" || section === "projects") &&
      bullet.test(line)
    ) {
      let j = i + 1;
      while (j < lines.length && bullet.test(lines[j].line)) j++;
      const list = lines.slice(i, j).map((l) => l.line);
      if (
        !lines[j]?.line ||
        lines[j].title ||
        j === lines.length ||
        /[.!?]$/.test(list.at(-1)!)
      )
        list.sort((a, b) => rank(b) - rank(a));
      add(
        i,
        j,
        list
          .map((s) =>
            align(s).replace(
              /^(.[ ]*)Was responsible for (building|creating|developing|managing|designing|implementing)\b/i,
              (_, p, v) =>
                p +
                (
                  {
                    building: "Built",
                    creating: "Created",
                    developing: "Developed",
                    managing: "Managed",
                    designing: "Designed",
                    implementing: "Implemented",
                  } as Record<string, string>
                )[v.toLowerCase()],
            ),
          )
          .join("\n"),
        "Lead with relevant work",
      );
      i = j - 1;
    } else if (section === "summary" && rank(line)) {
      const sentences = line.split(/(?<=[.!?]) +/);
      add(
        i,
        i + 1,
        sentences
          .map(align)
          .sort((a, b) => rank(b) - rank(a))
          .join(" "),
        "Lead with relevant experience",
      );
    }
  }
  return changes;
}
export function apply(text: string, changes: Change[]) {
  const out = text.split("\n");
  for (const c of [...changes].reverse())
    out.splice(c.start, c.end - c.start, c.after);
  return out.join("\n");
}

export function addSkills(text: string, names: string[]) {
  if (!names.length) return text;
  const lines = text.split("\n");
  const i = lines.findIndex((s) => heading(s) === "skills");
  const entry = "Additional skills: " + names.join(", ");
  if (i === -1) return text.trimEnd() + "\n\nSkills\n" + entry;
  const next = lines.findIndex((s, j) => j > i && !!heading(s));
  const end = next === -1 ? lines.length : next;
  const existing = lines.findIndex(
    (s, j) => j > i && j < end && /^Additional skills: /i.test(s),
  );
  if (existing >= 0) lines[existing] += ", " + names.join(", ");
  else lines.splice(i + 1, 0, entry);
  return lines.join("\n");
}
