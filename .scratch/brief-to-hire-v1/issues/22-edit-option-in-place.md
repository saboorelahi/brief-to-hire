# 22: Edit a technology option in place

**What to build:** At the Technology options Human Gate, clicking Edit on one of the Tech Advisor's options opens the edit form inside that option's card, instead of in a separate form below the whole list. The result of the edit also shows on that card.

See docs/requirements.md §5.2 (pick, edit or write an option). The requirements already cover editing, so they don't change.

**Blocked by:** 21

**Status:** done

## Design

- **What can be edited:** the Technology name and the Notes, as today. It is stored as the same `OwnTechnologyOption` (`name`, `notes`, `edited_from`), and the Tech Advisor checks it before planning, as today. Frontend only: no backend or Run state change.
- **Editing a card:** Edit turns the card into the form:
  - the title becomes a **Technology** input with the option's name, focused;
  - the summary becomes a **Notes** box with the summary;
  - **Why it fits** and **Trade-offs** stay visible, read-only;
  - the buttons become **Use this option** and **Cancel**. Esc also cancels, and focus goes back to that card's Edit button.
- **One edit at a time:** while a card is being edited, the other cards are dimmed and their Pick and Edit buttons are disabled. Questions to the Tech Advisor stay available.
- **An unchanged edit is a pick:** "Use this option" with the name and notes unchanged picks the option as it is: no Technology Check call and no "Edited" label.
- **After an edit:** the edited card shows the user's name and notes, an "Edited" badge and "Edited from …". The separate "Your option" box is only for an option written from scratch.
- **Write your own option** is unchanged: its form still opens below the list.

## Acceptance criteria

- [x] Edit opens the form inside that option's card, with the name focused and Why it fits / Trade-offs still visible
- [x] While editing, the other cards are dimmed and their Pick and Edit buttons are disabled
- [x] Cancel and Esc restore the card, and focus returns to its Edit button
- [x] "Use this option" with nothing changed picks the option, with no Technology Check
- [x] An edited option shows on its card with an "Edited" badge and "Edited from …", and the Tech Advisor checks it before the Technology Plan
- [x] Write your own option still works below the list
- [x] Mobile width: the card's form fits without horizontal scrolling
- [x] Build and Python tests pass; a real local Run reaches the Technology Plan after an edit

## Comments

**2026-11-30, implemented (Claude):**

- **Screen:** `EditOptionInPlace` replaces the card's body while it is edited; `OptionReasons` (Why it fits, Trade-offs) is shared by the card and the form. "Write your own option" keeps its own form below the list. One edit at a time: while a card or the own-option form is open, the other Edit buttons are disabled.
- **An unchanged edit is a pick:** the name and notes are compared after trimming and normalising line endings, so a trailing space or CRLF in the model's text doesn't turn an unchanged edit into an edit.
- **From code review:** the edited card hides the Tech Advisor's reasons, which describe the original option. The subtitle says "You edited the notes of X" when only the notes changed. The receipt says "Edited into X" or "Your option: X" instead of always "Picked". Focus goes to the card when its Edit button is disabled, and after "Use this option". The pre-filled notes are cut to the backend's 1000-character limit.
- **No backend change.**
- **Tested:** frontend build, 131 Python tests. In Chrome against a real local Run (open-technology sample), 24 checks: the form opens in the card with the name focused and the reasons visible; other cards dimmed with Pick and Edit disabled; questions still open; Esc and Cancel close it and return focus to Edit; no horizontal scroll at 390 px; an unchanged edit is a pick with no Technology Check; a real edit shows on its card with "Edited" and "Edited from …", the Tech Advisor checks it, and the Technology Plan is built.
