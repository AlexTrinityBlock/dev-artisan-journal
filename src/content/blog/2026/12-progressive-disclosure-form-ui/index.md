---
title: "Progressive Disclosure in Form UI Design: Dissecting Circle-Line-Circle Steppers, Wizards, and Progress Footers Across 5 Design Systems"
description: "A practical UI/UX engineering guide to progressive disclosure and multi-step form wizards—comparing Material Design, IBM Carbon, Atlassian, Ant Design, and Microsoft Fluent, with stepper anatomy, progress footer patterns, real-world flows, and accessible HTML/CSS/ARIA code."
pubDate: 2026-12-14T20:00:00+08:00
category: "Design"
tags: ["UI Design", "UX Design", "Progressive Disclosure", "Form Design", "Design Systems", "Stepper", "Accessibility", "ARIA"]
keywords: ["progressive disclosure form UI", "multi-step form wizard design", "circle line circle progress bar", "stepper component comparison", "Material UI Stepper vs Carbon Progress Indicator", "Atlassian Progress Tracker vs Ant Design Steps", "FluentWizard Win32 UX Guide", "aria-current step accessible stepper", "form wizard progress footer"]
featured: false
author: "Alex.Hsiao"
readTime: "12 min read"
cardImage: ./cover.webp
cardImageAlt: "Editorial cover illustrating progressive disclosure form UI design, circle-line-circle step indicators, and five major design systems"
---

# Progressive Disclosure in Form UI Design: Dissecting Circle-Line-Circle Steppers, Wizards, and Progress Footers Across 5 Design Systems

Facing a 20-field registration, checkout, or compliance form on a single scrolling page triggers immediate cognitive overload: users scan the scrollbar, underestimate how long it will take, and abandon the task before typing their name. **Progressive disclosure**—and its sequential cousin, **staged disclosure** in a **form wizard** (multi-step form)—solves this by splitting a complex workflow into focused, bite-sized steps. Yet poorly designed wizards introduce their own friction: hidden requirements, lost data when clicking **Back**, or cramped progress bars that break on mobile screens. This guide dissects the anatomy of the classic **circle-line-circle step indicator**, compares how five major design systems (**Material Design / MUI**, **IBM Carbon**, **Atlassian**, **Ant Design**, and **Microsoft Fluent / Windows**) standardize steppers and wizards, and provides copy-paste **HTML/CSS/ARIA** code for accessible production forms.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.nngroup.com/articles/progressive-disclosure/" target="_blank" rel="noopener noreferrer">Progressive Disclosure (Nielsen Norman Group)</a> · <a href="https://www.nngroup.com/articles/wizards/" target="_blank" rel="noopener noreferrer">Wizards: Definition and Design Recommendations (Nielsen Norman Group)</a> · <a href="https://m2.material.io/components/steppers" target="_blank" rel="noopener noreferrer">Steppers (Material Design 2)</a> · <a href="https://mui.com/material-ui/react-stepper/" target="_blank" rel="noopener noreferrer">React Stepper component (Material UI / MUI)</a> · <a href="https://www.carbondesignsystem.com/building-blocks/core/components/progress-indicator/guidelines" target="_blank" rel="noopener noreferrer">Progress indicator (IBM Carbon Design System)</a> · <a href="https://atlassian.design/components/progress-tracker/usage" target="_blank" rel="noopener noreferrer">Progress tracker (Atlassian Design System)</a> · <a href="https://ant.design/components/steps/" target="_blank" rel="noopener noreferrer">Steps (Ant Design)</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/uxguide/win-wizards" target="_blank" rel="noopener noreferrer">Wizards (Microsoft Learn Win32 UX Guide)</a> · <a href="https://www.fluentui-blazor.net/Wizard" target="_blank" rel="noopener noreferrer">FluentWizard (Microsoft Fluent UI Blazor)</a> · <a href="https://www.w3.org/TR/wai-aria-1.2/#aria-current" target="_blank" rel="noopener noreferrer">aria-current (W3C WAI-ARIA 1.2)</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current" target="_blank" rel="noopener noreferrer">aria-current (MDN Web Docs)</a></p>

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/progressive-disclosure-funnel-en.svg" alt="Comparison diagram contrasting a monolithic 20-field single-page form against a staged 4-step wizard using progressive disclosure" width="960" height="520" loading="lazy" />
  <figcaption>Figure 1 — Monolithic 20-field form vs. a 4-step wizard: staged disclosure lowers per-screen cognitive load and catches errors early, at the cost of extra step transitions.</figcaption>
</figure>

---

## 1. Plain-Language Glossary: UI, UX, ARIA & Form Terms

Design systems and accessibility specifications use dense acronyms. Here is what every key term in this guide means in plain engineering language:

| Term / Acronym | Plain-Language Meaning |
| :--- | :--- |
| **UI (User Interface)** | The visual controls, layout, buttons, and inputs a person sees and clicks on screen. |
| **UX (User Experience)** | How easy, clear, predictable, and frustration-free it feels to complete a task using the UI. |
| **NN/g (Nielsen Norman Group)** | A leading **UX** research firm founded by Jakob Nielsen and Don Norman that publishes evidence-based usability guidelines. |
| **HTML (HyperText Markup Language)** | The structural skeleton of a web page (`<nav>`, `<ol>`, `<button>`, `<input>`). |
| **CSS (Cascading Style Sheets)** | The visual styling layer controlling colors, spacing, borders, and layout (**Flexbox** for 1D rows/columns, **Grid** for 2D layouts). |
| **DOM (Document Object Model)** | The live tree of HTML elements the browser builds in memory and exposes to JavaScript and screen readers. |
| **RWD (Responsive Web Design)** | Designing layouts that adapt cleanly across desktop, tablet, and narrow mobile viewports without horizontal overflow. |
| **WAI-ARIA / ARIA (Accessible Rich Internet Applications)** | A W3C specification of HTML attributes (such as `aria-current="step"`) that tell screen readers and assistive tech what a custom UI widget is doing. |
| **Linear vs. Non-linear Flow** | **Linear** means users must finish Step 1 before unlocking Step 2; **Non-linear** lets users jump between steps in any order. |
| **Inline Validation** | Checking a field's input immediately (as the user types or leaves the field) and showing the error right beside the input instead of waiting for final submission. |
| **SaaS (Software as a Service)** | Cloud-hosted software accessed via a browser (e.g., Customer Relationship Management [CRM], analytics, or cloud consoles) that often uses onboarding wizards. |
| **KYC (Know Your Customer)** | Identity and compliance verification required by banks, fintechs, and regulated platforms before activating an account. |
| **`EditContext`** | Microsoft Blazor's (.NET web UI framework) built-in form state tracker that manages field values, dirty state, and validation messages across steps in `FluentWizard`. |

---

## 2. Progressive Disclosure vs. Staged Disclosure & Wizard Tradeoffs

In **Nielsen Norman Group's** research on *Progressive Disclosure*, the core rule is simple: **show only what is necessary at the moment, and defer secondary or advanced options until the user asks for them** (such as an "Advanced settings" accordion).

When applied to a multi-screen task, this becomes **staged disclosure**—better known in **UI** engineering as a **Wizard** (or **multi-step form**). Instead of dumping 20 fields onto one page, the interface guides the user through 3 to 6 sequential stages (for example: *Account → Profile → Billing → Review*).

### Why Monolithic 20-Field Forms Hurt Completion
1. **Visual overwhelm and decision fatigue:** Seeing 20 empty inputs at once makes the task feel like paperwork, raising bounce rates before the user even starts.
2. **Delayed error discovery:** If validation only runs on final submission, scrolling back up through 20 fields to find two red borders frustrates users.
3. **Mixed dependencies:** Conditional questions (e.g., "Tax ID" only needed for business accounts) clutter the screen for everyone else if they aren't gated by an earlier step.

### The Honest Tradeoffs of Wizards
A wizard is **not** automatically better than a single-page form. Every split introduces real costs:

- **Advantages:** Lower per-screen cognitive load, cleaner **inline validation** per group, natural support for conditional branching, and a clear sense of momentum as steps turn green or checked.
- **Disadvantages:** Higher **interaction cost** (more clicks and page transitions), reduced scannability (users cannot `Ctrl+F` or preview all required documents upfront unless you tell them on Step 1), and higher **interruptibility risk**—if a user closes the tab on Step 3 without auto-save or **Save Draft**, all progress vanishes.

> **Rule of thumb:** Use a single-page form with grouped `<fieldset>` sections when a user has all information in front of them and the form has fewer than ~8–10 simple fields. Use a wizard when the task has natural sequential dependencies, branching logic, external lookups, or more than 10–12 fields across distinct mental contexts.

---

## 3. Anatomy of the Classic Circle-Line-Circle Step Indicator

The **circle-line-circle step indicator** (often called a **Stepper** or **Wizard Progress Bar**) is the universal visual shorthand for staged disclosure. Every production implementation breaks down into three structural parts: **Step Nodes**, **Connector Lines**, and **Labels + Helper Text**.

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/stepper-anatomy-en.svg" alt="Anatomy diagram of a circle-line-circle step indicator showing five node states, active vs inactive connector lines, and label placement" width="960" height="440" loading="lazy" />
  <figcaption>Figure 2 — Anatomy of a circle-line-circle stepper: five canonical node states, active vs. inactive connector lines, and concise label + helper-text hierarchy.</figcaption>
</figure>

### 3.1 Step Nodes (5 Canonical States)
1. **Completed (`✓`):** Solid fill or strong border with a checkmark icon. Signals finished, validated work. In many flows, completed nodes remain clickable so users can review or edit earlier answers.
2. **Current / Active (`●` or step number):** High-contrast accent fill or double ring. Marks where the user is right now; must carry `aria-current="step"` in the **DOM**.
3. **Upcoming / Not Started (`○`):** Muted outline with a step number or hollow circle. Signals remaining work without competing visually with the active step.
4. **Error (`!`):** High-contrast warning/error badge (never rely on color alone—pair red with an `!` icon and explicit text) when a step fails validation or requires attention before final submission.
5. **Disabled / Optional:** Low-contrast or dashed border, often paired with an `(Optional)` subtitle, indicating the step is either locked in a **linear** flow or skippable.

### 3.2 Connector Lines (Active vs. Inactive)
- **Active / Completed connector:** A solid, thicker, or darker line linking two completed nodes (or a completed node to the current node), visually reinforcing forward progress.
- **Inactive / Upcoming connector:** A thin (`1px`–`2px`) muted hairline connecting upcoming steps.
- **Alignment choice:** Placing labels **beside** the circle (inline horizontal) saves vertical height but breaks quickly when labels exceed 10–12 characters. Placing labels **below** the circle (known as `alternativeLabel` in Material UI) gives each step room for a short title and helper text, while keeping connector lines aligned through the centers of the circles.

### 3.3 Concise Labels & Helper Text
Keep step titles to **1–3 words** (*Shipping*, *Payment*, *Review*). Use helper text only for essential metadata—such as `Optional` or `Invalid card`—and avoid multi-sentence descriptions inside the header bar itself.

---

## 4. Five Major Design Systems Compared

Different design systems solve the same circle-line-circle problem with surprisingly different rules around orientation, step limits, state models, and mobile behavior.

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/design-systems-stepper-en.svg" alt="Visual comparison of stepper and progress indicator patterns across Material Design, IBM Carbon, Atlassian, Ant Design, and Microsoft Fluent" width="960" height="640" loading="lazy" />
  <figcaption>Figure 3 — How Material Design / MUI, IBM Carbon, Atlassian, Ant Design, and Microsoft Fluent / Windows structure step states, orientation, and constraints.</figcaption>
</figure>

### Side-by-Side Comparison Matrix

| Design System | Official Component Name | Step States | Orientation & Layout | Step Count & Flow Rules | Mobile / RWD Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Material Design 2 / MUI** | `Stepper` (`Step`, `StepLabel`, `StepConnector`) | Completed (`✓`), Active (`●`), Disabled/Upcoming, Error (`!`) | Horizontal (inline or `alternativeLabel`) & Vertical | Supports both `linear` and `nonLinear` props | Dedicated Mobile Steppers: **Text** (`Step 1 of 4`), **Dots**, or **Progress Bar** |
| **IBM Carbon** | `Progress indicator` | **7 states:** `complete`, `current` (half-filled circle), `incomplete`, `disabled`, `error`, `warning`, `hover` | **Vertical preferred** for long labels; horizontal for short flows | **Strictly linear**; requires **$\ge 3$ steps**; **never** use for dynamic step counts | Stacks vertically; truncates or wraps labels cleanly |
| **Atlassian** | `Progress tracker` | **4 states:** `Visited`, `Current`, `Unvisited`, `Disabled` | Horizontal (`default` / `compact` spacing) | **Max 6 steps** guideline; users can revisit `Visited` steps | Compresses spacing; recommends keeping labels brief |
| **Ant Design** | `Steps` | **4 statuses:** `wait`, `process`, `finish`, `error` | **5 types:** `default`, `dot`, `inline`, `navigation`, `panel` | Supports `percent` ring on active step & `maxCount` collapse | `responsive` prop auto-switches to **vertical below `576px`** |
| **Microsoft Fluent / Win32** | Win32 `Wizard` & `FluentWizard` (Blazor) | Completed, Current, Upcoming, Validation state (`EditContext`) | Horizontal or Left-rail vertical step list | **"One wizard, one task"**; branching **$\le 2$ decision points**; Commit vs. Undo | Blazor `FluentWizard` uses semantic `<ol>` and responsive step header |

### 4.1 Material Design (`Stepper` / MUI `Stepper`)
Material Design 2 and **Material UI (MUI)** decompose the progress bar into composable primitives: `<Stepper>`, `<Step>`, `<StepLabel>`, and `<StepConnector>`.
- **`alternativeLabel`:** Moves the step label underneath the circle so all circles stay centered on a single horizontal baseline—essential when labels vary in length.
- **`linear` vs. `nonLinear`:** Passing `nonLinear` turns step nodes into interactive buttons so users can jump between sections (great for multi-section profile editors), while `linear` enforces sequential completion.
- **Mobile Steppers:** Material explicitly advises *against* squeezing a 5-node circle-line-circle bar onto a `360px` phone screen. Instead, swap to a **Text** footer (`Step 2 of 5`), **Dots**, or a continuous **Progress Bar**.

### 4.2 IBM Carbon (`Progress indicator`)
IBM Carbon treats the `Progress indicator` as a strict, enterprise-grade state machine:
- **7 distinct visual states:** Including a signature **half-filled circle** for `current` (visually communicating "in progress, not yet complete"), alongside `complete`, `incomplete`, `disabled`, `error`, and `warning`.
- **Vertical preferred:** Carbon recommends vertical layout whenever step labels are descriptive or exceed 1–2 words.
- **Strict guardrails:** Must have **at least 3 steps**, must be **strictly linear** (if users can jump around freely, use Tabs instead), and **must not be used when the number of steps changes dynamically** mid-flow.

### 4.3 Atlassian Design System (`Progress tracker`)
Atlassian's `Progress tracker` favors simplicity and strict scope control:
- **4 states:** `Visited`, `Current`, `Unvisited`, and `Disabled`.
- **Max 6 steps:** Atlassian explicitly caps the tracker at **6 steps**—if your process needs 8 or 10 steps, group related fields into fewer logical stages rather than crowding the tracker.
- **Revisitability:** `Visited` steps act as links so users can jump back to verify earlier choices without losing downstream context.

### 4.4 Ant Design (`Steps`)
Ant Design's `Steps` component is the most feature-rich out of the box:
- **5 visual variants:** `default` (classic circle-line-circle), `dot` (minimalist dots for timelines/logs), `inline` (compact), `navigation` (tab-like underline), and `panel` (full-width segmented cards).
- **4 status tokens:** `wait`, `process`, `finish`, and `error`.
- **Modern UX extras:** Supports a circular **`percent` progress ring** around the active node, **`maxCount`** (collapsing excess middle steps into an ellipsis), and a built-in **`responsive`** flag that automatically switches horizontal steps to vertical when the viewport drops below **`576px`**.

### 4.5 Microsoft Fluent / Win32 UX Guide (`Wizard` & `FluentWizard`)
Microsoft's classic **Win32 UX Guide** (the 32-bit Windows desktop application interface guidelines) for *Wizards* established foundational interaction rules that remain gold-standard today:
- **"One wizard, one task":** Never bundle unrelated configuration chores into a single wizard.
- **Branching $\le 2$ decision points:** Keep conditional paths shallow; deep decision trees confuse users about why steps appear or disappear.
- **Commit vs. Undo:** Intermediate `Next` clicks should **not** write permanent side effects. Changes only commit on the final `Finish` action, and clicking `Cancel` must cleanly undo or discard partial edits.
- **`FluentWizard` (Fluent UI Blazor):** Implements these principles on the modern web using semantic `<ol>` markup and binds directly to Blazor's `EditContext` so each step validates cleanly before advancing.

---

## 5. Designing the Form Wizard Progress Footer

If the top stepper tells users *where they are*, the **Progress Footer** (the action bar pinned below the active form fields) controls *where they can go next*. A robust footer balances four elements:

1. **Primary Forward Action (`Next` / `Continue` / `Finish`):** Always right-aligned (or full-width primary on mobile). Change the label on the final step to a specific verb like **`Place Order`** or **`Create Cluster`** instead of a generic `Submit`.
2. **Backward Action (`Back` / `Previous`):** Placed to the left of the primary button as a secondary/ghost control. **Critical rule: clicking `Back` must preserve all entered data** in the current step's state—never reset fields on backward navigation.
3. **Orientation Cue (`Step X of Y`):** A compact text indicator (`Step 2 of 4`) inside or just above the footer. On narrow mobile screens where the top circle-line-circle bar collapses, `Step X of Y` becomes the user's primary anchor.
4. **Interruptibility (`Save Draft` & `Cancel`):** For long forms (like **KYC** or tax filings), provide a **`Save Draft`** action that persists partial state to the backend or `localStorage`, and a **`Cancel`** link that asks for confirmation before discarding unsaved edits.

---

## 6. Three Real-World Patterns & Accessible HTML/CSS/ARIA Implementation

### Real-World Pattern 1: E-Commerce Checkout
- **Flow:** `Cart / Address` → `Shipping Method` → `Payment` → `Review & Pay` (4 steps, **strictly linear** forward).
- **Key UX detail:** Allow clicking **`Visited`** steps in the stepper—or an `Edit` link on the `Review` screen—so shoppers can fix a typo in their shipping address without re-entering their credit card.

### Real-World Pattern 2: SaaS / Cloud Resource Onboarding
- **Flow:** `Workspace Name` → `Plan & Region` → `Invite Team (Optional)` → `Integrations (Optional)` (4 steps, **non-linear** or skippable).
- **Key UX detail:** Pre-select sensible defaults on every step and give optional steps a clear **`Skip for now`** secondary action beside `Next`.

### Real-World Pattern 3: KYC / Tax / Financial Application
- **Flow:** `Entity Type` → `Personal / Company Info` → `Document Upload` → `Declarations` → `Sign & Submit`.
- **Key UX detail:** Because users often pause to hunt for a passport scan or tax ID, **`Save Draft`** persistence and **conditional branching** (triggered on Step 1) are mandatory—never force users to restart from zero after a session timeout.

### Clean Semantic HTML + CSS + ARIA Stepper Snippet

Below is a framework-free, accessible **circle-line-circle** stepper using semantic `<nav>`, `<ol>`, `aria-current="step"`, and CSS Flexbox—zero JavaScript required for the indicator itself:

```html
<nav class="stepper" aria-label="Checkout progress">
  <ol class="stepper__list">
    <li class="stepper__item is-completed">
      <a href="#step-1" class="stepper__node">
        <span class="stepper__circle" aria-hidden="true">✓</span>
        <span class="stepper__text">
          <span class="stepper__label">Shipping</span>
          <span class="stepper__meta">Completed</span>
        </span>
      </a>
    </li>
    <li class="stepper__item is-current" aria-current="step">
      <div class="stepper__node">
        <span class="stepper__circle" aria-hidden="true">2</span>
        <span class="stepper__text">
          <span class="stepper__label">Payment</span>
          <span class="stepper__meta">Current step</span>
        </span>
      </div>
    </li>
    <li class="stepper__item is-upcoming">
      <div class="stepper__node" aria-disabled="true">
        <span class="stepper__circle" aria-hidden="true">3</span>
        <span class="stepper__text">
          <span class="stepper__label">Review</span>
          <span class="stepper__meta">Up next</span>
        </span>
      </div>
    </li>
  </ol>
</nav>
```

```css
.stepper__list {
  display: flex;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 0.75rem;
}

.stepper__item {
  position: relative;
  flex: 1 1 0;
}

/* Connector line between circle centers */
.stepper__item:not(:last-child)::after {
  content: "";
  position: absolute;
  top: 15px; /* Half of 32px circle */
  left: calc(50% + 20px);
  right: calc(-50% + 20px);
  height: 2px;
  background: #d4d4d8;
}

.stepper__item.is-completed:not(:last-child)::after {
  background: #18181b;
}

.stepper__node {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  text-decoration: none;
  color: inherit;
}

.stepper__circle {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 0.875rem;
  border: 2px solid #a1a1aa;
  background: #ffffff;
  color: #52525b;
  z-index: 1;
}

.is-completed .stepper__circle {
  background: #18181b;
  border-color: #18181b;
  color: #ffffff;
}

.is-current .stepper__circle {
  border-color: #18181b;
  color: #18181b;
  box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.14);
}

.stepper__label {
  display: block;
  margin-top: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
}

.stepper__meta {
  display: block;
  font-size: 0.75rem;
  color: #71717a;
}

/* RWD: collapse to vertical stack on narrow mobile screens (< 576px) */
@media (max-width: 575px) {
  .stepper__list { flex-direction: column; gap: 1rem; }
  .stepper__item:not(:last-child)::after { display: none; }
  .stepper__node { flex-direction: row; text-align: left; gap: 0.75rem; }
  .stepper__label { margin-top: 0; }
}
```

**Why this ARIA structure works:**
- `<nav aria-label="Checkout progress">` + `<ol>` lets screen readers announce *"Checkout progress, list, 3 items"*.
- `aria-current="step"` on the active `<li>` tells assistive technology exactly which stage the user is currently filling out.
- Decorative numbers and `✓` icons inside `.stepper__circle` carry `aria-hidden="true"` so screen readers don't read redundant symbols alongside the visible label and status text.

---

## 7. Core Design Principles Checklist

Before shipping any multi-step form, run through these six non-negotiable rules:

1. **Cap steps at 3–6:** Fewer than 3 steps rarely justify a wizard; more than 6 steps belong in grouped stages or a left-rail navigation flow.
2. **Preserve state on `Back`:** Moving backward must never clear user input or reset selections.
3. **Validate per step, not at the finish line:** Run **inline validation** and step-level checks on `Next` so errors are fixed immediately in context.
4. **Never rely on color alone:** Pair error/completed colors with distinct icons (`✓`, `!`) and text labels for color-blind and screen-reader users.
5. **Respect mobile viewports (`< 576px`):** Switch horizontal circle-line-circle bars to vertical stacks, `Step X of Y` text, or compact dots before labels wrap into unreadable columns.
6. **Commit at the end, allow safe exits:** Avoid irreversible side effects until `Finish`, and offer `Save Draft` whenever a form takes more than a few minutes or requires external documents.

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.nngroup.com/articles/progressive-disclosure/" target="_blank" rel="noopener noreferrer">Progressive Disclosure (Nielsen Norman Group)</a> · <a href="https://www.nngroup.com/articles/wizards/" target="_blank" rel="noopener noreferrer">Wizards: Definition and Design Recommendations (Nielsen Norman Group)</a> · <a href="https://m2.material.io/components/steppers" target="_blank" rel="noopener noreferrer">Steppers (Material Design 2)</a> · <a href="https://mui.com/material-ui/react-stepper/" target="_blank" rel="noopener noreferrer">React Stepper component (Material UI / MUI)</a> · <a href="https://www.carbondesignsystem.com/building-blocks/core/components/progress-indicator/guidelines" target="_blank" rel="noopener noreferrer">Progress indicator (IBM Carbon Design System)</a> · <a href="https://atlassian.design/components/progress-tracker/usage" target="_blank" rel="noopener noreferrer">Progress tracker (Atlassian Design System)</a> · <a href="https://ant.design/components/steps/" target="_blank" rel="noopener noreferrer">Steps (Ant Design)</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/uxguide/win-wizards" target="_blank" rel="noopener noreferrer">Wizards (Microsoft Learn Win32 UX Guide)</a> · <a href="https://www.fluentui-blazor.net/Wizard" target="_blank" rel="noopener noreferrer">FluentWizard (Microsoft Fluent UI Blazor)</a> · <a href="https://www.w3.org/TR/wai-aria-1.2/#aria-current" target="_blank" rel="noopener noreferrer">aria-current (W3C WAI-ARIA 1.2)</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current" target="_blank" rel="noopener noreferrer">aria-current (MDN Web Docs)</a></p>
