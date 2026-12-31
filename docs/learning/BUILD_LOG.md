# Build log

Everything here happened during the build on 31 December 2026.

## Decisions

- **TypeScript 5, not 7.** The registry's latest was 7.1.2. `typescript-eslint` supports versions below 6.1, so 7 would have meant no linting.
- **ESLint 9, not 10.** The plugins behind `eslint-config-next` are proven on 9. npm marks 9 unsupported, so this needs revisiting.
- **Database before interface.** The rules were tested against real Postgres before a button existed.
- **GitHub by URL.** With no OAuth credentials available, public repositories can be linked by address through GitHub's anonymous API. It turned out to be the better default.

## Problems

### 1. React would have thrown away people's writing
React resets uncontrolled fields after a form action completes, including when it fails. A wrong date would have erased a paragraph about why the project matters. `ActionForm` dispatches from `onSubmit` inside a transition, which avoids the reset. Covered by "nothing typed is lost".

### 2. An invisible key
A screenshot of the landing page showed an empty box where the `I` key should be. The colour token was called `base`, so Tailwind's `text-base` meant both "16px" and "background colour". Text was the colour of the page. The token became `ground`. No test would have noticed; looking did.

### 3. A long word pushed the page sideways
The accessibility test uses a 120-character milestone with no spaces. On a phone, `/today` scrolled 688px sideways. Grid columns are at least as wide as their longest word unless told otherwise. The first fix (`minmax(0, 1fr)`) cured desktop but not mobile, where a paragraph had the same problem. The second put `overflow-wrap` on `body`. The lesson: fix the rule, not the element.

### 4. The rate limiter stopped the test suite
On one run, 17 of 19 browser tests failed at sign-up. The interface said why: too many attempts. Every test came from one address, and the limit is 20 sign-ups an hour. The limiter was right. Each Playwright worker now has its own address, and a new test proves the login limit works.

### 5. Two suites, one database
The metrics test compares global counts before and after creating an account. It failed when the browser tests ran at the same moment, and passed alone. CI runs them in sequence.

### 6. The line filled from the wrong end
Compact progress bars filled upward while milestone lists filled downward. Found by comparing screens side by side.

### 7. "It moves you towards…" was sometimes false
After completing a milestone, the old next step was described as serving the new one. It now says "Current milestone", which is always true.

### 8. The card font
The image renderer can't read woff2, the only format in the font package. Two weights were converted to TTF once and committed.

### 9. Session cookies were readable by scripts
While checking a sentence in SECURITY.md against the library, it turned out `@supabase/ssr` doesn't set `httpOnly` by default. ONE never reads the session in the browser, so it now does, with a test. Writing documentation found a bug that tests hadn't.

### 10. The idea dialog focused Close
"Press I, type, press Enter" is a promise on the front page, but opening the dialog put focus on its Close button. The test used `fill()`, which focuses the field itself and hid the problem. It now types with the keyboard, as a person would.

### 11. Today told people to do something they had done
When somebody skipped the optional next step, the first milestone’s name was copied into it. Completing that milestone left the copy behind, and Today kept asking for it. A screenshot showed “Do this next: Schema and migrations” beside a ticked “Schema and migrations”. The copy is gone, and `openNextStep()` hides it on projects that already have one. Every test had typed a next step, so none had taken the path most people would.

## Debugging habits worth copying

- Read the first failure, not the last. Seventeen failures had one cause.
- When every test breaks at once, suspect the environment before the code.
- Reproduce with the worst input.
- Look at the actual screen.
