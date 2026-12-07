# UI Reference — for coding agents building a first version

**Status:** fixed reference, copied unchanged into every machine-readable spec folder by the Assembler (change ui-reference, 2026-11-27). Derived from PRD Builder's design tokens (`apps/prd-builder/src/styles.css`; PRD Studio design record §5); not yet confirmed by the firm's brand owner. Edit it only through a change.

Every screen you build follows these rules. Where a rule and a requirement conflict, the requirement wins and you note the conflict.

## 1. Colour — tokens and what each is for

| Token | Hex | Use | Never |
|---|---|---|---|
| ink (Charcoal) | `#2A2C2C` | Body text | — |
| ink-quiet (Grey) | `#545859` | Captions, secondary labels, H3 | Primary content |
| anchor (Indigo) | `#1D1740` | Headings, navigation, side rails | Buttons |
| action (Red) | `#E4002B` | **The one primary action on a screen** (filled button, white text) | A second button on the same screen; decoration; errors |
| action-strong (Dark Red) | `#8E1000` | Primary action hovered or pressed | — |
| link (Blue) | `#0093AD` | Underlines, focus outline, selection | **Text colour** (fails contrast) |
| success (Green) | `#007C58` | Success state | — |
| attention (Yellow) | `#F1B434` | Fills and icons for "needs a look" | Text |
| alert (Dark Red) | `#8E1000` | Error text, failed state | — |
| white | `#FFFFFF` | Page background | — |
| surface-quiet | `#EAEBEB` | Grouped block; always with a `#7F8283` left rail | Alone on white without the rail |
| surface-info | `#E0F2F5` | Informational notice | — |
| surface-success | `#E0EFEB` | Success notice | — |
| surface-attention | `#FCECCC` | Warning / needs-review notice | — |
| surface-alert | `#F1E2E0` | Error notice | — |
| rule | `#D4D5D6` | Dividers | — |
| rule-strong | `#7F8283` | Control borders (inputs, secondary buttons) | — |

Secondary actions: white background, `rule-strong` border, `ink` text. Never a second red button.

## 2. Type

- Font: Arial, sans-serif. One family.
- Body 16px / 24px line height on every screen. Captions 14px / 20px.
- H3 21px, H2 24px, H1 28–36px (fluid). Headings in `anchor`.
- Sentence case for headings, buttons and labels.

## 3. Shape and space

- Control radius 2px; menus 6px. No shadows.
- Breakpoints: 480, 768, 1080, 1360px. Works from a large phone up to a projector.
- **No sideways scrolling at 400px wide or wider.** Below 768px, navigation collapses to a menu button or a top bar of at most one line, so content starts on the first screen; wide tables become stacked rows or scroll inside their own box, never the page.

## 4. Behaviour every screen has

1. **One primary action per screen**, in red, labelled with a verb that says what happens ("Approve the quarterly view", not "Submit").
2. **Plain-language labels.** The business user's words, not field names or IDs. Show IDs only as secondary detail.
3. **Status says what to do next.** Every empty, loading, error and blocked state says why and what the person can do.
4. **Evidence beside the decision.** Where a person must decide, the values, sources and as-of dates they decide on are on the same screen.
5. **Focus visible:** 2px `link` outline, 2px offset. Every control reachable by keyboard.
6. **Accessibility target: WCAG 2.2 Level AA** (Agentic PRD Standard v3.10.3, H5 default). Text contrast ≥ 4.5:1; colour is never the only signal (pair with an icon or word).
7. **AI-generated content is labelled** where shown (the product's own notice requirements govern wording).
