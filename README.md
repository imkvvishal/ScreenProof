# ScreenProof

Turn screenshots into searchable, editable records. ScreenProof uses OCR to extract useful details, lets you review and correct them, and keeps each record with its original image.

## Project Overview

Useful information often arrives as a screenshot: an event notice, a job posting, a travel detail, or a payment receipt. ScreenProof is a full-stack web application for organizing those images into a personal archive. It extracts text and selected fields, stores them with the source image, and provides search, verification, PDF export, and optional public sharing.

New records are private to their owner. A record can be shared publicly only after the owner verifies it and enables its share link.

## Problem Statement

Screenshots are convenient to save but difficult to organize and search. Dates, venues, deadlines, links, and contact details can become buried in a camera roll. Finding the right detail later often means opening images one by one and rereading them.

## Proposed Solution

ScreenProof turns an uploaded screenshot into a searchable record. The server preprocesses the image and runs English OCR, then extracts common information such as dates, times, venues, deadlines, links, contacts, and reference numbers. Users review the OCR output, correct fields, and verify the record before exporting or sharing it.

OCR is an aid, not a guarantee of accuracy. Users should compare the extracted details with the original screenshot before verification.

## Key Features

- **Accounts and authentication:** Register and sign in with an email and password. Passwords are hashed with bcryptjs; authenticated API requests use signed JWTs. Users can update their profile name.
- **Screenshot upload:** Upload PNG, JPEG, or WEBP images. The server checks the file type and image signature and enforces a configurable size limit (10 MB by default).
- **OCR and image preparation:** Sharp rotates, resizes, grayscales, normalizes, and sharpens the image before Tesseract.js recognizes English text. Low-confidence text can be retried with a sparse-text layout mode. A training-schedule extraction path is also implemented.
- **Structured, editable fields:** The OCR parser identifies a title, date, time, venue, deadline, links, contacts, and reference number when those patterns are present. Users can edit the title, category, and extracted fields while viewing the original OCR text.
- **Record categories:** College Notices, Events, Jobs, Payments, Travel, and General.
- **Search and filtering:** Search record titles and saved field values, or filter the archive by category.
- **Private records and evidence:** Record and screenshot endpoints require authentication and enforce owner checks. Uploaded images are stored on the server, not exposed as a public static directory.
- **Review and verification:** Users can save edits and explicitly verify a record. Re-running OCR clears verification and disables an existing public link so the new results can be reviewed.
- **Optional public sharing:** Create or disable a unique share link. Public record and image endpoints return content only when sharing is enabled and the record is verified. Anyone with an active link can view that record.
- **PDF export:** Download a PDF for a verified record.
- **Profile settings:** Update the account name and view the account email.

## Complete User Workflow

1. Register for an account or sign in.
2. Upload a PNG, JPEG, or WEBP screenshot. Optionally enter a title and choose a category.
3. The API validates the image and saves it in the configured private upload directory.
4. Sharp prepares the image, and Tesseract.js extracts English text. The OCR utility derives likely field values from that text.
5. ScreenProof stores the original screenshot, raw OCR text, record, and fields in MySQL.
6. Open the record, compare the extracted details with the source screenshot, and edit anything that needs correction.
7. Save and verify the record after review. Search the archive or filter it by category whenever needed.
8. Optionally export a verified record as a PDF, or enable a public share link. Disable sharing to revoke the link.
9. If OCR is re-run, review the new fields and verify again before sharing or exporting.

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Axios, Lucide React |
| Backend | Node.js, Express.js |
| Database | MySQL, `mysql2` |
| OCR and image processing | Tesseract.js, Sharp |
| Authentication | `bcryptjs`, `jsonwebtoken` |
| Upload handling | Multer |
| PDF generation | PDFKit |
| HTTP security and request handling | Helmet, CORS, `express-rate-limit` |
| Tests | Node.js built-in test runner (OCR field-structure tests) |

## Architecture

```text
Browser (React + Vite)
   │ Axios requests; JWT sent as Bearer authorization
   ▼
Express API (Node.js)
   ├── Auth middleware verifies JWTs
   ├── Upload middleware validates and stores image files
   ├── Sharp preprocesses images; Tesseract.js performs OCR
   ├── OCR utility extracts editable fields
   ├── PDFKit creates verified-record PDFs
   ▼
MySQL
   ├── users
   ├── screenshots (metadata and OCR text)
   ├── records
   └── record_fields

Private image files are stored under UPLOAD_DIR and served through
owner-checked or verified-public API routes.
```

The client has public landing, login, registration, and shared-record pages, plus authenticated dashboard, upload, record-editing, and settings pages. The Express API owns authentication, validation, database access, OCR processing, sharing, and PDF generation. MySQL schema creation is defined in `server/schema.sql`.

## Project Folder Structure

The source layout below reflects this project. `node_modules`, build output, uploads, and local environment files are local/runtime content and should not be committed.

```text
screenproof/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       ├── main.jsx
│       └── style.css
└── server/
    ├── .env.example
    ├── schema.sql
    ├── package.json
    ├── package-lock.json
    ├── eng.traineddata          # local English OCR data/cache; see OCR deployment note
    ├── uploads/                 # runtime user uploads; keep private and out of Git
    ├── src/
    │   ├── index.js
    │   ├── config/db.js
    │   ├── middleware/auth.js
    │   ├── middleware/upload.js
    │   └── utils/ocr.js
    └── test/ocr.test.js
```

This workspace also has installed dependencies and a generated `client/dist` build; those are recreated locally and are excluded by `.gitignore`.

## Prerequisites

- Node.js 20 or newer and npm
- MySQL 8.0 or a compatible MySQL server
- The MySQL command-line client (`mysql`) available in PowerShell
- Internet access for the first OCR run if the English Tesseract model is not already cached locally

## Installation and Setup

Open PowerShell in the project root. Install the root, server, and client dependencies:

```powershell
npm.cmd install
npm.cmd --prefix server install
npm.cmd --prefix client install
```

Create the server environment file from the safe template if it does not already exist:

```powershell
if (!(Test-Path .\server\.env)) { Copy-Item .\server\.env.example .\server\.env }
```

Edit `server/.env` with your local MySQL settings and a unique JWT secret of at least 32 characters. Generate a suitable random secret in PowerShell with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Keep the generated value private and put it only in your local `server/.env` file. Do not commit `.env` files.

## Environment Configuration

The backend loads `server/.env` when run through the provided server npm script. The root `.env.example` and `server/.env.example` are templates; neither should contain real credentials.

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Express API port | `4000` |
| `CLIENT_URL` | Allowed browser origin and origin used for share URLs | `http://localhost:5173` |
| `JWT_SECRET` | Required signing secret; at least 32 characters | No default |
| `JWT_EXPIRES_IN` | Session JWT lifetime | `7d` |
| `DB_HOST` | MySQL server host | `localhost` |
| `DB_PORT` | MySQL server port | `3306` |
| `DB_USER` | MySQL account name | Must match your local MySQL account |
| `DB_PASSWORD` | MySQL account password | Empty unless your MySQL account requires one |
| `DB_NAME` | Database used by the server; set this to match the schema | Set to `screenproof` |
| `MAX_UPLOAD_MB` | Maximum image upload size in megabytes | `10` |
| `UPLOAD_DIR` | Private image storage directory, relative to the server working directory unless absolute | `uploads` |
| `VITE_API_URL` | Optional frontend API base URL | `http://localhost:4000/api` |

Example configuration values below are placeholders only. Replace them in your local environment file; never put working credentials in this README:

```dotenv
PORT=4000
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace_with_a_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=screenproof
MAX_UPLOAD_MB=10
UPLOAD_DIR=uploads
```

For a non-default API address, set `VITE_API_URL` in the Vite client environment (for example, `client/.env`). The frontend falls back to `http://localhost:4000/api` when it is unset.

## Database Configuration

The schema creates the `screenproof` database and the following tables:

| Table | Stored information |
| --- | --- |
| `users` | Account name, email, bcrypt password hash, and timestamps. |
| `screenshots` | Owner, original and stored file names, MIME type, file size, OCR text, and creation time. |
| `records` | Owner, screenshot reference, title, category, verification status, public-sharing status/token, and timestamps. |
| `record_fields` | Editable field keys and values associated with a record. |

From the project root, apply the schema with the MySQL command-line client. Replace `YOUR_MYSQL_USERNAME` with your MySQL account name; MySQL prompts for its password:

```powershell
Get-Content .\server\schema.sql | mysql -u YOUR_MYSQL_USERNAME -p
```

The SQL schema defines foreign keys and indexes for record ownership, category, share state, and field lookup. The database account configured in `server/.env` must be allowed to connect to MySQL and use the `screenproof` database.

## How to Run the Project

Make sure MySQL is running, the schema is applied, and `server/.env` is configured. From the project root, start both apps:

```powershell
npm.cmd run dev
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The API listens at [http://localhost:4000](http://localhost:4000) by default. The health endpoint is `GET http://localhost:4000/api/health` and checks database connectivity as well as API availability.

To run the apps in separate PowerShell terminals, use these commands from the project root:

```powershell
npm.cmd run dev:server
```

```powershell
npm.cmd run dev:client
```

The server also has a production start script. From the project root:

```powershell
npm.cmd --prefix server start
```

To build the frontend or run the available tests:

```powershell
npm.cmd run build
npm.cmd test
```

The current automated tests cover OCR field structuring. A database-backed end-to-end integration suite is not included.

### OCR Data and Deployment

The OCR code calls `createWorker('eng')` without a custom `langPath` or `cachePath`. Tesseract.js checks its default local cache for `eng.traineddata`; if the language data is absent, it downloads the English model from its configured CDN and caches it in the process working directory. In the supplied server run commands, that working directory is the `server` package directory. The current `server/eng.traineddata` is therefore a usable local cache/model file and is deliberately **not ignored** by `.gitignore`.

For deployment, either include a compatible English model at the runtime cache location, or allow outbound network access on the first OCR run and ensure the runtime can write its cache. Ephemeral deployments may download the model again after restarts. If the model is excluded or not provided and the deployment cannot reach the model CDN, OCR initialization may fail. The model file is about 5 MB in this workspace; decide whether to include it in a public repository based on repository size and the deployment’s offline/network requirements.

## API Documentation

Authenticated endpoints require the header `Authorization: Bearer <JWT>`. Record endpoints operate only on records owned by the authenticated user. Public endpoints are limited to records with sharing enabled and verification complete.

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Check API and database connectivity. |
| `POST` | `/api/auth/register` | No | Create an account and return a session token. |
| `POST` | `/api/auth/login` | No | Authenticate and return a session token. |
| `GET` | `/api/auth/me` | Yes | Get the current user profile. |
| `PATCH` | `/api/auth/me` | Yes | Update the current user's name. |
| `GET` | `/api/records?q=&category=` | Yes | List records; optionally search with `q` and filter with `category`. |
| `POST` | `/api/records` | Yes | Upload and process an image. Multipart form field: `image`; optional fields include `title` and `category`. |
| `GET` | `/api/records/:id` | Yes | Get a record, OCR text, and editable fields. |
| `PUT` | `/api/records/:id` | Yes | Update the record title, category, fields, and verification state. |
| `DELETE` | `/api/records/:id` | Yes | Delete an owned record and its uploaded image. |
| `GET` | `/api/records/:id/image` | Yes | Retrieve an owned record's source screenshot. |
| `POST` | `/api/records/:id/reprocess` | Yes | Run OCR again; clears verification and public sharing. |
| `POST` | `/api/records/:id/share` | Yes | Enable or disable public sharing. Enabling requires a verified record. |
| `GET` | `/api/records/:id/pdf` | Yes | Download a PDF for a verified record. |
| `GET` | `/api/public/:token` | No | Retrieve an enabled, verified shared record. |
| `GET` | `/api/public/:token/image` | No | Retrieve the screenshot attached to an enabled, verified shared record. |

## Screenshots

Add screenshots under `docs/screenshots/` and replace these placeholders when the images are ready:

| Screen | Placeholder |
| --- | --- |
| Landing page | `![ScreenProof landing page](docs/screenshots/landing.png)` |
| Dashboard | `![ScreenProof dashboard](docs/screenshots/dashboard.png)` |
| Record review | `![ScreenProof record review](docs/screenshots/record-review.png)` |
| Public shared record | `![ScreenProof public shared record](docs/screenshots/public-record.png)` |

## Security Considerations

- Keep `server/.env` and all other environment files private. Use a unique random `JWT_SECRET` of at least 32 characters and protect database credentials.
- The frontend stores the JWT in browser `localStorage` and sends it as a Bearer token. Production deployments should use HTTPS and protect against cross-site scripting.
- Passwords are hashed with bcryptjs. JWTs are checked by authentication middleware. Authentication routes are rate-limited.
- Helmet, configured CORS, image size/type checks, image signature checks, and prepared SQL queries are used by the server.
- Private record and image queries include the authenticated owner. Public share links expose only verified records with sharing enabled; anyone who has an active link can access that shared record and screenshot.
- Uploaded evidence is stored on disk under `UPLOAD_DIR`. Keep that directory private, writable only as needed by the application, and protected by an appropriate backup and retention policy.
- Review OCR output against the source screenshot before verification; OCR can misread content.
- The included local `.env` file is ignored by the proposed Git rules, but ignore rules do not remove files already tracked in a Git repository. Check tracked files and rotate any credential that has been exposed before publishing.

## Future Improvements

The following are ideas for future work and are **not implemented features** in the current project:

- Email verification and password reset
- Account deletion and user data export
- Additional OCR languages and configurable OCR language selection
- Pagination for large archives
- Automated integration tests for MySQL-backed API flows
- Database migration tooling and a documented production deployment configuration

## Author and License

No author attribution or license file was present in the inspected project. Add accurate author information and select a license before publishing if you want to provide them. No author or license details are invented here.
