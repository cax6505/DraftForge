# DraftForge Design System

## Direction

**Match night under lights.** The bid is the show. A dark arena, the leading franchise's logo filling it, the player's name in huge condensed type, and a wash of the leader's colour. It should feel like the television broadcast of an auction, not an admin dashboard. Avoid floating white cards around the stage, equal-weight panels, glassmorphism, gradient text, emoji icons and motion without a purpose.

## Design principles

- Real-time state always renders immediately. Motion is decorative, transform/opacity only, and never queues or hides auction state.
- Use live data only. Every data view has loading, empty, error, offline, and reconnecting presentations as applicable.
- Build shared primitives before page-specific patterns. Keep controls keyboard accessible and give every interactive state visible feedback.
- Dark is the default. `[data-theme="light"]` replaces the semantic variables for people who prefer it; the arena, posters and lower third stay dark in both.
- **Never reveal who is next.** No queue, no "next up", no name, price or limit that belongs to a player who is not on stage yet. Between lots the room shows the last result. The order inside a set is drawn at random.
- Use each franchise's colour and logo together. Always name the franchise in text too, for people who do not know the logos.

## Color tokens

Defined in `app/globals.css` on `:root`, mapped into Tailwind v4's `@theme inline` namespace. Light overrides live under `[data-theme="light"]`.

| Token | Dark (default) | Light | Use |
| --- | --- | --- | --- |
| `--canvas` | `#070B14` | `#EEF1F6` | App background |
| `--surface` | `#0F1626` | `#FFFFFF` | Panels |
| `--surface-sunken` | `#1A2338` | `#E2E8F1` | Inset controls and tracks |
| `--ink` | `#F5F7FB` | `#0A0F1C` | Primary text |
| `--ink-muted` | `#B6C0D3` | `#48546A` | Supporting text |
| `--ink-faint` | `#94A0B8` | `#59657A` | Quiet metadata. Still passes AA on every surface |
| `--gold` | `#FFC42E` | same | Bid action, primary CTA, focus ring |
| `--gold-ink` | `#FFCE52` | `#7A5300` | Gold text. Never set text in `--gold` on a light surface |
| `--pitch` | `#4FD58C` | `#0A7240` | Success |
| `--signal` | `#FF8388` | `#BD272D` | Danger and limits |
| `--arena` | `#060A13` | same | The floor of the arena and posters |

Franchise colour is set by putting `data-team="CSK"` on an element. It and everything inside can then use `bg-team`, `text-team-on`, `bg-team-soft` and `border-team`. Every franchise pair passes AA. Never set text in a franchise colour on a neutral surface.

## The arena

- `.stage` is the auction itself, split in two. The player sits on near-black at the left; a flat slanted panel (`.stage-panel`) in the leader's colour holds their logo at the right, and changes colour with the lead. On phones the panel sits on top. Keep the panel solid: no wide glow, and no empty space between the two halves.
- The surname is sized from its longest word and the stage width, so it fills its side at every size. Stats spread across the same width under a hairline.
- `.arena` is the lit header used on inner pages: two spotlights from above and a glow in `--team`. `.poster` is its still version for cards and tiles.
- **The lower third** (`BidSlab`) docks under the stage: slanted franchise block, price, what the leader would have left, countdown and a gold bar that drains with the clock. The countdown block turns red for the last three seconds.
- **The franchise strip** gives each team a logo on its own colour and its numbers on neutral. The leader's whole tile takes the colour. Your own team has a gold line under it.
- Slanted edges (`.lean`) are for broadcast graphics only: the lower third, set labels and card tags.

## Logos and images

- Franchise logos carry the identity. `TeamCrest` is the vector for anything large; `TeamLogo` is the small version for lists and tiles. Pass `onTeam` when a logo sits on its own colour, so Rajasthan's pink one turns white.
- The landing page and footer do not link to player lists or squads.
- In the room the stage shows the logo of whoever leads. Before the first bid it shows the player's role.
- Do not use player photos. Squads and the best XI use `Shirt` or initials.
- The landing photo is `public/hero`, 3840px wide so it stays sharp on high-density screens. Its credit is in the footer.

## Shape, spacing, elevation

- Radius tokens: 8px, 12px, 16px, 28px (`rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`).
- Spacing follows a 4px grid. Page max width is 1440px; page gutters are 16px mobile, 24px tablet, 32px desktop.
- Elevation: `shadow-rest`, `shadow-raised`, `shadow-floating`. The live room is one continuous surface split by hairlines, not a set of cards.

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

Layouts must remain usable at 390px. On phones the franchise strip, stage, lower third and bid bar fill the first screen exactly, and the bid list and squad scroll below. On wide screens the room fills the viewport: strip across the top, stage at the left, bids and squad in a flush rail at the right. The current bid must never be covered by the bid bar.

## Accessibility and states

- WCAG AA contrast, full keyboard support, visible 2px gold focus ring, semantic labels, and polite live announcements for bids and sale events.
- Every interactive control has hover, focus-visible, active, disabled, and loading styles.
- Data-driven screens include explicit loading, empty, error, offline, and reconnecting states where relevant.
- Animation may not delay, queue, or obscure a realtime update.

## Shared primitives

Reuse these before adding anything new, all under `components/ui/`: Button (and `buttonVariants` for links), Field and Input, SegmentedControl, Dialog (modal, or a drawer that becomes a bottom sheet on phones), ConfirmDialog, `toast()`, Card, Stat, Chip, PriceTag, Meter, EmptyState, Skeleton, ArenaHeader, Kbd, TeamLogo, TeamPicker, TeamCrest, PlayerAvatar, Shirt and RoleIcon. Use Tailwind with semantic token names (`bg-surface`, `text-soft`, `border-line`). Avoid raw palette classes such as `slate-800`, hard-coded colours, and `alert()` or `confirm()`.

## Shell

The navbar holds the wordmark, main navigation, theme toggle and the solo call to action. During a live auction the site header and footer step aside (`data-immersive`) for the auction header, which carries the room code, a truthful connection state, sound, pause and skip controls. The bid bar stays in view at every size: fixed on phones, docked under the lower third on laptops.
