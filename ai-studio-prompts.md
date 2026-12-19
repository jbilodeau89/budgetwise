# Google AI Studio prompts: Household Budget Tracker, 2027 update

Paste these one at a time, in order. After each one, try the "Check after" items
on your phone before moving on. If something breaks, roll back to the previous
version in AI Studio and tell Claude what happened.

---

## Prompt 1: Remove the subscription

```
Remove the paid subscription system completely. This app is private and only for my family.

What to remove:
- The subscription plan screen (SubscriptionPlanScreen) and everything that leads to it.
- subscriptionService and every subscription check in App.tsx (the hasActiveSubscription and subscriptionLoading state and the listener on customers/{uid}/subscriptions).
- Stripe-related types in types.ts (StripePrice, StripeProduct, SubscriptionItem, UserSubscription) if nothing else uses them.
- The customers, products and prices sections of firestore.rules.

Who should get in after this change:
- The app owner (the existing APP_OWNER_EMAIL check), AND
- anyone whose uid is in the household's memberUids, AND
- anyone on the household's allowlist (allowedEmails).
Everyone else who signs in should still see the existing Access Denied screen. Do NOT open the app to any signed-in Google account.

Do not change: the household and invite system, the Join page, the budget data, the transactions, the categories, or how anything looks.
```

**Check after:** you can sign in and see your budget. Your wife can sign in on her phone and see the same budget. You never see a plan or payment screen.

---

## Prompt 2: Make it work for 2027 and every year after

```
Make the budget work cleanly for 2027 and every future year, not just 2026. Keep all existing 2026 data exactly as it is.

1. Year list: Instead of the hardcoded list [2025, 2026, 2027, 2028, 2029, 2030] in Header, show the years from 2026 through next year (the current year + 1), so in December you can open next year early. Default to the current year when the app opens.

2. Starting a new year: When a year is opened for the first time and has no saved months in Firestore, build its 12 months from the household's CURRENT categories (the ones saved in the Category Manager), not the hardcoded CATEGORIES list in initialBudget.ts. Each category's planned amount comes from its defaultPlanned, and actual starts empty. Save those 12 months to Firestore the first time, so the year is fixed from then on and later changes to defaults don't rewrite past months.

3. Seasonal categories: Add an optional "Active months" setting to each category in the Category Manager (a simple row of 12 month toggles, all on by default). When building a new year, months that are switched off get a planned amount of 0. Set "Oil/Propane Heating" to October through March.

4. Fix the year bugs:
   - resetDatabaseToDefaults currently always writes the 2026 data, even when another year is selected. Make it build defaults for the selected year instead (using steps 2 and 3), and only use the 2026 history when the selected year is 2026. Ask for confirmation before resetting, naming the year.
   - addTransaction falls back to the hardcoded CATEGORIES list when the cache is empty. Use the household's saved categories instead.
   - When adding a purchase, the year and month should come from the purchase's date, not from the year selected at the top of the screen. A purchase dated January 3, 2027 goes into January 2027.

5. The Historical Notes banner is about 2026 only. Show it only when 2026 is selected.

Do not change how the screens look in this step.
```

**Check after:** pick 2027 at the top. All 12 months exist, heating is $0 April–September, and your categories match the Category Manager. Add a test purchase dated in January 2027 and make sure it lands there, then delete it. Switch back to 2026 and confirm nothing changed.

---

## Prompt 3: Slim down the header and navigation for phones

```
Make the app feel lighter on a phone. Design for a phone screen first, then let it spread out on a computer.

Header:
- Keep only the app name, the year picker, and a small settings (gear) icon on one short row.
- Move the user email, sign-out button, the save-status text and the privacy badge into the Settings screen.
- Show a small, quiet "Saved" indicator only for a couple of seconds after a change, instead of always.

Navigation:
- On phones, replace the row of view buttons (Monthly, Annual, Insights, Transactions) with a bottom tab bar: Month, Year, Insights, Purchases. Use simple icons with short labels.
- On computers, keep the tabs at the top.

Add button:
- Replace the "+ Add Entry" button with one round floating "+" button in the bottom-right corner on every screen, just above the tab bar on phones. It opens the existing Add Purchase screen.

Do not change any numbers, data, or how budgets are calculated.
```

**Check after:** on your phone, the top bar is a single short row, the tabs are at the bottom, and the + button is always within thumb reach.

---

## Prompt 4: Make the Month screen quick to read

```
Redesign the Monthly view so it can be read on a phone without much scrolling. All the same information should still be available; most of it just starts folded away.

Top of the screen, in this order:
1. Month name with left and right arrows to change months (keep the existing month navigation; make it compact).
2. One large number: "Left to spend" for the month (total planned needs + wants minus total actual needs + wants). Show it in red if negative. Under it, one small line: "$X spent of $Y planned".
3. A slim progress bar for the month's spending.

Below that, a short "Needs attention" list: only the categories that are at 90% or more of their planned amount, sorted by most over. Each row shows name, actual / planned, and a thin bar. If none, show one quiet line: "Everything is on track."

Then three folded sections, one each for Income, Needs and Wants. Each folded section is one row showing the tier name and actual / planned. Tapping it opens the list of categories, with the planned and actual editing that exists today.

Move out of the Month screen:
- The three summary stat cards (Total Income, Total Expenses, Net Cash Flow): replace them with one small line under the progress bar: "Income $X · Net $Y".
- The per-tier mini dashboards and donut charts: move them to the Insights tab.
- The Bonus / Other Income split card: show it only in a month where Other Income / Bonus has an actual amount, and keep it folded by default.

Do not change any data, any calculations, or the Annual, Insights logic beyond adding the moved charts.
```

**Check after:** open the current month on your phone. Without scrolling you should see what's left, what needs attention, and the three folded sections. Tap Needs and edit a number to make sure editing still saves.

---

## Prompt 5: Make adding a purchase take two taps

```
Make the Add Purchase screen much faster on a phone. It should feel like: type the amount, tap a category, done.

Layout, top to bottom:
1. A large amount field that is focused when the screen opens, with the number keypad.
2. "Recent" category buttons: the 6 categories this household used most in the last 60 days, as big tappable chips. Tapping one selects it.
3. A "More categories" link that opens the existing searchable category list.
4. A "Details" row, folded by default, holding the date (defaults to today), the note, the Expense/Income toggle (defaults to Expense), and the "Who's adding this?" picker.
5. One full-width Save button at the bottom, within thumb reach.

Behavior:
- Remember who is adding on each device, so "Who's adding this?" is filled in automatically after the first time.
- After saving, show a short confirmation like "Added $38.50 to Groceries" with an Undo link for a few seconds, and close the screen.
- Keep all existing validation and the way purchases update the month's actual amount.

Do not change the Transactions list, categories, or data structure.
```

**Check after:** add a purchase in two taps (amount, category, Save). Check it shows up in Purchases and in that month's actual. Try Undo once.

---

## Before January 1

- Open 2027 and review each category's planned amount in the Category Manager.
- Update the placeholder categories (Daycare, Baby Day-to-Day) once you know the real amounts.
- Decide whether anything from 2026 should end, such as a loan that's paid off, or be added.
