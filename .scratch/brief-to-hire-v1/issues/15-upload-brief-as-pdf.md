# 15: Upload the Brief as a PDF

**What to build:** The user can upload a text-based PDF Brief of up to about 5 pages. The server reads its text with no LLM call, and the Run continues as if the text had been typed. Scanned or empty PDFs get the message: "Couldn't read text from this PDF; paste the text instead." See docs/requirements.md §5.1.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] A text-based PDF Brief runs like a typed one
- [ ] A scanned or empty PDF shows the message and the page does not break
- [ ] Oversized PDFs are refused with a clear message
