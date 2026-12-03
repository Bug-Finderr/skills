# Taste

The author's taste across projects, one rule per line; fork the repo to keep your own. Anything tied to a project's palette, fonts or art style belongs in that project's taste file, and this public file names no project, client or person.

## Look
- Look and UX come first; speed work waits unless the page visibly stutters.
- Polish aims for cleaner, more uniform screens with better motion, not more motion everywhere.
- Simple beats decorated: the smallest move that fixes the problem, like moving an element over adding boxes that break on edge cases.
- Calm but never empty: thin screens read empty, busy ones overdone.
- Stop a pass when it stops improving.
- A page keeps one layout across its states: fill an empty column instead of moving what sits beside it.
- A move that leaves half a section empty reads worse than today.
- Sections the user already approved stay as they are; options that add text to them or rearrange them read as damage.
- Keep the established frame; a new direction has to beat it clearly.
- Yellow on tags, cards or controls reads as a warning; keep gold and yellow for art.
- Red is for danger or a miss and is never louder than its words: destructive buttons are a light red fill with red text, refused fields get a 1px red edge, warnings a thick red left bar.
- A form's Cancel is a secondary button, never red or bare text; red stays for actions that remove or withdraw.
- Status chips are flat with no outline, one tone per state.
- A picked tab, chip or segment gets an underline or a light fill, never a heavy dark block.
- Square badges and dots read clunky, even in a square design.
- List rows stay plain: no action buttons inside a row that already opens its item.
- A Buy control never sits on the thing it buys, and a pass or card appears only once the person holds it.
- A join between sections finishes its fade in empty space, so each heading starts on its own settled background.
- Signed-in and admin screens are dense and uniform, built from the project's component library.
- A wide table scrolls sideways inside its column.
- Features with no backend are not shown.
- More to scroll shows as an edge shade, not an inner scrollbar or an arrow.
- Decorations stay in proportion to the text beside them and off text and controls, where they read as buttons.
- Plain names over themed ones.
- Check how major modern sites and component library examples solve a pattern before inventing one.
- Laptop dropdowns show a few rows and scroll inside.

## Controls
- Control heights come only from the shared components' size prop, on one visible scale such as 24, 28, 32 and 36px on desktop.
- Controls side by side share one height.
- A public page's one main action and the fields beside it use the largest size, 44px at every width.
- Fields fill their column, and a row's fields split it evenly unless their content needs otherwise.
- On touch screens (`pointer: coarse`) every control has a 44px touch area (an invisible extension where it looks smaller); icon buttons keep their desktop size, and desktop keeps the dense sizes.
- Inputs there use 16px text so the page doesn't zoom.
- The control confirms itself (Copied, Saved); no toast on top.

## Phones
- A phone should feel like a sleek native app: panels opened from the nav cover the screen below it, never a floating box with the page at its sides; taps don't flash or wait; the main button sits in thumb reach.
- Actions open in a sheet.
- Long lists are one quiet line that opens in place.
- Fix a jumping menu's placement instead of locking scroll.
- Phone users are the majority: no icon-only control for something they wouldn't recognise.
- A hidden gesture such as swipe to delete gets a one-time hint and a visible control for mouse and keyboard.
- A bar pinned to the bottom stops pinning while a field above it has focus.
- Android Back closes an open overlay before it leaves the page.

## Motion and art
- Better motion, not more: it marks a moment someone is watching (something landing, a check drawing); motion nobody watches is overkill, and content fading on a tab switch reads as lag.
- Animate the icon itself rather than a transition around a static icon.
- A named material (emerald, glass) means its texture in the site's palette, not a flat colour, and it goes on art: material effects on a control (gem facets, glass bars, cut stones) read as trash.
- Use whatever library fits the effect beside the project's main one.
- 3D stays light (voxels or low-poly); no heavy model ships for decoration, and free 3D packs read as stock toys next to custom art.
- New art is drawn fresh for its section in the site's style, calmer rather than busier, and sharp at 1:1 on 1920 and 2560px screens.
- Never remove or weaken motion the user has seen and not rejected; fix the side effect instead, and "as it was" means identical.
- Entrance tweens never pass over headings or controls mid-flight, and everything looks finished as a still under reduced motion.
- No full-screen blend layers: one halved a page's frame rate.

## Copy
- Copy holds only what a person needs to act: no taglines or explainer lines, though why a step is locked, what to fix and what happens next are not explainer lines.
- Buttons name the action.
- Live numbers and lists are linked, not copied.
- Blunt and dry: an empty list says plainly what is empty plus a short dry joke, jokes don't share one shape, and search or filter misses stay plain.
- Never show people the internals: no vendor or partner names, sync times or how checks work; a wait says only that it's being checked and how they'll hear back.
- Labels are short and distinct, never literal descriptions or near-synonyms (Silent and Mute).
- Pages load quietly with one Loading line; a placeholder that sketched the page was turned down.

## How the user judges
- Checks don't stand in for their eye: a variant that passed every check was still called ugly.
- Small UX details matter as much as the big picture.
- They want as few questions as possible.
