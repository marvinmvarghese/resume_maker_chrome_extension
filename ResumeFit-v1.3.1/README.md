# ResumeFit v1.3

A local Chrome side panel for tailoring an English resume to one job at a time. No account, backend or API key required.

## Install the ready-to-use build

1. Open desktop Chrome 138 or later and visit `chrome://extensions`.
2. Turn on **Developer mode** and click **Load unpacked**.
3. Select the **dist** folder in this project. If you received ResumeFit-v1.3.zip, extract it and choose the folder containing manifest.json. Keep that folder in place.
4. Open the Extensions menu and pin **ResumeFit**. Click its icon on the job page.

## Generate a LaTeX PDF on this Mac

Reload ResumeFit at chrome://extensions. Chrome may ask to enable native messaging. The existing native helper is registered for the unpacked project builds. Keep the project native folder in place.

Use the original PDF or import a .tex file based on the supplied resume macros. Review the master text. Keep the name first, followed by phone | email | location | linkedin.com/in/handle | github.com/handle. Preserve tabs before dates, the university and project URLs. Keep one bullet per line. After tailoring and confirming edits choose **Generate LaTeX PDF** on the draft screen. This downloads the compiled PDF. **Save matching .tex** downloads the corresponding editable source. The regular preview button still offers the separate HTML layouts.

The importer recognizes this template’s fields and entries. It does not run uploaded code. The helper uses the fixed template and escaped draft text with cached Tectonic packages. Custom preambles and arbitrary LaTeX macros are unsupported. Long drafts may require more than one page.

### Helper setup for a different unpacked folder

This release targets Apple Silicon macOS with Homebrew Python 3 and Tectonic under /opt/homebrew/bin and the Times New Roman system font. Run python3 native/install.py EXTENSION_ID from the extracted directory, using the ID shown in Chrome. This replaces the local.resumefit.latex registration. Pass all desired IDs separated by spaces if registering multiple builds. For a fresh TeX cache, compile a trusted copy of the template with Tectonic once to fetch its dependencies. The helper itself runs offline. To unregister it, remove only local.resumefit.latex.json from ~/Library/Application Support/Google/Chrome/NativeMessagingHosts.

## Upgrading from 1.0

Reload the extension on chrome://extensions, then replace your saved master using the original PDF once. Previous imports lack the positions and hyperlinks needed for layout recovery. Use Compact serif for the Letter layout with aligned dates, contact links and blue headings. Keep tab separators between left and right columns. Choose Simple for the A4 layout. Check the preview and use default margins.

## Apply to a job

- Paste the master resume or choose a TXT or text-based PDF (12 MB maximum, 20 PDF pages). Correct the text before saving. Use your name as the first line, standard headings on separate lines, comma-separated skills and one bullet per line. Separate project blocks with blank lines. Scans need manually pasted text.
- Expand the full posting and choose **Use current tab**. Selected text takes priority. For a link, open it through the panel and click the toolbar icon again on the destination tab to grant temporary access. If the page is restricted or the description is incomplete, paste the posting.
- Review the detected keywords. Expand a row to compare job wording with resume evidence. Add missing terms and adjust priorities. A minus means no match was detected. Review negation, years of experience and qualifications manually.
- Choose **Tailor my resume**. Uncheck any unwanted edits before typing in the draft. Manual edits finalize the checkbox review. Chrome may offer an optional on-device bullet rewrite on supported machines. Selecting a bullet can start a model download. Check all wording before accepting.
- Choose **Preview & save PDF**, then **Print / Save PDF**. Select **Save as PDF**, disable headers and footers and check page breaks. Preview tabs are single-use. Reopen from the draft after a refresh.
- Choose **New job** to clear the draft while retaining the master. To replace the master, go back to Resume and choose **Edit or replace resume**.

## Closing gaps and rechecking

Version 1.2 spells out B.Tech and DSA when relevant and labels recognized software by category. For example, a skills list with pandas can be labeled Data science tools. This describes a tool, without establishing expertise. Check the before and after text. Add confirmed skills only for subjects you have studied or used. Applying them finalizes your checkbox edits and keeps your master unchanged. For responsibilities, describe the work under the relevant project or role.

Save the PDF, open Recheck saved PDF in the draft panel, and select the exported file. ResumeFit reads that file and scores it using the same priorities and keywords. This does not change your draft. To update an old draft, use Apply supported keywords when available or rerun tailoring from the match screen.

## Scoring and limits

The keyword estimate weights required items at 50, preferred items at 15 and duties at 25. Duty terms need a match under work or projects. Five basic text checks contribute up to 10 points. Empty groups are excluded and remaining points are scaled to 100. Reordering existing evidence can improve emphasis without moving the score.

This is a rule-based estimate. It cannot verify experience or predict screening decisions. The built-in dictionary is oriented toward technology roles. Use manual terms for specialist roles. The extension rebuilds the resume in a simple layout and does not preserve original styling. No OCR, DOCX or automatic submission.

## Data

Master text is stored locally in this Chrome profile, without application-level encryption. Job text and drafts use session storage per window. Settings → Delete local data clears extension storage. Close open panels and previews on shared machines. Saved PDFs remain wherever you saved them. The extension does not send resumes to a server. Opening a job link navigates Chrome to that site.

## Develop

Use a recent Node.js version with native TypeScript stripping (tested with Node 26). Run `npm ci`, `npm test` and `npm run build`. Reload the unpacked extension after rebuilding. `npm run dev` watches the build. For the isolated browser smoke test, install Chromium with `npx playwright install chromium --no-shell` and run `npm run e2e`. Synthetic screenshots and a sample PDF go under tmp/.
