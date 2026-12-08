# A3 Evaluation Edition — operating guide

This branch preserves the A2 V5.5 English baseline on main. The new research-assisted mode is a transparent researcher-mediated simulation. No model or search is called in this mode; the local Python endpoint validates researcher-supplied JSON. Ollama generation remains optional and unverified; manual candidate evidence can also be attached to its active outline. Cloud calls remain optional and may cost money.

## Start on Windows

Download this branch (not main), extract it, open PowerShell in the folder containing server.py, then run:

    py -m unittest discover -p "test_*.py" -v
    py server.py

Visit http://127.0.0.1:8765/ in Chrome/Edge. Stop any previous server first. The V6 browser storage keys are separate from V5.5.

## Integrated research-assisted session

1. Select Research-assisted Evaluation on a fresh project. Open Researcher Panel, set P01 or DEV01 and Save participant ID. Do not use names.
2. Explain the simulation, research purpose, data handling and external-tool use; obtain consent before collecting ideas or using an external AI. The participant types their own seed into Creative Conversation and clicks Send & Continue. The request remains in the workspace with a pending notice.
3. Open Researcher Panel and copy the request context privately. Prepare a response based on the actual input and active outline. If using an external AI, record tool and supplied context accurately; do not submit unpublished ideas without permission. Candidate works must be independently checked against a real public description; they are not proof of training provenance or copying.
4. Paste the response JSON into the panel and click Apply response to prototype. It validates title, sections, exact unique anchors, URL format and provenance fields. Invalid responses keep the pending request and prior story. A successful response closes the panel and displays the next outline, linked evidence and generation context in the original workspace.
5. Ask the participant to explore naturally: hover a phrase/card, inspect a link, select a reference and request a change or discussion. Pass the selected reference context to the researcher; record exactly what was actually supplied. A discussion-only reply does not create an outline version.
6. Repeat as appropriate. Each revised outline gets its own evidence. Restore Version restores its outline, evidence and saved conversation snapshot. Attach evidence to active version is available in research and Ollama modes, provided no request is pending. Refresh in research mode does not search the web.
7. Export Project saves the anonymous ID, story history, version snapshots, supplied generation context, evidence states and evaluation events. The elapsed time for a researcher turn includes preparation and waiting; API round-trip time includes network/model/server work, not pure model latency. domUpdateMs measures synchronous rendering work, not end-to-end visual paint. Hover events indicate UI focus, not proof of reading. Record actual task success, help and qualitative feedback separately.
8. Store the export privately, then click New Project and confirm before the next participant. Never upload participant stories, raw exports or secrets to the public repository.

## JSON response example (fictional mechanics-only test, not a research result)

See evaluation_response_example.json. Its empty records list is intentional: no similarity claim. For an actual evidence card supply:
- id: unique simple identifier, e.g. work-1
- title: book title and author
- url: actual public HTTPS supporting page (format check is not fact verification)
- source: publisher/library/etc.
- review_basis: what was actually inspected, e.g. publisher synopsis, plus date and limitation
- comparison: specific shared feature, relevant difference, and strength/uncertainty
- sectionIndex: zero-based outline section index, or null for unlinked card
- highlightText: exact unique phrase in that section, or empty string if unlinked

For discussion: updated=false, outline=null, records=[]; still include message and generation. For attaching cards only, paste {"records":[...]} and click Attach evidence to active version. No candidate means no candidate supplied, not originality.

## Required preflight / actual study

Use two different story seeds and check each row in A3_TEST_PLAN.md. Test V1→V2 and restoration, invalid JSON, wrong anchor, duplicate IDs, empty evidence, session isolation, export. Confirm public source pages manually. Keep result statuses Pending until actually observed. Test the optional Ollama adapter separately (ollama list and then a real free-form generation/revision) before claiming live model performance. Ollama does not provide automatic similar-work retrieval. A3 user testing should evaluate the same workspace rather than an external document; only the backend response is simulated.

Student leads research questions, design requirements, participant study and interpretation; this implementation and test scaffolding are AI-assisted. No user-study findings are asserted here.

## Researcher preparation aid

See [A3_RESEARCHER_PROMPT.md](A3_RESEARCHER_PROMPT.md) for a structured response prompt. The researcher panel is a local facilitator control, not a separate authenticated account. Keep it closed during participant interaction. For testing, first use the sample JSON and a synthetic case, then prepare evidence for the participant's actual idea. Export privately before resetting.
