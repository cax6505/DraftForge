# DraftForge Design System

## Direction

**Stadium daylight, auction house precision.** Build a crisp, high contrast broadcast interface with a cool bright canvas, deep navy ink, auction gold, condensed display typography, and franchise colors as identity accents. Avoid generic sports-template layouts, purple or indigo gradients, neon glows, excessive glass, stock stadium imagery, official franchise marks, gradient text, emoji icons, decorative blobs, and motion without a purpose.

## Design principles

- Real-time state always renders immediately. Motion is decorative, transform/opacity only, and never queues or hides auction state.
- Use live data only. Every data view has loading, empty, error, offline, and reconnecting presentations as applicable.
- Build shared primitives before page-specific patterns. Keep controls keyboard accessible and give every interactive state visible feedback.
- Start with a light theme. All semantic colors are CSS variables so `[data-theme="dark"]` can replace them without component changes.
- Use color and team monograms for franchise identity; do not use official logos or trademarked marks.

## Color tokens

Defined in `app/globals.css` on `:root`, mapped into Tailwind v4's `@theme inline` namespace. Dark mode structure is defined under `[data-theme="dark"]`.

| Token | Light value | Use |
| --- | --- | --- |
| `--canvas` | `#F3F6FA` | App background |
| `--surface` | `#FFFFFF` | Cards and panels |
| `--surface-sunken` | `#E9EEF5` | Inset controls and tracks |
| `--ink` | `#0B1B3A` | Primary text |
| `--ink-muted` | `#4C5970` | Supporting text |
| `--ink-faint` | `#5F6B80` | Quiet metadata. Still passes AA on every surface |
| `--border` | `rgba(11,27,58,.10)` | Hairline borders |
| `--border-strong` | `rgba(11,27,58,.20)` | Emphasized borders |
| `--gold` | `#E0A106` | Bid action, highest bid, primary CTA |
| `--gold-hover` | `#EEB01A` | Gold hover |
| `--gold-ink` | `#7D5700` | Gold text on light surfaces. Never set text in `--gold` |
| `--on-gold` | `#0B1B3A` | Text on gold |
| `--gold-tint` | `#FFF4D3` | Gold soft fill |
| `--pitch` | `#0A7A43` | Success and sold |
| `--signal` | `#C42B31` | Danger, unsold, urgency |
| `--stage`, `--on-stage` | `#0B1B3A`, `#FFFFFF` | The navy stage behind the player under the hammer, and toasts |

Franchise colour is set by putting `data-team="CSK"` on an element. It and everything inside can then use `bg-team`, `text-team-on`, `bg-team-soft` and `border-team`. Every franchise pair passes AA. Never set text in a franchise colour on a neutral surface.

**The paddle.** The current-bid slab takes the full colour of whoever holds the bid, and changes the moment the lead changes. It is the strongest colour on the screen, so nothing else in the room should compete with it.

## Shape, spacing, elevation

- Radius tokens: 8px, 12px, 16px, 28px (`--radius-8`, `--radius-12`, `--radius-16`, `--radius-28`).
- Spacing follows a 4px grid. Page max width is 1440px; page gutters are 16px mobile, 24px tablet, 32px desktop.
- Use cool tinted shadows: `--shadow-rest`, `--shadow-raised`, `--shadow-floating`. Avoid black-heavy shadows.

## Type and numbers

- Barlow Condensed 600–800 for player names, bid values, and display headlines. Uppercase is reserved for display headlines and status stamps such as SOLD / LIVE.
- Instrument Sans for interface and body copy.
- JetBrains Mono only for codes, IDs, and tiny technical data.
- Money and counters always use tabular figures. Money uses Indian grouping and the shared `formatPrice` utility (`₹75 L`, `₹1.25 Cr`).
- Scale: 12 / 13 / 14 / 16 / 20 / 32 / 56 / 96px. Hero bid values use 96px at suitable widths and scale down responsively.

## Motion

Motion tokens live in `lib/motion.ts`. Micro 100ms, base 180ms, page 360ms. Standard easing is `cubic-bezier(0.2,0,0,1)` and emphasized easing is `cubic-bezier(0.16,1,0.3,1)`. UI spring: stiffness 420 / damping 30. SOLD spring: stiffness 260 / damping 18.

- Page entrance: fade plus 8px rise; child stagger is 40ms. Navigation may use a shared layout indicator.
- Number changes may roll/count up. Bid rows enter at the top with a gold flash; list layout can animate insert/reorder/remove.
- Buttons press down 1px and lift subtly on hover. Loading labels preserve control width. Bid ripple originates at the tap point.
- SOLD/UNSOLD stamps settle into place; SOLD may receive a franchise-color wash. Never block controls with particles or overlays.
- Countdown is derived from server timestamps. Animate only its presentation; never make a local interval the authority.
- Respect `prefers-reduced-motion`; decorative motion must not affect correctness or interaction latency.

## Responsive layout

Layouts must remain usable at 390px. Auction room stacks the player stage above bid controls, keeps a sticky bid bar reachable, shows secondary panels as tabs underneath, and opens squads as bottom sheets. At wide sizes use a clear stage / bid core / live panels hierarchy; avoid equal-weight card grids.

## Accessibility and states

- WCAG AA contrast, full keyboard support, visible 2px gold focus ring, semantic labels, and polite live announcements for bids and sale events.
- Every interactive control has hover, focus-visible, active, disabled, and loading styles.
- Data-driven screens include explicit loading, empty, error, offline, and reconnecting states where relevant.
- Animation may not delay, queue, or obscure a realtime update.

## Shared primitives

Reuse these before adding anything new, all under `components/ui/`: Button (and `buttonVariants` for links), Field and Input, SegmentedControl, Dialog (modal, or a drawer that becomes a bottom sheet on phones), ConfirmDialog, `toast()`, Card, Stat, Chip, PriceTag, Meter, EmptyState, Skeleton, PageHeader, Kbd, TeamLogo, TeamPicker, PlayerAvatar and RoleIcon. Use Tailwind with semantic token names (`bg-surface`, `text-soft`, `border-line`). Avoid raw palette classes such as `slate-800`, hard-coded colours, and `alert()` or `confirm()`.

## Shell

The navbar holds the wordmark, main navigation, theme toggle and the solo call to action. During a live auction the site header and footer step aside (`data-immersive`) for the auction header, which carries the room code, a truthful connection state, sound, pause and skip controls. The bid bar stays in view at every size: fixed on phones, sticky on laptops.
