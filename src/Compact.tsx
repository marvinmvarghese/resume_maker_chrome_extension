import { useLayoutEffect, useRef } from "react";
import {
  Settings,
  GraduationCap,
  ChartPie,
  FlaskConical,
  Trophy,
  Phone,
  Mail,
  MapPin,
  UserRound,
  CodeXml,
} from "lucide-react";
import { heading, bullet } from "./engine";

function Link({ text }: { text: string }) {
  const url = /^(https?:\/\/|(?:www\.)?(github|linkedin)\.com\/)/i.test(text);
  const mail = /^[^\s@]+@[^\s@]+$/.test(text);
  return url || mail ? (
    <a
      href={
        mail
          ? "mailto:" + text
          : /^https?:/i.test(text)
            ? text
            : "https://" + text
      }
      target="_blank"
      rel="noreferrer"
    >
      {text
        .replace(/^linkedin\.com\/in\//i, "in /")
        .replace(/^github\.com\/([^/]+)$/i, "GitHub /$1")}
    </a>
  ) : (
    <>{text}</>
  );
}
export function Compact({ text }: { text: string }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    // Measure the same printable width in preview and print. Never clip long resumes.
    for (let size = 10; size >= 9; size -= 0.125) {
      el.style.fontSize = size + "pt";
      if (el.getBoundingClientRect().height <= (759 * 96) / 72) break;
    }
  }, [text]);
  const lines = text
    .trim()
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  let section = "",
    sectionName = "";
  return (
    <article className="compact" ref={ref}>
      {lines.map((s, i) => {
        if (!i) return <h1 key={i}>{s}</h1>;
        const title = heading(s);
        if (title) {
          section = title;
          sectionName = s;
          const Icon =
            title === "skills"
              ? Settings
              : title === "work"
                ? ChartPie
                : title === "projects"
                  ? FlaskConical
                  : title === "summary"
                    ? UserRound
                    : /education/i.test(s)
                      ? GraduationCap
                      : Trophy;
          return (
            <h2 key={i}>
              <Icon />
              {s}
            </h2>
          );
        }
        if (!section && s.includes("|"))
          return (
            <p key={i} className="contact">
              {s.split("|").map((part, k) => {
                const value = part.trim();
                const Icon = value.includes("@")
                  ? Mail
                  : /^[+\d]/.test(value)
                    ? Phone
                    : /linkedin/i.test(value)
                      ? UserRound
                      : /github/i.test(value)
                        ? CodeXml
                        : MapPin;
                return (
                  <span key={k}>
                    <Icon />
                    <Link text={value} />
                  </span>
                );
              })}
            </p>
          );
        if (bullet.test(s))
          return (
            <p className="point" key={i}>
              • {s.replace(bullet, "")}
            </p>
          );
        const [left, ...rest] = s.split("\t");
        const subtitle =
          lines[i - 1].includes("\t") &&
          (/education/i.test(sectionName) ||
            section === "work" ||
            section === "projects");
        if (rest.length || subtitle)
          return (
            <p key={i} className={subtitle ? "sub" : "entry"}>
              <span>{left}</span>
              {rest.length > 0 && (
                <span>
                  <Link text={rest.join(" ")} />
                </span>
              )}
            </p>
          );
        const label = s.match(/^([^:]{1,55}:)\s+(.+)$/);
        return (
          <p key={i}>
            {label ? (
              <>
                <strong>{label[1]}</strong>
                {"  " + label[2]}
              </>
            ) : (
              <Link text={s} />
            )}
          </p>
        );
      })}
    </article>
  );
}
