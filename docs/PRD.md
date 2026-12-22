# Tarazino — product and implementation specification

## Reference audit

| PDF page | Evidence and implementation |
|---|---|
| 1 | Product goals: Persian-first income, expenses, reports, transactions, category budgets and personalization. |
| 2 | Figma methodology; RTL and everyday purchase, transport, apparel and bills scenarios. |
| 3 | Cream wallet welcome; budget, reports and tracking slides. Extract the four original illustrations rather than redrawing them. |
| 4 | Current month expense/income/balance, 12-day grouped bars, 50/30/20 summary, alert and five icon navigation. Monthly area and weekly bars, ranked categories, multi-month progress. |
| 5 | Month selector, bank-card-style transaction rows with category icon/date/amount and edit/delete. Filters for date, amount, type, account, method. |
| 6 | Four payment methods, expense/income controls, inline category selection, date, optional details, save/validation. Budget cards with circular progress and warning. |
| 7 | Currency, Persian language, light/dark, color, restore and about/support; three social contact icons. No verified destinations were supplied. |
| 8 | Green = positive/action, red = warning, orange = attention/category, white/light gray = surface; rounded, spacious components and RTL. |
| 9 | Short navigation paths, central add action, transaction filtering and consistent chart/card patterns. |
| 10 | Wrap-up and academic attribution; no further screen requirements. |

Frame analysis uses 1-second contact sheets plus per-frame scene-difference detection over the full 65.43-second source (~30 fps). Key cuts: 2.53 budget intro, 4.40 reports intro, 6.37 tracking intro, 8.27 dashboard, 11.60 reports, 14.77 weekly view, 17.43 dashboard, 18.97 transactions, 20.10–21.37 list scroll, 23.17 filter overlay, 30.10 close, 33.13 add, 35.37–35.83 dropdown, 42.67–43.90 invalid save and dismissal, 46.27 budgets, 48.03–50.20 budget interactions, 52.70 dashboard, 54.13 settings, 56.67 about, 59.50 settings, 60.77 dashboard, 64.07 budgets. The report shows filter styling as an inset overlay; the implementation anchors it to the bottom as requested. Full date, budget editing and backup flows are application additions where no conclusive prototype behavior is visible.

## System and screen behavior

Source screenshot pixel samples (not an original Figma token export): action `#3E8A52`, chart green `#42D31E`, secondary chart `#A2A2A2`, expense tint `#F0DBC5`, white `#FFFFFF`, neutral card `#F8F8F8`, warm welcome `#FBF3E6`, main copy `#3F3F3F`. Warning color approximated from the screenshot (`#D94D53`); dark surfaces are newly designed (`#121A16`, `#1A251E`). Use deeper green for text/button contrast, semantic warning labels in addition to color, visible keyboard focus, accessible dialogs and 44px touch targets. Use local Vazirmatn, `lang=fa`, `dir=rtl`, logical spacing, Persian digits, isolated date/amount runs, and Jalali calendar dates converted to UTC date-only timestamps. Store integer rials; display tomans by dividing by ten without rounding away fractional tomans.

- **Welcome and onboarding:** «امور مالی خود را به راحتی مدیریت کنید» → «بزن بریم!»; three illustrated slides («بودجه‌بندی هوشمند ماهانه»، «گزارش‌های شفاف مالی»، «هزینه‌ها را در یک نگاه پیگیری کنید»), dots, «رد کردن»، «بعدی»، «شروع». Persist completion per browser.
- **Dashboard:** «وضعیت ماه جاری», expense/income/balance, 12 calendar days ending today, 50/30/20 targets calculated from actual month income and expense groups, linked budget/report panels and spending alert. Navigation: settings, budgets, add, transactions, reports; Home is reachable via the brand and subpage back. Desktop adds a persistent workspace rail.
- **Reports:** monthly area chart and weekly grouped bars; «بالاترین هزینه‌ها» / «بالاترین درآمد» ranks real category totals for the selected window, and «پیشرفت مالی» plots the seven completed Persian months (فروردین–مهر when in آبان).
- **Transactions:** Jalali month selector; icon/date/amount cards; edit and confirmed deletion. Slide-up filter supports inclusive custom date and amount limits, expense/income, ملی/تجارت/سپه accounts, and کارتخوان، درگاه اینترنتی، کارت به کارت، انتقال پایا. Date filters intersect the selected month unless «همه ماه‌ها» is selected.
- **Add/edit:** type, amount, searchable-by-key native category choices, Jalali month/day picker, optional title/description, account and payment method. Validate input at both layers; successful save refreshes list and analytics.
- **Budgets:** one limit per expense category and Persian month, amount spent from matching transactions, remaining/overage and donut. Warn from 90% and above, with a distinct over-budget state. Create, edit and delete limits.
- **Settings and support:** saved currency, theme and accent; Persian language is explicitly listed (no additional translations supplied); versioned JSON export/transactional replace with confirmation. Support destinations use deployment config; show an honest unconfigured status instead of inventing contacts.

## Service and deployment contracts

Single-user, single SQLite database, Node runtime and persistent local disk; not suitable as-is for sharing private data on a public URL. No banking integration; bank accounts are labels. Use a private/authenticated deployment for real data; preview data is shared demo data. PWA install uses manifest/icons and a service worker; no offline financial mutations or cached private API data. API validation returns Persian errors. Backup replaces all five data sets atomically. Seed includes the prototype snapshot in آبان ۱۴۰۳ and matching amounts rebased where possible to the current month, with synthetic prior-month trend data. No source upload or database contents are included in version control.
