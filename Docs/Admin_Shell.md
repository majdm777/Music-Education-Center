# Admin Shell

Responsive navigation for the private admin app. The shell is rendered inside
the `(admin)` route group, under the shared root layout.

## Layout

| Viewport | Navigation |
| --- | --- |
| `< 64rem` (below Tailwind `lg`) | Top bar with a menu button. The menu opens a start-aligned drawer with an overlay, Escape-to-close, a Tab focus trap, body scroll lock, and focus restoration. |
| `>= 64rem` | Full-height sidebar on the inline-start side, sticky while the content scrolls. No menu button. |

The drawer closes automatically when the viewport crosses `64rem`, so the body
does not stay scroll-locked behind a drawer that CSS has already hidden.

## Navigation model

- `Dashboard` is the only implemented route. It is a real link and shows
  `aria-current="page"` when active.
- Students, Calendar, Teachers, Subjects & grades, Payments, Expenses, and
  Settings render as disabled `aria-disabled` items with a "Soon" badge until
  their modules land. This keeps the intended information architecture visible
  without linking to 404 pages.
- Add `href` to an item in `apps/web/src/components/admin/nav.ts` when its route
  exists; the item becomes a link with no other change.

## RTL rules

- Use logical utilities (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`) and avoid
  physical `left`/`right` values so the sidebar and drawer mirror in Arabic.
- Sidebar uses `border-e`; the drawer is anchored with `start-0`.
- Direction comes from the locale cookie: Arabic is `rtl`, English is `ltr`.
- Keep numbers, dates, and currency on the `Intl` helpers in
  `apps/web/src/lib/format.ts`; do not hand-roll separators.
- Brand text, labels, and the language switcher carry the correct `lang`/`dir`
  when the visible script differs from the page language.

## 375px checklist

- No horizontal scroll on any admin screen.
- Menu button and drawer close button are at least 44x44 px.
- Drawer width is `min(18rem, 85vw)`.
- The top-bar brand truncates instead of pushing the language switcher off the
  screen.
- Nav labels truncate inside the drawer; the "Soon" badge stays visible.
- The language switcher remains reachable in the drawer footer.
- Tap targets in the drawer are at least 44px tall.

## Keyboard checklist

- The menu button exposes `aria-expanded` and `aria-controls`.
- Escape closes the drawer.
- Tab and Shift+Tab stay inside the open drawer.
- Focus returns to the menu button when the drawer closes.
- The overlay is not focusable.

## Test notes

Static renders cover the sidebar, active link, disabled items, top-bar labels,
the open drawer, and both languages. Browser-only behaviour (focus trap, scroll
lock, cookie switch plus refresh) is listed for the Playwright layer in
`project_spec.md`.
