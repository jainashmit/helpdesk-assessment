# UI Guidelines

These rules apply to every screen built for the helpdesk project from now on.

- Use a plain, professional business-app look. Do not use a flashy AI-generated visual style.
- Use light and very light gray surfaces with dark gray text.
- Use one calm accent color: the muted blue defined by the `--accent` token.
- Use thin gray borders.
- Use small corner radii, generally between 4px and 8px (`rounded` or `rounded-md`).
- Use minimal shadows, such as `shadow-sm`, only when they improve separation.
- Use system fonts with normal sizes, readable line heights, and comfortable spacing.
- Do not use gradients, glassmorphism, glowing effects, neon colors, decorative illustrations, hero banners, or animated backgrounds.
- Use small, muted status badges with readable text.
- Forms must have visible labels and clear error text directly below the relevant field.
- Use icons sparingly. Never use emoji as icons.
- Prefer semantic HTML and clear focus states.

## Theme tokens

Use the semantic Tailwind classes backed by `src/app/globals.css` instead of hard-coded colors:

- `bg-background` for the page background.
- `bg-surface` for cards, headers, and other raised surfaces.
- `border-border` for borders and dividers.
- `text-foreground` for primary text.
- `text-muted` for secondary text and descriptions.
- `bg-accent` and `text-accent` for the single primary action color.
- `text-success`, `text-warning`, and `text-danger` for status meaning.

The same semantic classes automatically use the dark palette when the `dark` class is present on the `html` element. Use opacity utilities for subtle status backgrounds, for example `bg-success/10` with `text-success`.
