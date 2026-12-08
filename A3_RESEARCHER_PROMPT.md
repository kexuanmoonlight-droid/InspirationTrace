# Researcher prompt for preparing a response

Use only with participant consent. The researcher must review the entire result before pasting JSON into the prototype. Do not send names or unnecessary identifiers to external tools.

Copy the pending request context from Researcher Panel. Use this instruction with the external model or as a checklist for a manual response:

> Act as a collaborative fiction-writing partner. Respect the author's language, genre, seed, constraints and selected references. Read the request and the active outline/history. If the author asks for discussion only, reply without updating the outline. If asked to develop/revise it, return a coherent outline, integrating the change rather than appending a note. Do not fabricate books, URLs, citations, model training provenance or similarity scores. Return only valid JSON in the format below. Leave records empty: the researcher will independently search and verify candidates. Do not claim to have read a linked page unless its actual content was supplied or separately retrieved and documented. In generation, record only the tool and context actually supplied.

JSON shape:

```json
{
  "message": "Conversational response",
  "updated": true,
  "outline": {
    "title": "Story title",
    "sections": [
      {"heading": "Opening", "text": "Story text"}
    ]
  },
  "change_summary": "What changed",
  "generation": {
    "method": "external_ai",
    "tool": "Actual tool/model, if known",
    "context_note": "Actual prompt/context supplied; revise after reviewing",
    "supplied_references": []
  },
  "records": []
}
```

For each verified candidate, add an evidence object with id, title, url, source, review_basis, comparison, sectionIndex, highlightText. Use the actual public HTTPS page; include specific similarity, difference, evidence scope and uncertainty. Exact unique nonoverlapping anchors only. An unlinked card uses sectionIndex null and highlightText "". An empty records array means no candidate supplied, not originality. Supplied references are a separate list of materials actually provided during generation, with title, optional url and supplied_context. Candidate works are not automatically generation sources.

For discussion-only: updated false, outline null, records empty, and include message and generation. For manual writing use method manual. The system validates format and anchor mapping, not factual source accuracy. Retain the request, actual prompt and evidence audit privately. Never publish unpublished user stories.
