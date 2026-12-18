# HCI Implementation Progress: Savora OMS

This file tracks the HCI work on the Savora restaurant app. It is updated as each change is made.

**Status words:** Pending, In Progress or Completed. **Verification:** Not Tested, Tested (Pass) or Tested (Fail).

When the work is done, a separate file called `HCI_Viva_Guide.md` will be written for viva preparation.

Last updated: 17 Dec 2026, after implementation and testing.

---

## A. Initial project assessment

### Project structure
- **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, shadcn/ui, Supabase (auth and database), sonner (toast messages).
- **Shared UI parts:**
  - `src/components/ui/*` (button, input, badge, dialog and so on)
  - `src/components/layout/*` (public navbar, footer, dashboard sidebar)
  - `src/components/shared/*` (page header, empty state and so on)
- **Customer pages:** Home, Restaurants, Menu, Cart, Checkout, Order tracking, Dashboard (My Orders, Favorites, Addresses, Profile), Login, Signup, Forgot/Reset password, Contact, About.
- **Staff pages:**
  - Waiter: `/staff` (Active, Pending, Completed, Tables)
  - Kitchen: `/kitchen`
  - Cashier: `/cashier`
  - Admin and Manager: `/admin` (Overview, Orders, Staff, Users, Menu, Inventory, Coupons, Payments, Reports, Settings)
  - Superadmin: `/admin/restaurants`

### How the app was inspected
- I read the code of every page.
- I ran the app in Chrome at desktop size (1366px) and phone sizes (375px and 320px).
- I ran an automatic accessibility check (axe-core) on 12 public pages.
- I ran scripted tests: an empty login, a wrong password, moving through the page with the Tab key, reflow at 320px, and measuring button sizes.
- The pages behind login were reviewed from the code only, because the test machine cannot reach the Supabase database.

The full findings are in `HCI_Analysis_Report.md`.

### HCI principles used (from the CSC365 course topics and textbooks)

| Code | Principle | Source |
|---|---|---|
| **N-VIS** | Visibility | Norman (Unit 1) |
| **N-FB** | Feedback | Norman (Unit 1) |
| **N-CON** | Constraints | Norman (Unit 1) |
| **N-CST** | Consistency | Norman (Unit 1) |
| **N-AFF** | Affordance | Norman (Unit 1) |
| **N-MAP** | Mapping | Norman (Unit 1) |
| **UG** | Usability goals: effectiveness, efficiency, safety, utility, learnability, memorability | Sharp, Preece and Rogers (Unit 1) |
| **UD** | Universal Design: equitable use, flexibility, simple and intuitive use, perceptible information, tolerance for error, low physical effort, size and space for approach | Unit 1 |
| **SH** | Shneiderman's 8 Golden Rules: consistency, shortcuts, informative feedback, closure, prevent errors, easy reversal, user in control, reduce memory load | Unit 3 |
| **NH** | Nielsen's 10 heuristics, used as the evaluation method | Unit 4 |
| **COG** | Cognitive aspects: memory, attention, recognition over recall | Unit 5 |
| **LUX** | Laws of UX: Fitts's Law, Hick's Law, Jakob's Law | Reference book |
| **PACT** | People, Activities, Contexts, Technologies (for example a noisy kitchen, or a waiter in a hurry on a phone) | Unit 1 |
| **WCAG** | WCAG 2.2 AA, as a supporting standard | Outside standard |

### Semester topics this project uses (from Zain's class schedule)
| Lecture topic (date) | How this project uses it |
|---|---|
| Conceptualizing & Conceptual Models (Sep 15) | The app keeps the mental model users already have of a restaurant: menu, then cart, then checkout, then order tracking. Labels use restaurant words, not database words (#32). |
| Interface Metaphors, Interaction Types & Paradigms (Sep 16) | The cart, the kitchen "ticket" board and the table map are metaphors. The interaction types are instructing (buttons), conversing (error messages) and manipulating (quantity steppers). |
| PACT Analysis (Sep 22) | There is a PACT table for each role in section A2. It is the reason for the kitchen and waiter changes (#23–28). |
| Universal Design: Accessibility & Age Groups (Sep 23) | Section D and changes #1–4, 8–11, 19–25: bigger text and buttons, labels, keyboard access, and not relying on colour alone. |
| Personas & Scenarios (Oct 13–14) | There are 4 personas in section A2, used to justify the changes. |
| Principles of GUIs, Visual Design, UI Standards (Oct 21) | The shared foundation (#1–7): consistent buttons, type scale, spacing and focus rings. WCAG is the UI standard used. |
| AgileUX, Design Patterns, Data Visualization (Oct 28) | Design patterns used: confirm dialog, undo toast, skeleton loading, empty state, live password checklist. Data visualization: accessible charts (#31). |
| Heuristic Evaluation & Cognitive Walkthrough (Nov 11) | Nielsen's heuristics were used for `HCI_Analysis_Report.md`. A cognitive walkthrough of the tasks "order food" and "kitchen prepares order" will be added to the viva guide. |
| Evaluation with Users / Controlled Experiment (Nov 24–25) | A before/after task test (time on task, number of errors) is suggested for Zain to run with 3–5 users. A template will go in the viva guide. |
| Analytics & A/B Testing (Dec 1–2) | Recommendation only: run an A/B test of the old checkout against the new one. It is not built into the app. |
| Cognitive aspects / Social engagement (Dec 9) | Less memory load (password rules shown, search label, recognition over recall). Live order status is the "co-presence" feedback between the customer and the kitchen. |

### A2. Personas and PACT
**Personas**
1. **Ayesha, 22, student customer.** Orders on her phone in a hurry. Wants a fast search and a clear cart.
2. **Mr. Rashid, 64, older customer.** Has low vision and little tech experience. Needs large text, plain words and a confirmation at each step.
3. **Bilal, 30, cook.** Works in a noisy kitchen with greasy hands, glancing at the screen from 2 metres away. Needs big buttons and alerts he can see as well as hear.
4. **Sana, 27, waiter.** Colour-blind (deuteranopia). Uses a phone on the floor. Needs status shown with text and icons, not colour alone.

**PACT**
| | Customer | Kitchen | Waiter / Cashier | Admin |
|---|---|---|---|---|
| People | Any age or ability, new users | Busy cooks, little time to read | Moving around constantly, may be colour-blind | Office staff, use it every day |
| Activities | Browse, order, pay, track | See new orders, start cooking, mark ready | Manage tables, serve, take payment | Manage menu, users, stock, reports |
| Context | Home or on the move, distracted | Noisy and hot, viewed from a distance | Crowded floor, one-handed | Desk, focused |
| Technologies | Phone or desktop browser | Wall tablet or touch screen | Phone or tablet | Desktop |

---

## B. Implementation tracking

How each item was verified:
- **Tested (browser)** means checked in the running app in Chrome, with scripted tests and/or the axe-core accessibility scan.
- **Tested (build + code)** means the TypeScript check and the production build passed, and the code was reviewed. These pages are behind a login, and the test machine cannot reach the Supabase database, so they were not opened in a browser. **Zain must check them on his own machine.**

### 1. Shared foundation

| No. | Page / Component | Identified Problem | HCI Principle Applied | Implemented Improvement | Status | Verification |
|---|---|---|---|---|---|---|
| 1 | `ui/button`, `ui/input`, `ui/select`, `ui/textarea`, `ui/switch`, `ui/checkbox` | Buttons were 28–32px tall, inputs 32px, switch 20px. | Fitts's Law; Universal Design (low physical effort) | Buttons are now 44px (small ones 40px) and inputs 44px with 16px text. The switch and checkbox are larger. The focus ring is stronger. | Completed | Tested (browser): measured |
| 2 | `globals.css` | 12px and 14px text; animations ignored "reduce motion"; grey text was low contrast. | Universal Design (perceptible information, equitable use) | Smallest text is now 13px and small text 15px. Grey text is darker. Every focused element gets a 3px outline. A reduce-motion rule was added, and `MotionConfig reducedMotion="user"` covers the animations. | Completed | Tested (browser): reduced-motion and 200% text checked |
| 3 | Root layout and every page | No skip link, and some pages had no `<main>` or `<h1>`. | Flexibility; Nielsen: user control | Added a "Skip to main content" link as the first Tab stop. Every page now has `<main id="main-content">` and exactly one `<h1>`. | Completed | Tested (browser): axe and Tab walk |
| 4 | New `shared/FormMessage.tsx` | Errors were red text only, not linked to their field. | Perceptible info (not by colour alone); Feedback | `FieldError` shows an icon and text, and is linked to the field with `aria-describedby`. `aria-invalid` is set on the field. `FormAlert` is an error box that stays on screen. | Completed | Tested (browser) |
| 5 | New `shared/ErrorState.tsx`, `lib/errors.ts` | Server failures showed as empty screens or "No dishes found". Raw messages like "fetch failed". | Nielsen #9 (recognise, diagnose, recover); Nielsen #2 (system's language) | Added a shared error panel with a **Try again** button. `friendlyError()` turns technical messages into plain English. `fetchJson()` treats failed requests as errors. | Completed | Tested (browser): menu and login with the server unreachable |
| 6 | New `shared/ConfirmDialog.tsx` | Browser `confirm()` popups with generic text like "Delete this item?". | Shneiderman: prevent errors, dialogs that yield closure; Consistency | Added a styled dialog that names the item and explains the result. The focus starts on **Cancel**. It replaces all 6 `confirm()` calls. | Completed | Tested (build + code) |
| 7 | `Providers.tsx`, `ui/sonner.tsx` | Toasts disappeared in about 4s and had no close button. | Feedback; perceptible information | Toasts now last 6s (10s for kitchen alerts) and have a close button and larger icons. | Completed | Tested (browser) |
| 8 | New `shared/LoadingState.tsx` | Loading showed plain "Loading…" text or nothing at all. | Visibility of system status | Added skeleton placeholders with `aria-busy` and text for screen readers. | Completed | Tested (build + code) |
| 9 | New `shared/StatusBadge.tsx`, `PriorityBadge.tsx` | Order status was shown by badge colour or raw words such as "out-for-delivery". | Perceptible info; Consistency | Each status has one icon, a plain label and a colour, and every screen uses the same badge. High priority is shown as a "⚠ HIGH PRIORITY" text badge. | Completed | Tested (build + code) |
| 10 | Whole app | `<Link><Button>` was nested, so the control had two roles and no name (axe critical). | Perceptible info; WCAG 4.1.2 | Changed to `<Button asChild><Link>` in 14 places. | Completed | Tested (browser): axe |

### 2. Navigation

| No. | Page / Component | Identified Problem | HCI Principle Applied | Implemented Improvement | Status | Verification |
|---|---|---|---|---|---|---|
| 11 | `MarketingNavbar` | The cart and menu buttons had no names. The current page was shown by colour only. | Perceptible info; Visibility | The cart link says "Cart, 2 items". The menu button has `aria-expanded` and can be closed with Esc. The current page has `aria-current` and an underline bar. The header wraps at 200% text size. | Completed | Tested (browser) |
| 12 | `MarketingFooter` | Links were 17px tall, headings were `h4` straight after `h2`, and phone and email were plain text. | Fitts's Law; Consistency; Efficiency | Links have bigger tap areas. Headings are `h2`. Phone and email are `tel:` and `mailto:` links. | Completed | Tested (browser) |
| 13 | `DashboardSidebar` (all staff portals) | The menu button had no name. The current page was shown by a faint colour. No Esc. | Visibility; User control | Added `aria-label`, `aria-expanded` and `aria-current`. The current page has a bold left bar. Esc closes the menu. Rows are 44px. Content no longer sits under the menu button on phones. | Completed | Tested (build + code) |
| 14 | `DashboardSidebar` icons | The same icon meant different things (Flame, Package, Users). | Consistency; Mapping | Each item has its own icon: Heart for Favorites, MapPin for Addresses, UserCircle for Profile, CheckCircle for Completed, Armchair for Tables. | Completed | Tested (build + code) |

### 3. Customer pages

| No. | Page / Component | Identified Problem | HCI Principle Applied | Implemented Improvement | Status | Verification |
|---|---|---|---|---|---|---|
| 15 | Menu: category chips | `<span>` elements that only a mouse could use. | Universal Design (equitable use); Affordance | Changed to real buttons with `aria-pressed` and a ✓ on the selected chip. | Completed | Tested (browser) |
| 16 | Menu: search | Placeholder only. A request was sent on every key press. | Recognition over recall; Efficiency | Added a visible label, a 300ms debounce, a clear (×) button and a spoken result count. | Completed | Tested (browser) |
| 17 | Menu: states | A server error said "No dishes found". | Visibility; Error recovery | The page now has skeleton loading, an error panel with Try again, and an empty state with **Clear search and filters**. | Completed | Tested (browser): error screenshot |
| 18 | Home-page category cards | Links to `/menu?category=` were ignored. "View items" appeared only on hover. | Mapping; no hover-only content | The menu now opens on the chosen category. The link text is always visible. | Completed | Tested (build + code) |
| 19 | `MenuItemCard` | Adding to the cart gave **no feedback**. The "4.8 ★" rating was hard-coded and not real. The discount was shown as colour and "-20%". A dish from another restaurant **silently emptied the cart**. | Feedback; Error prevention; honest information | Adding shows a toast with **View cart**. The fake rating was removed. The discount reads "20% off" with an icon. A dialog asks "Start a new cart?" before the cart is emptied. Buttons are named, for example "Add Biryani to cart". | Completed | Tested (build + code) |
| 20 | Favourites (card heart and page) | The page said "heart items" but **no heart button existed**. It also read the wrong API field (`favoriteItemIds` instead of `favoriteIds`), so it was always empty. | Visibility; Learnability | Added a heart toggle on every dish for signed-in customers, with instant update and rollback if saving fails. The page now uses the correct field and has loading, error and empty states. | Completed | Tested (build + code) |
| 21 | Cart | Blank while loading. Remove had no undo. The − button could remove the item. Coupon errors appeared only as a toast. Notes had no label. | Easy reversal; Error prevention; Feedback | Added loading and error states. **Remove** shows an **Undo** toast. − is disabled at 1. The coupon form shows an inline error. Buttons and the notes field are labelled. | Completed | Tested (browser): empty cart; filled cart by code |
| 22 | Checkout | No step guidance. Choices were shown by colour only. Unlabelled fields. Errors only as toasts. No autocomplete. | Visibility (steps); Error prevention; Perceptible info | Added **Step 1, 2 and 3 of 3**. Choices are radio groups with a ✓ icon and plain hints ("We bring it to you"). Every field is labelled. The phone and address errors appear inline and the focus moves to them. A failed order shows a box saying "Nothing has been charged". The button shows the total. Autocomplete was added. | Completed | Tested (build + code) |
| 23 | Order tracking | Endless spinner on error. Status shown by colour only. | Visibility; Perceptible info | Shows an error with Try again (not found, sign in, offline). The timeline is an `<ol>` with a "Now" marker. Status changes are announced to screen readers. | Completed | Tested (build + code) |
| 24 | My Orders, Addresses, Profile | Silent loading failures, `confirm()`, unlabelled profile fields, errors only as toasts. | Visibility; Error prevention; User control | Added loading, error and empty states and the confirm dialog. Profile has labels, inline errors, a "You have unsaved changes" message and **Undo changes**. | Completed | Tested (build + code) |

### 4. Account pages

| No. | Page / Component | Identified Problem | HCI Principle Applied | Implemented Improvement | Status | Verification |
|---|---|---|---|---|---|---|
| 25 | Login | The error was a disappearing toast saying "fetch failed". No `<h1>` or `<main>`. No show-password option. Demo logins mixed into the form. | Feedback; Speak the user's language | The error box stays in the form until the next try and uses plain English. Added a show/hide password button and autocomplete. Demo accounts are in a separate expandable box. | Completed | Tested (browser) |
| 26 | Signup | Password rules appeared only after a failure. Cramped 2 columns on phones. Misleading "No email confirmation" text. | Error prevention; Recognition over recall | A live password checklist (✓/✗ with text) updates as you type. One column on phones. Show/hide password. Corrected text. | Completed | Tested (browser) |
| 27 | Forgot and reset password | No `<h1>` or `<main>`. Reset allowed weaker passwords than signup. No guidance for a broken link. | Consistency; Closure | Uses the shared `AuthLayout`. The success message tells the user what to do next. Reset uses the same password rules and checklist as signup, and warns if the link is incomplete. | Completed | Tested (browser) |
| 28 | Contact | 4 inputs had no labels (axe critical). Errors only as toasts. | Perceptible info; Error prevention | Labelled fields, inline errors with focus moved to the first one, a character counter, a success box, and `tel:` and `mailto:` links. | Completed | Tested (browser) |
| 29 | Verify email | The production build crashed (`useSearchParams` outside `<Suspense>`). No `<h1>`. | Reliability | Wrapped in `<Suspense>` and added an `<h1>`. `next build` now succeeds. | Completed | Tested (build + browser) |

### 5. Staff pages

| No. | Page / Component | Identified Problem | HCI Principle Applied | Implemented Improvement | Status | Verification |
|---|---|---|---|---|---|---|
| 30 | Kitchen: alerts | `notification.mp3` did not exist, so the Sound switch did nothing. The toast just said "board updated". | Multiple ways of giving feedback (deaf and hard-of-hearing users); PACT (noisy kitchen) | The chime is made in the browser, so no file is needed. Each new order gets a toast naming it ("New order #1234 · Table 5"), shown for 10s, and a blue **NEW** badge. The switch is labelled and plays a sample when turned on. | Completed | Tested (build + code) |
| 31 | Kitchen: cards | High priority was shown by a red ring only. Waiting time was plain text. Small buttons. No undo for Ready. Technical words in the header. | Perceptible info; Visibility; Easy reversal; Fitts's Law | **HIGH PRIORITY** badge. "Waiting 18 min, running late" with an icon after 15 min. Large **Start cooking** and **Mark ready** buttons. **Back to preparing** button and an Undo toast, which needed a small backend rule change (`ready → preparing`). Columns have an icon, a name and a hint. Plain-language header. | Completed | Tested (build + code) |
| 32 | Waiter: Active orders | Buttons showed database words ("confirmed", "cancelled"). Reject had no confirmation. Priority was shown by colour. | Match with the real world; Error prevention | Buttons say **Accept order**, **Reject order** (with a confirm dialog) and **Mark as served**. Added the status and priority badges, numbered instructions, and loading and error states. | Completed | Tested (build + code) |
| 33 | Waiter: Tables | Tap to cycle through 4 statuses, so a mis-tap meant 3 more taps. "live from database" in the header. | Mapping; User control; Error prevention | A direct status picker (Free, Occupied, Reserved, Cleaning) with icons, a legend and an **Undo** toast. | Completed | Tested (build + code) |
| 34 | Waiter: Completed | No loading, error or empty state. | Visibility | Added the shared states and status badge. | Completed | Tested (build + code) |
| 35 | Cashier | "Mark as paid" happened with one tap and no check of the amount. | Prevent errors; Closure | A confirm dialog shows the exact amount and customer name. The amount is shown in large text. Added a Paid badge with an icon, plus loading, error and empty states. | Completed | Tested (build + code) |
| 36 | Print receipt button | The button had a generic name. | Perceptible info | Named "Print receipt for order N". The error message explains what to check. | Completed | Tested (build + code) |

### 6. Admin pages

| No. | Page / Component | Identified Problem | HCI Principle Applied | Implemented Improvement | Status | Verification |
|---|---|---|---|---|---|---|
| 37 | Admin overview | **Fake trends** ("+12.5% vs last week") were hard-coded. Endless "Loading…" on error. Charts could not be read without sight or colour. | Honest feedback; Data visualisation; Perceptible info | Removed the fake trends. Added loading and error states. Each chart has a text summary and a **Show the numbers as a table** option. The retention chart has a legend. Trend arrows were added to StatCard. | Completed | Tested (build + code) |
| 38 | Reports | Same as #37. | Data visualisation | Text summary, table view and a ranked `<ol>`. | Completed | Tested (build + code) |
| 39 | All Orders | Long list with no search or filter. Raw status words. Silent errors. | Efficiency (Shneiderman: shortcuts); Visibility | Search by order number or customer, and filter by status. Status badges, table caption and `scope` attributes. Loading, error and empty states. | Completed | Tested (build + code) |
| 40 | Menu, Users, Coupons, Inventory | `confirm()` without the item's name. Icon-only buttons with no name. Unlinked labels (35 fields). "Low" stock shown by colour. | Prevent errors; Perceptible info | Confirm dialog naming the item. Named Edit and Delete buttons. Labels linked to all 35 fields. "⚠ Low stock" and "⊗ Out of stock" badges. A live character count for the description. Load errors now show a message. | Completed | Tested (build + code) |
| 41 | Settings | Jargon ("Hero eyebrow", "paisa", "0.05"). Endless loading. | Match between the system and the real world | Plain labels. Live hints ("= Rs. 150", "= 5%"). Loading and error states. | Completed | Tested (build + code) |
| 42 | Payments | Raw status words. No loading or error state. | Perceptible info; Visibility | Payment badges with icons and labels ("Not paid yet"), and the shared states. | Completed | Tested (build + code) |
| 43 | All tables | `<th>` had no `scope`. | Perceptible info | Added `scope="col"` everywhere. | Completed | Tested (build + code) |

---

## C. Change log (17 Dec 2026)

| File(s) | What changed | Why / principle | User benefit | Tested |
|---|---|---|---|---|
| `components/ui/button.tsx`, `input.tsx`, `select.tsx`, `textarea.tsx`, `switch.tsx`, `checkbox.tsx`, `badge.tsx` | Larger sizes and a stronger focus ring | Fitts's Law; Universal Design | Easier to tap; keyboard focus is visible | Yes (browser) |
| `app/globals.css` | Text sizes, contrast, focus outline, skip link, reduce motion | Perceptible info; Equitable use | Easier reading; no unwanted motion | Yes (browser) |
| `app/layout.tsx`, every page | Skip link, `<main id="main-content">`, one `<h1>` per page | Flexibility | Screen-reader and keyboard users can jump to the content | Yes (axe: 0 issues) |
| `components/shared/FormMessage.tsx`, `ErrorState.tsx`, `LoadingState.tsx`, `ConfirmDialog.tsx`, `StatusBadge.tsx`, `PriorityBadge.tsx`, `PasswordInput.tsx`, `PasswordChecklist.tsx`, `ChartFigure.tsx`; `components/layout/AuthLayout.tsx` | New shared components | Consistency (one pattern everywhere) | Same behaviour on every screen | Yes |
| `lib/errors.ts` | `friendlyError`, `fetchJson` | Nielsen #2 and #9 | Plain-English errors with a way to recover | Yes (browser) |
| `stores/favorites-store.ts` | New store for favourites | Visibility | The Favourites feature works | Build + code |
| `services/order-service.ts` | Kitchen can move `ready → preparing` | Easy reversal | Mistakes can be undone | Build + code |
| `schemas/index.ts` | Plain-English messages; reset password uses the same rules as signup | Consistency | Clear and consistent rules | Yes (browser) |
| `components/layout/*` | Navbar, footer, sidebar (see items 11–14) | Visibility; Consistency | Users always know where they are | Partly browser |
| `features/menu/*`, `app/menu`, `app/cart`, `app/checkout`, `app/orders/[id]`, `app/dashboard/*` | Items 15–24 | See table B | See table B | Partly browser |
| `features/auth/*`, `app/login`, `signup`, `forgot-password`, `reset-password`, `contact`, `verify-email` | Items 25–29 | See table B | See table B | Yes (browser) |
| `app/kitchen`, `app/staff/*`, `app/cashier`, `features/orders/*` | Items 30–36 | See table B | See table B | Build + code |
| `app/admin/*`, `components/addresses/AddressFormModal.tsx` | Items 37–43 | See table B | See table B | Build + code |

Bugs found and fixed while doing the HCI work:
- Favourites page read the wrong field, so it was always empty.
- The kitchen sound file was missing.
- Home-page category links did nothing.
- Adding a dish from another restaurant silently emptied the cart.
- The verify-email page broke the production build.

---

## D. Accessibility progress

- [x] Easier reading for users with poor vision: bigger minimum text, darker grey text, works at 200% text size and 320px width (tested)
- [x] Enough text contrast: muted text darkened, and axe found 0 contrast failures on 12 public pages (tested)
- [x] Usable by colour-blind users: status, priority, stock, payment, selections and errors all have icons and text (tested on public pages; staff pages checked in code)
- [x] Text in place of sound-only information: the kitchen sound always comes with a named toast and a NEW badge (checked in code)
- [x] Full keyboard access: skip link, real buttons for chips, Esc closes menus, visible focus (tested on public pages)
- [x] Works with screen readers: labels, `aria-invalid`/`aria-describedby`, `aria-current`, live regions, table scopes, chart summaries (axe: 0 issues)
- [x] Large enough buttons with enough space: 44px buttons and inputs (measured)
- [x] Works on phones and tablets: no sideways scrolling at 320px on 7 pages; one-column signup (tested)
- [x] Clear error messages and feedback: inline field errors, error boxes that stay, error panels with Try again (tested)
- [x] Simple navigation and interactions: plain labels, numbered checkout steps, unique icons, undo (partly tested)

---

## E. Pending tasks and issues

- **Needs testing on Zain's computer with the real database:** all pages behind a login (customer dashboard, checkout, order tracking, kitchen, waiter, cashier, admin). They compile and build, but were not opened in a browser here.
- **Not done (recommendations):**
  - Admin Menu and Coupon forms still show validation as toasts, not next to each field. This is partly addressed: there is a live description counter, and the toasts are longer and can be closed.
  - The admin Users, Inventory, Coupons and Restaurants lists have no skeleton loading. Load errors now show a message.
  - No user-selectable "large text" switch in the app; it relies on browser zoom, which works.
  - Testing with real users (a usability test, a controlled experiment, an A/B test of checkout) has not been done. See the viva guide for a plan.
  - Dark-mode contrast was not checked with axe.
- **Known lint state:** `eslint` reports 12 errors, down from 13 before the work. All are React Compiler warnings that were already in the original code; no new ones were added. TypeScript: 0 errors. `next build`: passes.
- **Security (not HCI):** `.env.local` contains the real Supabase service-role key. It is **not** included in the returned zip. Create a new key if the old zip was shared.

---

## F. Completion summary

| Measure | Count |
|---|---|
| Improvements identified and implemented | 43 |
| Completed | 43 |
| Pending (recommendations in E) | 5 |
| Tested in the browser | 17 (items 1–5, 7, 10–12, 15–17, 21, 25–29) |
| Checked by build and code only (behind login) | 26 |
| axe-core issues on 12 public pages | **before:** 3–5 issues per page (critical: unnamed cart button, unlabelled contact fields) → **after: 0** |

**HCI principles used:**
- Norman's six principles: visibility, feedback, constraints, consistency, affordance, mapping
- Shneiderman's golden rules: consistency, shortcuts, informative feedback, closure, prevent errors, easy reversal, user in control, reduce memory load
- Nielsen's heuristics #1, 2, 3, 4, 5, 6, 8, 9
- Universal Design: equitable use, flexibility, simple and intuitive use, perceptible information, tolerance for error, low physical effort, size and space
- Fitts's Law
- Recognition over recall
- PACT
- Data visualisation accessibility
