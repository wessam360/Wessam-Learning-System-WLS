# WLS Design System

## Color Palette

### Light Mode (Default)
| Token | Value | Usage |
|-------|-------|-------|
| `--background` | `#f1f5f9` | Page background (soft slate) |
| `--foreground` | `#1e293b` | Body text (slate-800) |
| `--card-bg` | `#ffffff` | Card surfaces |
| `--card-border` | `#cbd5e1` | Card borders (slate-300) |
| `--sidebar-bg` | `#ffffff` | Sidebar background |
| `--sidebar-border` | `#e2e8f0` | Sidebar border (slate-200) |
| `--heading-color` | `#1e40af` | Headings (deep academic blue) |
| `--muted-text` | `#475569` | Secondary text (slate-600) |
| `--accent-primary` | `#2563eb` | Buttons, links (blue-600) |
| `--accent-hover` | `#1d4ed8` | Button hover (blue-700) |
| `--accent-glow` | `rgba(37, 99, 235, 0.08)` | Card shadows |
| `--table-header` | `#e2e8f0` | Table header bg (slate-200) |
| `--table-row-hover` | `#f8fafc` | Table row hover |
| `--success` | `#059669` | Success indicators (emerald-600) |
| `--warning` | `#d97706` | Warning indicators (amber-600) |
| `--danger` | `#dc2626` | Error/danger (red-600) |
| `--info` | `#0284c7` | Info indicators (sky-600) |

### Dark Mode
| Token | Value | Usage |
|-------|-------|-------|
| `--background` | `#0f172a` | Page background (slate-900) |
| `--foreground` | `#e2e8f0` | Body text (slate-200) |
| `--card-bg` | `#1e293b` | Card surfaces (slate-800) |
| `--card-border` | `#334155` | Card borders (slate-700) |
| `--sidebar-bg` | `#1e293b` | Sidebar background |
| `--sidebar-border` | `#334155` | Sidebar border |
| `--heading-color` | `#60a5fa` | Headings (blue-400) |
| `--muted-text` | `#94a3b8` | Secondary text (slate-400) |
| `--accent-primary` | `#3b82f6` | Buttons, links (blue-500) |
| `--accent-hover` | `#60a5fa` | Button hover (blue-400) |
| `--accent-glow` | `rgba(59, 130, 246, 0.15)` | Card shadows |
| `--table-header` | `#1e293b` | Table header bg (slate-800) |
| `--table-row-hover` | `#273548` | Table row hover |
| `--success` | `#10b981` | Success indicators (emerald-500) |
| `--warning` | `#f59e0b` | Warning indicators (amber-500) |
| `--danger` | `#ef4444` | Error/danger (red-500) |
| `--info` | `#38bdf8` | Info indicators (sky-400) |

## Design Principles

- **Academic LMS aesthetic**: Clean, professional, eye-friendly for long study sessions
- **Dual-theme support**: All colors defined as CSS custom properties, switched via `.dark` class
- **Consistent spacing**: Admin/Trainer use `p-5 sm:p-8 lg:p-10`, Student uses `p-5 sm:p-8 lg:p-10`
- **Sidebar width**: All portals use `w-72` for consistency
- **Card radius**: `1rem` (16px) for modern rounded corners
- **Button radius**: `0.75rem` (12px)
- **Input radius**: `0.75rem` (12px)
- **Hover effects**: Subtle lift (`translateY(-2px)`) + shadow depth on cards
- **Transitions**: 0.2s ease for all interactive elements

## Reusable CSS Classes

| Class | Purpose |
|-------|---------|
| `.wls-card` | Card with hover lift effect |
| `.wls-card-static` | Card without hover effect |
| `.wls-sidebar` | Sidebar with shadow |
| `.wls-input` | Form input with focus ring |
| `.wls-btn-primary` | Blue gradient button |
| `.wls-btn-secondary` | Ghost button with border |
| `.wls-badge` | Badge base style |
| `.wls-badge-primary` | Blue badge |
| `.wls-badge-success` | Green badge |
| `.wls-badge-warning` | Amber badge |
| `.wls-badge-danger` | Red badge |
| `.animate-fade-in` | Fade-in-up animation |
| `.animate-pulse-soft` | Soft pulse for live indicators |
| `.gradient-text` | Gradient text effect |

## Accessibility

- All text meets WCAG AA contrast ratios in both themes
- Focus rings on all interactive elements
- Keyboard navigation supported throughout
- Screen reader friendly labels on buttons
- Reduced motion respected via CSS transitions (not animations)
## Button Variants (Updated)

| Class | Purpose | Colors |
|-------|---------|--------|
| `.wls-btn-primary` | Primary actions | Blue gradient |
| `.wls-btn-secondary` | Secondary actions | Card bg + border |
| `.wls-btn-danger` | Delete/destructive | Red gradient |
| `.wls-btn-success` | Confirm/submit | Green gradient |
| `.wls-btn-ghost` | Tertiary/subtle | Transparent |

All buttons include:
- `:hover:not(:disabled)` — lift + shadow
- `:active:not(:disabled)` — press down
- `:disabled` — 50% opacity, not-allowed cursor
- `:focus-visible` — 2px accent outline
- Base `button` reset with cursor and transition

## Route Protection

- **Middleware (proxy.ts)**: Server-side route guarding
- Unauthenticated users ? redirected to `/login` with return URL
- Authenticated users ? redirected away from `/login`/`/register` to dashboard
- Protected prefixes: `/admin`, `/trainer`, `/student`

## Student Directory

- Admin: Full access to all students with class filter
- Trainer: Only assigned classes' students
- Editable: name, email, phone, registrationId, password
- Passwords hashed via bcrypt before storage
