# CivicEye

An independent NCR civic reporting workspace with a React interface and FastAPI service. The initial database contains five fictional reports, clearly labelled **DEMO DATA**.

## Run locally

Use Python 3.11 or 3.12 and Node.js 20 or newer.

On Windows, this workspace provides folder-open tasks for the backend and frontend. VS Code asks before allowing automatic tasks; they run only after you trust the workspace and explicitly allow them. Otherwise, run `CivicEye: start backend` and `CivicEye: start frontend` from **Terminal > Run Task**. Then open http://localhost:5173; backend API documentation is at http://localhost:8000/docs. The backend task reuses only a server that reports the current retry version, refuses to silently use an older backend, and never overwrites `backend/.env`.

For the first setup only, create the Python environment and install dependencies from the project root:

```powershell
Set-Location backend
py -3.12 -m venv .venv312
.\.venv312\Scripts\python.exe -m pip install -r requirements.txt
```

Set up the frontend once:

```powershell
Set-Location frontend
npm install
```

Create `backend/.env` from `.env.example` only if it does not already exist, then add your Gemini API key there. Keep that key private. On macOS or Linux, create a Python environment with `python3 -m venv .venv`, activate it, install `backend/requirements.txt`, and run the backend and frontend commands manually.

## Configuration

The backend loads `backend/.env`. Set `GEMINI_API_KEY` and optionally `GEMINI_MODEL` to use Gemini image analysis, complaint drafting and aggregate summaries. The default model is `gemini-3.5-flash-lite`, a low-latency multimodal model. Transient Gemini server errors are retried up to three times with exponential backoff. Without a key, image analysis returns an explicitly labelled demo result and letters use a template; persistent Gemini failures return a labelled demo result with a diagnostic.

`DATABASE_URL` defaults to SQLite. SQLAlchemy models are separate from the API. A PostgreSQL connection URL and the matching SQLAlchemy driver can be used when migrating. The initial tables and sample records are created on startup. Schema migrations for existing databases are not included.

## Available flows

- Browse the home overview, searchable public register, issue details, status timelines, map and analytics. Statistics come from the database.
- Prepare a complaint with multiple photo previews, AI classification review, manual or browser location, authority selection and an editable letter.
- Copy or download the letter as PDF. Confirm the recipient and message to open the local email application. Opening an application does not confirm delivery. Photos must be attached separately.
- Visit the authority directory and follow official civic-service links. Source links and verification dates appear on each card. Contact addresses are labelled by their listed purpose and are not guaranteed complaint-submission addresses.
- Explore recurring areas using same-category spatial groups within one kilometre. At least two reports are required.

OpenStreetMap supplies map tiles and Nominatim location lookups. Location access requires browser permission and a supported secure context such as localhost. Manual location entry remains available if lookup fails.

## Deploy a public demo

The root `render.yaml` configures the FastAPI service on Render, and `netlify.toml` configures the Vite build and same-origin API proxy on Netlify. Deploy the Render Blueprint first, then replace the placeholder API host in `netlify.toml` with the deployed Render service URL before deploying or redeploying the Netlify site. The API uses SQLite by default; hosted local files may be reset, so this demo is not intended for persistent or sensitive reports. Set `GEMINI_API_KEY` in Render only if live Gemini features are wanted.

## Current scope

This build provides public demo monitoring and a complaint-drafting workflow. Citizen registration, login, saved personal complaint records, administrator updates and audit logs, and backend email delivery are not implemented. The app does not submit reports to government systems or claim that an email was delivered. Demo status history is fictional. Illustrations serve as report image placeholders.

The directory suggests a city authority and department. Citizens must confirm the responsible body, especially where jurisdiction overlaps. No municipal API integration is implied.

## Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

```powershell
cd frontend
npm run build
```

The API tests cover the seeded register, filters, statistics, directory, image fallback and letter generation. Live Gemini and external mapping services require network access and are not covered by these tests.

## Directory sources

- [Noida Authority website](https://noidaauthorityonline.in/en) and [National Green Tribunal filing](https://www.greentribunal.gov.in/sites/default/files/news_updates/Memo%20of%20Parties%20in%20OA%20No%2052%20of%202026%20News%20Item%20Titled%20Noida%20CEO%20Removed%20CM%20orders%20SIT%20probe%20into%20techie%E2%80%99s%20Drowning%20appearing%20in%20The%20Times%20of%20India%20dated%2020-01-2026.pdf)
- [Ghaziabad contact page](https://ghaziabadnagarnigam.in/contact-us.aspx) and [helpline](https://ghaziabadnagarnigam.in/helpline.aspx)
- [Delhi contact page](https://mcdonline.nic.in/portal/contactUs) and [feedback](https://mcdonline.nic.in/portal/feedback)
- [Gurugram office directory](https://mcg.gov.in/contact/office-contacts)
- [Greater Noida contact page](https://www.investgnida.in/Contact_Us.aspx) and [citizen services](https://investgnida.in/myGNIDAServices/CitizenServices/Citizen_Services.aspx)
