# RTI Saathi

The office says it’s enclosed. Did you actually get it? RTI Saathi turns a complaint into a request for public records, checks each item in the reply against what reached you, and builds the appeal from what is still missing.

![RTI Saathi home screen](docs/home.png)

## Try the pension case

Open the [live app](https://rti-saathi-eta.vercel.app/), run the project locally, or build the standalone RTI-Saathi.html with `npm run portable` and open it in Edge or Chrome. No account or API key is needed.

1. Choose **Pension stopped** and **Plan my request**. Check the draft records. Choose **Central Railway**, confirm the office and review the letter.
2. Choose **Use sample receipt**, then **Track this request**. The sample uses fictional data and a clock you can advance.
3. Choose **I received a reply**, load the partial sample and use guided mode. The app suggests checking item 2a first, because the office says the file notings were enclosed. Choose **Not received** and see the sentence that will appear in the appeal. Follow the suggested steps for the other items.
4. Prepare the first appeal. Remove any legal point that does not fit. Then correct the reply to say “File notings and correspondence enclosed.” An old assessment cannot be exported after that edit.
5. In a fresh sample, load **Use full refusal sample**. One sentence refuses all five items. Confirm that it covers them and compare the legal points offered.
6. In another fresh sample, advance 31 days without a reply. Prepare the first appeal, record filing and receipt, then advance 46 days to try the second appeal.

**Do not file sample letters.** The app prints drafts and records filings you made separately. It never contacts a public office for you.

## Run and test

Use Node.js 24 and npm. From the project folder run these commands.

```sh
npm ci
npm run dev -- --port 5197
```

Open [the local app](http://localhost:5197/). In another terminal run the checks. Browser checks use a locally installed Microsoft Edge by default. Set BROWSER to chrome for Google Chrome.

```sh
npm test
npm run evaluate
npm run check
npm run portable
npm run preview -- --port 4197
```

The portable build writes a self-contained HTML file and a static site in `dist/`. Serve the site over HTTPS or localhost and allow the first load to complete before testing offline. To check the production build in PowerShell, leave preview running and run the following in a second terminal.

```powershell
$env:URL = "http://localhost:4197/"
$env:OFFLINE = "1"
npm run check
```

## How the case moves

The React interface stores a case in the current browser. Intake and planning use editable templates. The directory ranks keywords across 17 central and 19 Maharashtra authorities. You can enter an office manually. Confirm the record holder before drafting. On filing, the app saves the text and tracks dates from the receipt. It offers calendar downloads, a reply review, and separate drafts and checklists for both appeals.

Guided review looks for matching words and numbered passages. It separates the pension sample's combined request for notings and correspondence. For other compound requests, create a separate item for each record before filing. Every match needs a human decision.

The office's claim and the applicant's answer are stored separately. For a record the office says it enclosed or promised, the applicant chooses received, partly received, not received or left out. The appeal quotes the reply and adds that answer. A second appeal asks again what is still outstanding.

When one sentence refuses or claims to enclose the whole request, the app offers it for every item and asks the applicant to confirm. Partial, negated or mixed wording stays unclear.

### Next steps

After each change, `src/agent.js` works out which steps are allowed now. Examples are checking a receipt, finding a passage, saving a fee notice or preparing an appeal. Drafting is not on the list until every item is checked. Without a key, fixed rules pick the first step. With a key and consent, Gemini picks one step from the same list and gives a short reason. The code rejects a step outside the list or a quote that is not in the case, and replaces a reason that mentions law or dates. The screen says whether Gemini or fixed rules chose the step. The applicant can accept it or choose another, and the step history records both. A step opens the right screen. It never answers for the applicant.

### Legal points

`src/law.js` adds a point only when the recorded facts support it. It covers sections 7(2), 7(6), 7(8), 8(2), 10(1), 19(5), 19(6) and the section 24 proviso. AI does not write or select these. Statements only the applicant can confirm start switched off. Section 8(1)(j) changed in November 2025, so the app shows a notice when a refusal cites it. No lawyer has reviewed this wording.

For optional AI matching, use Settings to enter a Gemini API key and an available model ID. Preview the requested records and reply before sending them to Google. The app checks returned IDs, labels and verbatim passages. Invalid output or service errors switch to guided review. A valid quote can still be irrelevant. Check each one. The model never sets dates, approves a letter or files a case. Next-step suggestions need separate consent for each case. The summary holds request text, reply passages and answers, without notes, name or address. An updated summary goes after each change until the user stops it or edits the reply.

## Privacy and limits

Case text and contact details are stored unencrypted in local browser storage. An unfinished intake can remain in session storage. Delete cases on shared devices and keep copies outside the app. Browsers can clear data, and standalone files and hosted versions have separate storage. Identity warnings can miss sensitive data. Redact details before pasting. The optional key stays in the page's memory until refresh. Never ship a key in a public build.

This prototype provides drafting help and date estimates. Verify the current rules, office, fees, time limits and enclosures independently. It does not provide legal advice. Transfers need manual review. Only one ordinary fee interval is calculated. The home screen, navigation and main stage labels include Hindi and Marathi. Detailed forms and letters are in English.

See [review and evaluation](REVIEW.md) for test results and remaining risks. Future work includes photographed replies, voice intake and evidence-backed directory corrections.

## Sources and credits

Reference material checked on 19 December 2026 (Act wording again on 23 December) includes the [RTI Act as published by CIC](https://cic.gov.in/sites/default/files/RTI-Act_English.pdf), [CIC second appeal guidance](https://www.cic.gov.in/second-appeal-guidelines), [central directory](https://rtionline.gov.in/request/allpa.php), [Maharashtra directory](https://rtionline.maharashtra.gov.in/organizationChart.php) and [central portal manual](https://www.rtionline.gov.in/viewPDF.php?file=um_citizen.pdf). The Act link is an original text. Check for amendments and local procedures. Model availability varies by account. See [Gemini models](https://ai.google.dev/gemini-api/docs/models).

Built with React, Vite, Lucide, DM Sans and Source Serif 4. Codex built the first version and its tests. Claude reviewed it, then added the receipt answers, full-refusal handling, legal points and next-step suggestions with their tests. The illustrative postal stamp was generated for the interface. See [third-party notices](THIRD-PARTY-NOTICES.txt). The code is public for the CodeWarriors India 2026 review. No open-source licence has been granted.
