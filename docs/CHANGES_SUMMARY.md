# Savora: Summary of Changes

A short list of everything fixed and added to the website.

---

## 1. Setup fixes
- Installed missing packages (`npm install`); the project now builds and runs.
- Renamed `middleware.ts` to `proxy.ts` (new rule in Next.js 16).

## 2. Performance
- Home page is built on the server and cached (refreshed every 60 s), so content no longer pops in late.
- Database queries run in parallel instead of one after another.
- Login checks skipped for visitors who are not signed in (faster pages).
- Images served as small AVIF/WebP files (one image went from 174 KB to 26 KB).
- Removed unused libraries (framer-motion, next-themes, many Radix packages).
- JavaScript per page reduced by about 60 KB (e.g. home 291 KB to 231 KB).

## 3. Bug and UI fixes
- Checkout no longer bounces to the cart after an order is placed.
- Category links on the home page now open that category.
- Warning before a dish from another restaurant empties the cart.
- Clear error messages with a "Try again" button instead of endless loading.
- Pointer (hand) cursor on every button, including "Add to cart".

## 4. Dark and light mode
- Working theme switch in the navbar; remembers your choice.
- Follows the device setting by default; no white flash on page load.
- New theme spreads out in a circle from the button.

## 5. Cleanup
- Deleted unused files: old images, a zip file, unused components, stores, services and seed data.

---

## 6. HCI and accessibility features
Open with the round button at the bottom-left, or **Alt + A**.

### Colour blindness
- Colour palettes for red-green, blue-yellow and monochrome vision.
- Simulator showing the site as colour-blind users see it.
- Status never shown by colour alone (icons and words too).

### Vision and reading
- High contrast mode.
- Text size: 100%, 115% or 130%.
- Wider letter and line spacing.
- Underlined links.
- Big cursor.
- Reading guide (dims everything except the line being read).

### Audio and voice
- Sound effects for clicks, add to cart, success and errors (off by default).
- Notifications read aloud.
- Read the whole page aloud, with play, pause, stop and speed.
- Voice commands (Chrome / Edge only), for example:
  - "search biryani", "go to cart", "go to menu"
  - "dark mode", "light mode"
  - "bigger text", "smaller text"
  - "scroll down", "scroll up", "read page", "stop", "help"

### Motion
- "Reduce motion" turns off all animations (also follows the device setting).

### Keyboard shortcuts
| Key | Action |
|---|---|
| Alt + A | Open accessibility panel |
| ? | Show shortcuts |
| / | Jump to menu search |
| Alt + R | Read page aloud |
| Alt + V | Start voice commands |

### HCI principles applied
- **Visibility of system status:** loading states, live result counts, order progress.
- **Feedback:** sounds, toasts and animations after every action.
- **Error prevention:** confirmation before the cart is emptied.
- **User control and freedom:** every setting can be changed or reset.
- **Flexibility:** mouse, keyboard and voice all work.
- **Accessibility:** colour-blind support, contrast, text size, screen-reader labels.

---

## 7. Animations
Built with GSAP ScrollTrigger and React Bits components.

### Home page
- Hero: moving colour blobs, food emojis that follow the mouse, letter-by-letter title, shiny text, magnetic buttons.
- Stats band: real database numbers that count up when scrolled into view; 3D tilt cards with spinning borders.
- Moving strip of dish names.
- "How it works": section stays pinned while the 4 step cards slide sideways.
- Featured dishes and categories fly in one after another; category images use parallax.
- Testimonials: spotlight that follows the mouse.
- "Ready to Order?" banner grows as you scroll to it.

### Actions
- Add to cart: dish flies into the cart, "+1" floats up, cart wobbles, count pops.
- Save favourite: heart burst.
- Place order: confetti.
- Every click: star sparks and a button ripple.
- Order tracking: current step glows, progress line fills.
- Kitchen: new orders glow.
- Page fade-in, scroll progress bar, back-to-top button.

---

## 8. Libraries added
- **GSAP** and **@gsap/react**: scroll and click animations.
- **React Bits** (copied into `src/components/reactbits`): SplitText, ShinyText, SpotlightCard, ClickSpark, Magnet. MIT + Commons Clause licence.

## 9. Known issues (not fixed)
- 20 dishes use Google thumbnail image links, and 2 store images inside the database.
- `npm audit` reports 34 warnings from dependencies.
