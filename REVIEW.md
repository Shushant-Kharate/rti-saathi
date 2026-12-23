# RTI Saathi review

23 December 2026 · Round 2 working prototype

## What changed after Claude reviewed the build

Claude read the code, probed the workflow and checked the revised version. We reproduced the high-impact issues and added automated checks.

| Issue | Current behaviour |
| --- | --- |
| A filing date could hide the approved form. | The form stays open when recording a filing. Editing appeal content requires fresh approval. |
| A late model response could overwrite work in another case. | Leaving the review discards its eventual result. |
| The tool mistook a missing match for silence. | The applicant checks each point and explicitly confirms omissions. |
| “File notings are enclosed, correspondence is denied” could give both records the same answer. | Shared passages stay unclear until the applicant separates the claims. |
| “No objection was raised and the withholding order was issued” could suggest that no order existed. | The app asks for review. It also handles order numbers and negated exemptions more conservatively. |
| Some second appeals had no early timing warning. | An early reminder covers both jurisdictions when no order is recorded. Filing estimates remain separate. |
| An interim notice looked like a final reply. | Fee and transfer notices can be saved separately. Transfers still need manual follow-up. |

Browser testing also caught two bugs. The offline cache missed scripts and styles, and the model quote checker read past a closing full stop into the next sentence. Both fixes passed regression tests.

Claude rechecked the three original failures and confirmed the timing prompts in Edge. A further nine regression cases cover ambiguous sentences, including an enclosure followed by a refusal for other papers and an unrelated dispute about an order. Both guided and simulated model review now flag those cases as unclear. The conservative matching rules may leave a valid reply for manual interpretation.

## Added on 23 December 2026

| Gap | Current behaviour |
| --- | --- |
| “Yes, received” and “Leave out” were saved as the same answer. | Received, partly received, not received and left out are separate. The appeal quotes the office's claim and states what arrived. Older saved cases are converted. |
| AI made one optional call and had no part in the case after that. | A next-step agent runs after each change. Code sets the allowed steps, Gemini may choose one with consent, and the applicant accepts it or picks another. Fixed rules choose when there is no key or the answer is unusable. |
| A one-line refusal of the whole request left every item unmatched. | The sentence is offered for every item and the applicant confirms it. Partial, negated and mixed wording stays unclear. |
| Appeals cited only section 19. | Legal points appear when the recorded facts support them, and each can be removed. |

Testing the new screens caught three mistakes, all fixed: links to the Act lost their address, an old note stayed after changing “partly received” to “not received”, and a refusal that gave a reason could be described as giving none.

## Verification

- **108 of 108 automated checks passed** with Node.js 24. These cover receipt answers, whole refusals, legal points, allowed next steps, timing, fee intervals, calendar events, application validation, ambiguous responses, model evidence and appeal packets.
- **Edge with Playwright** passed against the production site on localhost and the standalone HTML. Checked home layouts at 320, 390, 768, 1024 and 1440 pixels. Tested a 390-pixel partial reply and a desktop case through both appeals. Separate cases follow a claimed enclosure that never arrived through both appeals, a full refusal, and next-step suggestions with consent, rejection and stop. Checked saved cases, changes to evidence, later deliveries, print layout, fee notices, transfers and production offline reload. Viewport emulation does not cover physical mobile devices.
- **Model integration** passed with simulated success, service failure and delayed responses. No live Gemini key was used.
- **Authority matching** used 30 hand-written examples. Of 26 with an expected office, 24 ranked it first and all 26 included it in the top three. Four unrelated prompts returned no suggestion. In two Vashi road cases, Public Works came before the municipal corporation. Either may be relevant depending on road ownership. This small developer-written set cannot establish accuracy on real cases.

- **Live site** at https://rti-saathi-eta.vercel.app/ passed the same Edge cases, signed out, on 23 December 2026.

## Still open

The directory is limited to 36 authorities. The planner uses templates and cannot reliably split arbitrary requests into individual records. Guided matching works best with English or numbered replies. Whole-refusal detection covers common English wording only. The next-step agent chooses among steps inside one case. It does not contact offices or act while the app is closed. Hindi and Marathi cover the home screen, navigation and stage headings. Detailed forms and printable letters are in English.

The application never files or pays on the user's behalf. Transfers, unusual fee histories, disputed deadlines and current filing requirements need independent verification. Local browser storage is unencrypted. No independent legal review or live model run was performed.

Before a public demo, test a live model with fictional data, check the live site on physical phones, confirm event instructions and verify the current official sources. The planned extensions are photo-based reply intake, voice intake and sourced directory corrections.
