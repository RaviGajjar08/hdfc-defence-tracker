# HDFC Defence Fund Tracker

A web dashboard to track the NAV, SIP investment and holdings of the HDFC Defence Fund. It runs locally on Node.js.

## Features

- Latest NAV and NAV history
- SIP investment tracking
- Fund holdings with share prices
- Fallback data sources when one source is unavailable or behind

## Tech Stack

- **Backend:** Node.js (built-in `http` module, no external packages)
- **Frontend:** HTML, CSS, JavaScript

## Getting Started

### Requirements

- Node.js 18 or later
- Internet connection (for market data)

### Run

```bash
npm start
```

Then open <http://localhost:3000>. On Windows you can also double-click `start.bat`.

To use a different port, set the `PORT` environment variable.

## Project Structure

```
├── server.js              # Local server
├── start.bat              # Windows launcher
├── package.json
└── src/
    ├── router.js          # Routes
    ├── page.js            # Builds the HTML page
    ├── config.js          # Stock list
    ├── data/
    │   ├── nav.js         # NAV data
    │   ├── prices.js      # Share prices
    │   └── disclosure.js  # Monthly portfolio
    ├── lib/
    │   └── http.js        # Shared helpers
    └── web/
        ├── page.html
        ├── styles.css
        └── app.client.js  # Browser code
```

## Data Sources

| Data | Source |
|---|---|
| NAV | MFAPI, AMFI |
| Share prices | Yahoo Finance, Groww, TradingView, NSE |
| Portfolio | HDFC Mutual Fund |

## Disclaimer

This is a personal project and is not affiliated with HDFC Mutual Fund. Data comes from third-party sources and may be delayed or incorrect. It is not investment advice.
