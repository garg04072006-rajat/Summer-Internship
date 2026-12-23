# KhataX — Personal Finance Manager

A lightweight, multi-page personal finance and expense management web application built with **HTML**, **CSS**, **Vanilla JavaScript**, and **Chart.js**. All data is persisted locally in the browser using `localStorage`.

## Features

- **Dashboard (`index.html`)**
  - Summary cards for **Total Income**, **Total Expenses**, and **Available Balance** (in `₹`).
  - **Recent Transactions** preview (latest 4 entries).
  - **Expense Overview** doughnut chart powered by Chart.js.
  - **Quick Actions** to add a transaction or view analytics.

- **Transactions (`transactions.html`)**
  - Full transaction table showing Title, Category, Friend, Date, Type (`Credit` / `Debit`), and Amount.
  - Live **Search** by title or friend name, plus **Type** and **Friend** filters.
  - **Edit** (opens `add.html?edit=<id>`) and **Delete** actions per transaction.

- **Add / Edit Transaction (`add.html`)**
  - Create or update income (`Credit`) and expense (`Debit`) entries.
  - Supports categories: `Food`, `Shopping`, `Travel`, `Education`, `Salary`, `Entertainment`, `Bills`, `Other`.
  - Assign transactions to `Self (Personal)` or any added friend.

- **Friends (`friends.html`)**
  - Add and remove friends.
  - Tracks per-friend **Debit**, **Credit**, and **Net Balance** (`To Receive`, `To Pay`, or `Settled`).
  - **View** button opens `transactions.html` pre-filtered for that friend (`transactions.html?friend=<name>`).

- **Analytics (`analytics.html`)**
  - Summary cards for **Total Income**, **Total Expenses**, and **Savings**.
  - **Income vs Expenses** bar chart and **Category-wise Expenses** pie chart.

- **Budget & Reports (`budget.html`)**
  - Set and track a **Monthly Budget** with **Amount Spent**, **Remaining**, and a **Budget Usage** progress bar.
  - Export all transactions as a CSV file (`FinTrack_Report.csv`).

---

## Project Structure

```text
Expense/
├── index.html          # Dashboard page
├── transactions.html   # All transactions & filters page
├── add.html            # Add / Edit transaction form page
├── friends.html        # Friends management & balances page
├── analytics.html      # Charts & financial analytics page
├── budget.html         # Monthly budget & CSV export page
├── style.css           # Shared responsive styling (source)
├── style.min.css       # Minified stylesheet loaded by pages
├── script.js           # Shared application logic (source)
├── script.min.js       # Minified & deferred JS with lazy chart loading
└── README.md           # Project documentation
```

---

## Tech Stack

- **HTML5** — Multi-page structure
- **CSS3** — Custom responsive layout (sidebar navigation + mobile view)
- **JavaScript (ES6)** — DOM manipulation, URL query routing (`?edit=`, `?friend=`), CSV export, `localStorage` persistence
- **Chart.js** — Doughnut, Bar, and Pie charts via CDN (`https://cdn.jsdelivr.net/npm/chart.js`)

---

## Getting Started

1. Download or clone the project folder.
2. Open `index.html` directly in any modern web browser (or run with a static server such as VS Code **Live Server**).
3. Start adding friends, transactions, and your monthly budget.

> **Notes:**
> - An internet connection is required for **Chart.js** (lazy-loaded from jsDelivr CDN via `IntersectionObserver`) to render charts on the Dashboard and Analytics pages.
> - Performance optimizations: minified CSS/JS (`style.min.css`, `script.min.js`), `defer` script loading, fewer HTTP requests (no render-blocking chart script on non-chart pages), `DocumentFragment` batch DOM updates, and cross-browser/mobile compatibility (Chrome, Firefox, Safari, Mobile).
> - Data is stored in your browser's `localStorage` (`transactions`, `friends`, `budget`), so clearing site data will reset saved records.