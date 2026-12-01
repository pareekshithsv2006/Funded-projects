# Ramaiah IQAC Funded Research Projects Auto-Fill Portal

A web application that extracts structured metadata from research grant sanction letters (PDFs) and auto-fills the **M S Ramaiah Institute of Technology (RIT) IQAC Funded Research Projects** submission form. It shows the source PDF beside the form so the user can verify every value before saving.

Built for the course **Artificial Intelligence and Machine Learning (24CS52)**, Department of Computer Science and Engineering, RIT Bengaluru.

**Team:** Raghav H Rao (1MS24CS138), Pareekshith S V (1MS24CS120), Sathvik V (1MS24CS162)
**Guide:** Dr. S. Rajarajeswari, Associate Professor

---

## Features

- Drag-and-drop or file-picker upload of sanction letters (PDF, up to 30 MB)
- Four one-click sample documents in the navbar for instant demos
- Side-by-side PDF preview (PDF.js) with page navigation and zoom
- Rule-based extraction of: Principal Investigator, Co-PI, department, sanction year, project details, sanctioning authority and amount
- Indian currency formatting (e.g. `15,50,000`) and handling of initial-style names (e.g. `Dr. S. S. Sannakki`)
- Smart form mapping, with green highlight on autofilled fields and per-field confidence pills
- Save records to a JSON store, view or delete them, and export all as CSV

## How it works

1. **Stage 1: Fingerprinting.** SHA-256 hash, header hash, size and filename are checked against a `KNOWN_DOCUMENTS` table (currently `jgr.pdf`, a scanned bilingual VGST order).
2. **Stage 2: Digital PDF parsing.** `pdf-parse` extracts text. If it is longer than 50 characters, seven rule-based parsers run (authority, amount, year, PI, Co-PI, title, department).
3. **Stage 3: Scanned fallback.** Otherwise, safe defaults are returned with low confidence (40–50%) so the user completes the fields manually.

## Tech stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js (CommonJS) |
| Server | Express `^5.2.1`, CORS, Multer (memory storage) |
| PDF text | `pdf-parse` `^2.4.5` |
| Frontend | HTML5, CSS3, vanilla JavaScript, PDF.js `3.11.174` (CDN), FontAwesome 6.5.1 |
| Storage | Flat file `submitted_projects.json` |

## Project structure

```
server.js               Express server, REST API, JSON store, CSV export
extractor.js            Fingerprinting and rule-based extraction engine
generate_samples.js     Generates synthetic sample PDFs (aiml_grant.pdf, dsa_grant.pdf)
submitted_projects.json Saved project records
package.json
public/
  index.html            Split-screen portal UI
  app.js                Client controller (upload, PDF.js, auto-fill, records)
  style.css             Styling (RIT maroon #80142B, navy #12284C)
  assets/               Logo and images
```

## Getting started

**Prerequisites:** [Node.js](https://nodejs.org/) (LTS recommended) and npm.

```bash
git clone https://github.com/pareekshithsv2006/Funded-projects.git
cd Funded-projects
npm install
node server.js
```

Open **http://localhost:3000**. Set the `PORT` environment variable to use a different port.

> `package.json` currently lists `"main": "index.js"`, but the entry point is `server.js`. Run it with `node server.js`.

To regenerate the synthetic sample PDFs:

```bash
node generate_samples.js
```

## Sample documents

| File | Agency | Amount |
| --- | --- | --- |
| `M S Ramaiah Institute of Technology Mail - CySecK RDP.pdf` | CySecK | ₹60,000 |
| `aiml_grant.pdf` (synthetic) | AICTE RPS | ₹15,50,000 |
| `dsa_grant.pdf` (synthetic) | SERB CRG | ₹12,00,000 |
| `jgr.pdf` (scanned, bilingual) | VGST / KSTePS CISEE | ₹20,00,000 |

## API reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/sample-files/:name` | Stream a sample PDF for preview |
| POST | `/api/extract` | Upload a PDF (`file` field) and get extracted fields |
| GET | `/api/sample-extract/:type` | Extract from a built-in sample (`cyseck`, `vgst`, `aiml`, `dsa`) |
| GET | `/api/projects` | List saved records |
| POST | `/api/projects` | Save a record (requires `piName`, `department`, `projectDetails`) |
| DELETE | `/api/projects/:id` | Delete a record |
| GET | `/api/projects/export/csv` | Download `IQAC_Funded_Projects.csv` |

## Limitations

- **No live OCR.** `tesseract.js` is declared in `package.json` but not yet used. Scanned PDFs work only through the known-document lookup (`jgr.pdf`); other scanned files return low-confidence defaults.
- **No measured accuracy.** Extraction has been exercised on four samples only; there is no labelled evaluation set yet.
- **Rule-based.** New agencies or letter formats may need new rules.
- **Prototype storage and security.** A flat JSON file with no authentication or concurrency control. Do not deploy publicly with real data as is.
- No automated tests are configured.

## Roadmap

- Integrate Tesseract OCR (English + Kannada) with PDF-to-image rasterisation
- Build a labelled corpus and evaluate field-level accuracy
- Add an NER or LLM-based extractor for unstructured letters
- Move to a database (SQLite, PostgreSQL or MongoDB), archive uploaded PDFs, add authentication
- Add automated tests

## Git tip

Do not commit installers or large binaries (GitHub rejects files over 100 MB). Keep a `.gitignore` containing at least:

```
node_modules/
*.exe
```

## License

Academic project. Add a license of your choice (for example MIT) before making the repository public.
