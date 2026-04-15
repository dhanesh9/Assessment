# AuthScan

## Assessment Submission

This repository is my submission for the AI Engineer position.

**AuthScan** is a web tool that scans any provided URL and detects authentication-related UI components (for example password fields, login forms, and auth containers). The application is designed so all scraping is performed on the server side.

## Objective

Built a production-style app that:

- Accepts a website URL from the user
- Fetches HTML server-side (to avoid client-side CORS issues)
- Parses the document and detects authentication components
- Displays a clear scan result with snippets and selectors
- Handles blocked/JS-rendered pages as well

## Tech Stack

- Next.js 14 (App Router)
- JavaScript (`.js` / `.jsx`)
- Tailwind CSS
- Axios
- Cheerio
- Vercel (deployment)

## Project Structure

- `app/page.jsx` - Frontend scanner UI
- `app/api/scrape/route.js` - Server-side scraping and detection API
- `lib/scrapeAuth.js` - Auth component detection helpers
- `vercel.json` - Function timeout configuration

## How It Works

1. User enters a URL in the frontend and clicks **Scan**.
2. Frontend sends `POST /api/scrape` with `{ url }`.
3. API validates the URL.
4. API requests page content through ScrapingBee using server-side Axios.
5. HTML is parsed with Cheerio.
6. Detection logic checks for:
   - `input[type="password"]`
   - Login/auth-related forms
   - Login/auth containers via selector heuristics
7. API returns a structured JSON result:
   - success/error
   - scanned URL
   - page title
   - detected components
   - summary + timestamp

## Architecture Diagram

```
┌───────────────┐       POST /api/scrape       ┌────────────────────┐
│ Browser (UI)  │ ───────────────────────────► │ Next.js API Route  │
│ app/page.jsx  │ ◄─────────────────────────── │ app/api/scrape     │
└───────────────┘         JSON response        └─────────┬──────────┘
                                                         │
                                                         │ Axios request
                                                         ▼
                                                ┌────────────────────┐
                                                │ ScrapingBee API    │
                                                └─────────┬──────────┘
                                                          │
                                                          ▼
                                                ┌────────────────────┐
                                                │ Target Website HTML│
                                                └────────────────────┘
```

## Setup Instructions

### Prerequisites

- Node.js 18+ (recommended)
- npm
- ScrapingBee API key

### Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env.local` file:

```bash
SCRAPINGBEE_API_KEY=your_scrapingbee_api_key

```

3. Run the app:

```bash
npm run dev
```

4. Open:

- `http://localhost:3000`

### Production Build Check

```bash
npm run build
npm start
```

## Demo URLs and Expected Behavior

| Site            | URL                                      
|-----------------|------------------------------------------
| GitHub          | `https://github.com/login`               
| Reddit          | `https://www.reddit.com/login`           
| Stack Overflow  | `https://stackoverflow.com/users/login`  
| Hacker News     | `https://news.ycombinator.com/login`     
| Yahoo           | `https://login.yahoo.com`                

Note: Reddit (JS-rendered) and Stack Overflow (bot-protected) results are expected and confirm correct error-handling behavior.

## Known Limitations

- Some websites render login UIs only after client-side JavaScript hydration, so static/server-fetched HTML may not contain form markup.
- Some websites block automated traffic with 401/403 responses.
- Heuristic detection may produce occasional false positives/negatives depending on site markup.

## Deployment

- Platform: Vercel
- API function timeout configured in `vercel.json` (`maxDuration: 60`)
- Live URL: `https://authscan.vercel.app`

## Notes for Reviewer

- This app intentionally keeps scraping logic on the server.
- API keys are managed with environment variables and are never intended to be shown in the UI.
- The scanner returns both machine-friendly fields and human-readable snippets for quick inspection.
