# Readimentary design system

One rule per line, with the reason. Added 2026-12-13.

- Every colour is a token in `src/index.css` (`@theme`); components never use raw hex. Keeps the palette in one place.
- Amber (`accent`) is the only accent: primary buttons and the focus letter while reading. Everything else is greyscale, so the one thing to press stands out.
- The logo and the three robot characters stay exactly as they are. They are the brand.
- Icons come from Phosphor (MIT, `src/components/icons.jsx`); never draw icons by hand. Hand-made icons looked unfinished.
- Buttons are 44px tall (36px small, 48px large) with an 18px icon and an 8px gap. Comfortable to tap on phones.
- Group with space, not borders; cards use a surface step and a single hairline. Fewer lines, calmer pages.
- No gradients, glows or decorative motion; motion only confirms an action (press scales to 0.96, dialogs 350ms, ease cubic-bezier(0.23,1,0.32,1)).
- Numbers use tabular figures; headings use `text-wrap: balance`. Counters stop jumping and headings break evenly.
- Inputs are 16px on phones so iOS does not zoom.
- The reading battle has its own page at `/battle`; old `/?battle=CODE` links forward there. The competition deserves the full screen.
- Spoken answers are turned into text on the device by Whisper tiny.en; the battle cannot start until the model has downloaded. A half-loaded model made the first rounds fail.
- Empty and error states are designed screens, never blank space.
