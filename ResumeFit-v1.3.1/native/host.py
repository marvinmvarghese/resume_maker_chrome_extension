#!/opt/homebrew/bin/python3
"""ResumeFit native messaging host. Only typeset escaped text with the fixed template."""
import base64
import json
import zlib
from pathlib import Path
import re
import struct
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
TEX = "/opt/homebrew/bin/tectonic"
ESC = {c: "\\" + c for c in "#$%&_{}"}
ESC.update({"\\":r"\textbackslash{}", "^":r"\textasciicircum{}", "~":r"\textasciitilde{}",
            "|":r"\textbar{}", "–":"--", "—":"---", "×":r"\texttimes{}"})
def esc(s):
    return "".join(ESC.get(c,c) for c in s if c.isprintable())

def args(*parts):
    return "".join("{"+p+"}" for p in parts)

def entry(line):
    key,sep,val=line.partition(": ")
    return r"\resumeEntryS"+(args(esc(key+": "),esc(val)) if sep else args("",esc(line)))

def build(text, tight=0):
    if not isinstance(text,str) or len(text)>45000:
        raise ValueError("Choose a resume under 45,000 characters.")
    lines=[s.strip() for s in text.splitlines() if s.strip()]
    if len(lines)<3:
        raise ValueError("Check the name, contact line and resume sections.")
    fields=dict.fromkeys("fullname linkedinlink linkedintext phonetext emaillink emailtext githublink githubtext locationtext".split(),"")
    fields["fullname"]=lines.pop(0)
    parts=lines[0].split("|")
    if len(parts)<2:
        raise ValueError("Use the template’s contact row with fields separated by |, or choose the standard preview.")
    lines.pop(0)
    for part in parts:
        p=part.strip()
        p=re.sub(r"^in\s+/","linkedin.com/in/",p,flags=re.I)
        p=re.sub(r"^github\s+/","github.com/",p,flags=re.I)
        match=re.fullmatch(r"(?:https?://)?(?:www\.)?(linkedin\.com/in|github\.com)/([\w.-]+)/?",p,re.I)
        if match:
            k="linkedin" if "linkedin" in match[1].lower() else "github"
            fields[k+"link"]="https://"+match[1]+"/"+match[2]
            fields[k+"text"]="/"+match[2]
        elif "@" in p:
            fields.update(emailtext=p,emaillink="mailto:"+p)
        elif re.match(r"^[+\d]",p):
            fields["phonetext"]=p
        else:
            fields["locationtext"]=p
    if not all(fields.values()):
        raise ValueError("This layout requires phone | email | location | linkedin.com/in/handle | github.com/handle. Check the contact row or reimport the original PDF.")
    template=(HERE/"template.tex").read_text()
    template=re.sub("@([a-z]+)@",lambda m:esc(fields[m[1]]),template)
    if "Bachelor of Technology" in text:
        template=template.replace(r"\hspace{60pt}",r"\hspace{9pt}")
    if tight:
        # Reduce space between entries gradually without changing font size.
        spacing = r"\setlist[itemize]{topsep="+str(8-tight*2)+"pt,itemsep="+str(5-tight)+"pt,parsep="+str(5-tight)+"pt}"
        template=template.replace(r"\begin{document}",r"\begin{document}"+"\n"+spacing)
    out=[template]
    icons={"skills":"Gears","technical skills":"Gears","education":"GraduationCap","experience":"PieChart","work experience":"PieChart","projects":"Flask","professional summary":"User","summary":"User","activities & certifications":"Trophy","certifications":"Trophy","activities":"Trophy"}
    section=""
    listing=bullets=False
    def close():
        nonlocal listing,bullets
        if bullets: out.append(r"\resumeItemListEnd")
        if listing: out.append(r"\resumeEntryEnd")
        listing=bullets=False
    while lines:
        line=lines.pop(0)
        title=line.rstrip(":").lower()
        if title in icons:
            close()
            section=title
            out.append(r"\section"+args(r"\fa"+icons[title],esc(line)))
            continue
        isbullet=bool(re.match(r"^[•▪●∠*-]\s*",line))
        if not isbullet and ("\t" in line or bullets):
            close()
        if not listing:
            out.append(r"\resumeEntryStart")
            listing=True
        if isbullet:
            if not bullets:
                out.append(r"\resumeItemListStart")
                bullets=True
            out.append(r"\resumeItem"+args(esc(line[1:].strip())))
        elif "\t" in line:
            left,right=line.split("\t",1)
            label=esc(right)
            if re.fullmatch(r"(?:https://)?github\.com/[\w./-]+",right):
                url="https://"+right.removeprefix("https://")
                label=r"\faGithub\ \href"+args(esc(url),esc(right))
            if lines and lines[0].rstrip(":").lower() not in icons and not re.match(r"^[•▪●∠*-]",lines[0]) and ("\t" not in lines[0] or section=="education"):
                sub,_,extra=lines.pop(0).partition("\t")
                out.append(r"\resumeEntryTSDL"+args(esc(left),label,esc(sub),esc(extra)))
            else:
                out.append(r"\resumeEntryTD"+args(esc(left),label))
        else:
            out.append(entry(line))
    close()
    return "\n".join(out+[r"\end{document}",""])

def render(text):
    with tempfile.TemporaryDirectory(prefix="resumefit-") as d:
        directory=Path(d)
        for level in range(4):
            source=build(text,level)
            (directory/"resume.tex").write_text(source)
            result=subprocess.run([TEX,"--untrusted","--only-cached","--reruns","0","resume.tex"],cwd=d,capture_output=True,timeout=35)
            if result.returncode:
                raise ValueError("Local LaTeX compilation failed. Run the setup check or use the standard preview.")
            pdf=(directory/"resume.pdf").read_bytes()
            objects=pdf
            for stream in re.finditer(rb"/Type/ObjStm[^>]*>>\s*stream\r?\n",pdf):
                objects+=zlib.decompress(pdf[stream.end():])
            count=len(re.findall(rb"/Type\s*/Page\b",objects))
            if count==1: break
        return {"pdf":base64.b64encode(pdf).decode(),"source":source,"pages":count}

def main():
    try:
        n=struct.unpack("<I",sys.stdin.buffer.read(4))[0]
        if n>200000: raise ValueError("Resume too large.")
        data=json.loads(sys.stdin.buffer.read(n))
        result=render(data["text"])
        if len(result["pdf"])>940000: raise ValueError("PDF too large for Chrome messaging.")
    except ValueError as e:
        result={"error":str(e)}
    except Exception:
        result={"error":"Check the local ResumeFit compiler installation."}
    payload=json.dumps(result,ensure_ascii=False).encode()
    sys.stdout.buffer.write(struct.pack("<I",len(payload))+payload)

if __name__=="__main__": main()
