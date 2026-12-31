"""Register only the local unpacked builds with Chrome on macOS."""
import hashlib
import json
from pathlib import Path
import sys
import re

here=Path(__file__).resolve().parent
def extension_id(path):
    digest=hashlib.sha256(str(path.resolve()).encode()).hexdigest()[:32]
    return ''.join(chr(97+int(x,16)) for x in digest)
paths=[here.parent/name for name in ("dist","ResumeFit-v1","ResumeFit-v1.1","ResumeFit-v1.2","ResumeFit-v1.3","ResumeFit-v1.3.1")]
ids=set(sys.argv[1:]) or {extension_id(p) for p in paths if (p/"manifest.json").exists()}
if not ids or any(not re.fullmatch("[a-p]{32}",i) for i in ids): raise SystemExit("Provide the Chrome extension ID.")
host=here/"host.py"
host.chmod(0o755)
manifest=dict(name="local.resumefit.latex",description="ResumeFit local template compiler",path=str(host),type="stdio",allowed_origins=["chrome-extension://"+i+"/" for i in sorted(ids)])
folder=Path.home()/"Library/Application Support/Google/Chrome/NativeMessagingHosts"
folder.mkdir(parents=True,exist_ok=True)
target=folder/(manifest['name']+'.json')
target.write_text(json.dumps(manifest,indent=2))
print(target,sorted(ids))
