// Parse only ResumeFit's known macros. Uploaded source is never executed.
export function importTemplate(source: string) {
  const plain = (v: string) =>
    v
      .replace(/\\faGithub\\\s*/g, "")
      .replace(/\\href\{[^}]*\}\{([^}]*)\}/g, "$1")
      .replace(/\\textbar(?:\\ |{}| )/g, "| ")
      .replace(/\\texttimes(?:\\ |{}| )/g, "× ")
      .replace(/\\([&%$#_{}])/g, "$1")
      .replace(/--/g, "–")
      .trim();
  function field(key: string) {
    const raw =
      source.match(
        new RegExp("\\\\def\\s*\\\\" + key + "\\s*\\{([^}]*)\\}"),
      )?.[1] || "";
    return plain(raw).replace(/^https?:\/\//, "");
  }
  const lines = [
    field("fullname"),
    ["phonetext", "emailtext", "locationtext", "linkedinlink", "githublink"]
      .map(field)
      .join(" | "),
  ];
  const body = source.split("\\begin{document}")[1];
  if (!body || !lines[0])
    throw Error("Use the ResumeFit LaTeX template or upload a PDF.");
  const macros =
    /\\(section|resumeEntryTSDL|resumeEntryTD|resumeEntryS|resumeItem)\s*(?=\{)/g;
  for (const m of body.matchAll(macros)) {
    const kind = m[1],
      args: string[] = [];
    let pos = m.index + m[0].length;
    while (body[pos] === "{") {
      let depth = 1,
        start = ++pos;
      while (depth && pos < body.length) {
        const c = body[pos++];
        if (c === "\\") pos++;
        else if (c === "{") depth++;
        else if (c === "}") depth--;
      }
      if (depth) throw Error("Check the braces in your LaTeX file.");
      args.push(plain(body.slice(start, pos - 1)));
      while (/\s/.test(body[pos] || "")) pos++;
    }
    const [a, b, c, d] = args;
    if (kind === "section") lines.push(b);
    else if (kind === "resumeItem") lines.push("• " + a);
    else if (kind === "resumeEntryS")
      lines.push([a, b].filter(Boolean).join(" "));
    else {
      lines.push([a, b].filter(Boolean).join("\t"));
      if (c) lines.push([c, d].filter(Boolean).join("\t"));
    }
  }
  if (lines.length < 4) throw Error("No supported resume entries found.");
  return lines.join("\n");
}
