# Google Stitch UI/UX Prompts — RoomMate AI v2.0 (Shared-Rental Responsibility Tracker)

Use the prompts below **one screen at a time** in **Google Stitch (`stitch.withgoogle.com`)**.  
Every prompt enforces the **strict 3-color minimalist palette** (**Off-White `#F7F5F0` / `#FDFCF9`**, **Carbon Black `#111111`**, **Signal Orange `#FF5500`**) and **anti-clutter whitespace rules** (40% open breathing room, 32px card padding, max 3–4 data points per card).

---

## Screen 1: Sign In / Create Account (`AuthFlowView` — Stage 1)

```markdown
Design an ultra-clean, minimalist, spacious web login and signup screen for "RoomMate AI v2.0" (a shared-flat expense and chore tracker for Indian roommates) using ONLY 3 colors:
- Warm Off-White canvas (#F7F5F0) and crisp Alabaster card (#FDFCF9)
- Deep Carbon Black (#111111) for typography, primary borders, and active toggles
- International Signal Orange (#FF5500) for primary CTA buttons and key highlights

CRITICAL WHITESPACE RULES:
- Keep 45% of the screen as open Off-White (#F7F5F0) breathing room.
- Use a spacious 2-column centered layout (max-width 1040px, 48px gap).

SCREEN STRUCTURE:
1. Minimal Top Bar:
   - Left: Orange square icon (#FF5500) + "RoomMate AI" in bold black + "v2.0" monospace tag.
   - Right: Subtle status dot "FastAPI Online".

2. Left Column (Open Editorial Pitch on Off-White background, no card):
   - Small soft-orange pill (#FFF0E8): "Explainable AI • Shared Living Tracker".
   - Large bold headline: "Fair rent, bills & chores. Zero flatmate drama."
   - 1-sentence subtitle: "One transparent household record for Indian roommates — UPI settlements, fair chore rotation, and AI bill alerts."
   - 3 short checklist items with orange checkmarks:
     • "Create a flat & invite roommates with a 6-digit code"
     • "Settle tabs in fewest UPI transfers"
     • "Plain-language AI utility forecasts & spike alerts"

3. Right Column (Crisp #FDFCF9 Card with 1.5px #111111 border and subtle offset shadow 6px 6px 0px #111111, 32px padding):
   - Segmented Toggle at top: "Sign In" (Active: solid black #111111) | "Create Account".
   - Clean Form Inputs (Off-White #F7F5F0 fill):
     • "Email Address" (`aditya.12502927@lpu.in`)
     • "Password" (`••••••••`)
   - Primary Signal Orange (#FF5500) button: "Sign In to Household →".
   - Bottom divider + "1-Click Demo Sign-In" row with 5 small roommate chips: "Aditya", "Yuvraj", "Mohit", "Vaibhav", "Hiten".
```

---

## Screen 2: Create or Join Flat Onboarding (`AuthFlowView` — Stage 2)

```markdown
Using the exact same minimalist Off-White (#F7F5F0), Carbon Black (#111111), and Signal Orange (#FF5500) design system, design the "Create or Join a Flat" onboarding screen shown right after a user signs up.

SCREEN STRUCTURE (Centered, Single-Focus, Generous Whitespace):
1. Minimal Top Bar:
   - Left: Orange square icon + "RoomMate AI".
   - Right: "Signed in as Rohan Verma" + outlined "Sign Out" button.

2. Center Header:
   - Soft-orange pill (#FFF0E8): "STEP 2 OF 2 • HOUSEHOLD SETUP"
   - Large bold title: "Set up your shared flat"
   - Short subtitle: "Join an existing roommate group with an invite code, or create a new flat as the Household Organiser."

3. 2-Card Mode Selector (Side-by-side, 16px gap):
   - Left Card (Active, solid #111111 black with white text and orange key icon): "Join via Invite Code" — "Have a code from your flatmate?"
   - Right Card (Inactive, #FDFCF9 with 1px #111111/20 border): "Create a New Flat" — "Start a new household & invite others"

4. Main Form Card (#FDFCF9, 1.5px #111111 border, 4px 4px 0px #111111 shadow, 32px padding):
   - Input 1: "FLAT INVITE CODE" with large bold monospace input (`FLAT-402X`) and orange helper link "Use Demo Code: FLAT-402X".
   - Input 2: "YOUR ASSIGNED BEDROOM" (`Bedroom 2 • Balcony View`).
   - Full-width Signal Orange (#FF5500) CTA button: "Join Roommate Group →".
```

---

## Screen 3: Main Dashboard (`DashboardView`)

```markdown
Using the exact same minimalist Off-White (#F7F5F0), Carbon Black (#111111), and Signal Orange (#FF5500) design system with 40% open whitespace and 32px card padding, design the Main Dashboard screen.

CRITICAL ANTI-CLUTTER RULES:
- Show NO MORE than 3 data points inside any card.
- No top micro-banners or dense badge walls.

SCREEN STRUCTURE (4 CLEAN SECTIONS):
1. Minimal Top Navigation Bar (Height 64px, single row):
   - Left: Orange square icon (#FF5500) + "RoomMate AI".
   - Center: Clean horizontal tabs: "Dashboard" (Active: solid black #111111 pill), "Bills", "Expenses", "Chores", "AI Suite", "Eco Hub".
   - Right: "+ Log Expense" button in Signal Orange (#FF5500) and user avatar pill "Aditya • 145 pts".

2. Clean Greeting Row (Open text on Off-White background, no heavy box):
   - Left: Large heading "Namaste, Aditya" + subtitle "Shanti Niketan Residency Flat 402 • Invite Code: FLAT-402X".
   - Right: One outlined black button "Settle via UPI".

3. 3 Spacious KPI Cards (3 equal columns, 32px padding, 1.5px #111111 border):
   - Card 1: "YOUR NET BALANCE" -> "+₹1,420.00" + small orange pill "Owed to you".
   - Card 2: "MONTHLY FLAT SPEND" -> "₹38,450.00" + muted text "Nov 2026".
   - Card 3: "PENDING TASKS" -> "1 Bill • 2 Chores" + orange dot "Due this week".

4. Simple 2-Column Split Below (Left 60%, Right 40%, max 3 rows per card):
   - Left Card ("Quick UPI Settlements — Minimized Transfers"):
     • Row 1: "Yuvraj Singh owes you" -> "₹1,280.00" + orange "Settle" button.
     • Row 2: "Mohit Raj Gupta owes you" -> "₹140.00" + orange "Settle" button.
   - Right Card ("Upcoming Responsibilities"):
     • Row 1: "PSPCL Electricity Bill" — "₹970 share" (Due in 3 days)
     • Row 2: "Indane LPG Gas Refill" — "₹224 share" (Orange pill: Overdue)
     • Row 3: "Kitchen Platform Clean" — "+20 pts" (Checkbox)
```

---

## Screen 4: Rent & Utilities + Behaviour-Aware Reminders (`RentUtilitiesView`)

```markdown
Using the exact same minimalist Off-White (#F7F5F0), Carbon Black (#111111), and Signal Orange (#FF5500) design system with generous whitespace, design the "Rent & Utilities" screen.

SCREEN STRUCTURE (3 CLEAN SECTIONS):
1. Minimal Top Bar: Same single-row navigation with "Bills" active in solid black (#111111).

2. Master Lease & Fair-Share Rent Card (#FDFCF9, 1.5px #111111 border, 32px padding):
   - Header: "Monthly Flat Rent — ₹30,000.00" + muted subtitle "Shanti Niketan Residency • Law Gate, Phagwara".
   - Clean 5-column roommate chip row showing room % and ₹ share:
     • "Aditya (24%)" — "₹7,200"
     • "Yuvraj (20%)" — "₹6,000"
     • "Mohit (19%)" — "₹5,700"
     • "Vaibhav (19%)" — "₹5,700"
     • "Hiten (18%)" — "₹5,400"

3. 2-Column Split Below:
   - Left Card ("Behaviour-Aware Reminders"):
     • Shows 2 clean adaptive reminder rows:
       - "Yuvraj Singh • PSPCL Electricity" — Orange pill: "Adaptive Early Alert (5d before due)"
       - "Vaibhav Chandra • Indane LPG Gas" — Black pill: "On-Time Payer (2d before due)"
     • One Signal Orange button at bottom: "Dispatch Email Alerts".
   - Right Card ("Utility Bills"):
     • Filter pills: "All" | "Pending" | "Overdue" | "Paid".
     • 3 clean bill rows with status pill and "I Paid This" button:
       - "PSPCL Electricity" — "₹4,850" (Pending)
       - "Indane LPG Gas" — "₹1,120" (Orange: Overdue)
       - "JioFiber Broadband" — "₹1,178" (Black: Paid)
```

---

## Screen 5: Shared Expenses & Traceable Audit Log (`ExpensesView`)

```markdown
Using the exact same minimalist Off-White (#F7F5F0), Carbon Black (#111111), and Signal Orange (#FF5500) design system with generous whitespace, design the "Shared Expenses" screen.

SCREEN STRUCTURE (3 CLEAN ELEMENTS):
1. Minimal Top Bar: Single-row navigation with "Expenses" active in solid black (#111111).

2. Filter & Action Header Row:
   - Left: 4 simple pill filters: "All" (Active black), "Groceries", "Utilities", "Household".
   - Right: One Signal Orange (#FF5500) button "+ Add Expense" and one outlined black button "Change History (4)".

3. Clean, Spacious Expense Ledger Card (#FDFCF9 card, 1.5px #111111 border, 4 rows only, generous row padding):
   - Each row shows ONLY 4 clean columns:
     1. Item Title & Payer ("Reliance Smart Monthly Ration • Paid by Hiten")
     2. Split Rule Pill ("Equal Split" or "24% Room Weight")
     3. Your Share ("₹690.00")
     4. Total Amount ("₹3,450.00") + subtle Edit & Flag icons.
   - Include one subtle soft-orange (#FFF0E8) drawer/panel at the bottom labeled "Traceable Audit Log" showing 2 timestamped entries (`[CREATED]`, `[DISPUTED]`).
```

---

## Screen 6: Household Chores & Karma (`ChoresView`)

```markdown
Using the exact same minimalist Off-White (#F7F5F0), Carbon Black (#111111), and Signal Orange (#FF5500) design system with generous whitespace, design the "Chores & Karma" screen.

SCREEN STRUCTURE (3 CLEAN ELEMENTS):
1. Minimal Top Bar: Single-row navigation with "Chores" active in solid black (#111111).

2. Action & Karma Leaderboard Strip:
   - Top row: Title "Household Chores & Karma" + outlined black button "Fair Auto-Rotate" + orange button "+ Add Chore".
   - 5-column horizontal Karma Podium (#FDFCF9 cards):
     • "#1 Hiten — 150 pts" (Orange highlight border)
     • "#2 Aditya — 145 pts"
     • "#3 Vaibhav — 135 pts"
     • "#4 Yuvraj — 130 pts"
     • "#5 Mohit — 120 pts"

3. Clean 3-Card Chore Grid (32px padding):
   - Card 1: "Kitchen Platform & Gas Stove Clean" • Assignee: Yuvraj • "+20 pts" • Orange button: "Complete".
   - Card 2: "Wet/Dry Waste Municipal Van" • Assignee: Mohit • "+15 pts" • Outlined "Swap" icon.
   - Card 3: "Common Washroom Sanitization" • Assignee: Aditya • Black pill: "✓ Completed".
```

---

## Screen 7: AI Smart Living Suite (`AIInsightsView`)

```markdown
Using the exact same minimalist Off-White (#F7F5F0), Carbon Black (#111111), and Signal Orange (#FF5500) design system with 40% open whitespace and 32px card padding, design the "AI Smart Suite" screen.

SCREEN STRUCTURE (ONLY 3 CLEAN CARDS):
1. Minimal Top Bar: Same single-row navigation with "AI Suite" active in solid black (#111111) + 4 clean sub-tabs: "Forecaster & Anomalies" (Active), "Receipt OCR", "Fair-Rent", "Mediator".

2. Top Featured Card ("Next Month Utility Forecast"):
   - Left side: Large headline figure "₹5,750.00" with an orange pill "Stated Range: ₹5,330 – ₹6,170".
   - Right side: Minimalist 3-bar comparison chart (using only Black #111111 and Orange #FF5500 bars):
     • "Last Month": ₹4,850
     • "3-Mo Average": ₹4,540
     • "AI Forecast": ₹5,750
   - Bottom: One single-sentence plain-language note: "Projected +26% higher than your 3-month average due to November winter geyser usage."

3. Bottom 2-Column Split (2 equal spacious cards):
   - Left Card ("Isolation Forest Anomaly Alert"):
     • Soft orange surface (#FFF0E8) with a 1.5px #FF5500 border.
     • Headline: "PSPCL Electricity Spike (+37%)"
     • Two clean numbers: "Latest: ₹4,850" vs "Usual Avg: ₹3,532".
     • Single action button: "Review Bill".
   - Right Card ("AI Receipt OCR Scanner"):
     • Clean dashed dropzone: "Drop Reliance Smart or DMart receipt here".
     • One parsed preview row: "Reliance Smart Bazaar • ₹3,428.25 (₹685.65 / person)" + black button "Add Expense".
```

---

## Screen 8: Sustainability & SDG Eco Hub (`SustainabilityView`)

```markdown
Using the exact same minimalist Off-White (#F7F5F0), Carbon Black (#111111), and Signal Orange (#FF5500) design system with generous whitespace, design the "SDG Eco Hub" screen.

SCREEN STRUCTURE (3 CLEAN SECTIONS):
1. Minimal Top Bar: Single-row navigation with "Eco Hub" active in solid black (#111111).

2. Top AI Zero-Waste Chef Banner (Soft orange #FFF0E8 card with 1.5px #FF5500 border):
   - Left: "SDG 12 • ZERO-WASTE CHEF" -> "Cook Dhaba-Style Palak Paneer & Rotis Tonight" (Uses expiring Fresh Palak & Malai Paneer — Saves ~₹1,800/mo).
   - Right: Solid black button "Cook This Tonight".

3. 2-Column Split Below:
   - Left Card ("Shared Pantry Expiry Guard"):
     • 3 clean rows:
       - "Fresh Palak Bundle" — Orange pill: "1 day left" + "Consumed" button
       - "Amul Gold Milk (2L)" — Orange pill: "2 days left" + "Consumed" button
       - "Fresh Malai Paneer (400g)" — "3 days left" + "Consumed" button
   - Right Card ("Flat Resource Benchmarks — SDG 9 & 11"):
     • 3 clean black/orange progress bars:
       - "Electricity": `385 / 320 kWh` (+17% orange warning)
       - "Water Conservation": `3,800 / 4,200 L` (-8% under target)
       - "Recycling Diversion": `74%`
```
