# PDF documents

Admin-only upload of a PDF to private S3 storage, with a database record. There is no way to list or download documents yet.

## Behaviour

- `/documents` (admin only) shows an "Upload document" popup.
- One file per request, field `document`, 5 MB maximum.
- Accepted only if the MIME type is `application/pdf` and the content starts with `%PDF-`.
- S3 key is generated: `pdf/<uploader id>/<uuid>.pdf`. The original name is sanitised and kept only as `title`.
- If the upload or the database save fails, the S3 object is deleted (best effort).
- The record belongs to the uploading admin; there is no way to assign it to a student.

## Code

- `routes/documentRoutes.js`, `config/pdfUpload.js`, `services/s3.js`, `models/Document.js`
- Client: `components/UserDocuments.js`, `components/UploadPdfDocument.js`

## API

| Method and path | Access |
|---|---|
| POST `/api/pdf_document_upload` (multipart) | admin, CSRF token ([auth.md](auth.md)) |

Responses: 200 document record; 400 no file or bad multipart; 413 too large; 415 not a PDF; 502 storage failure; 500 save failure.

## Data

`documents`: `_user`, `dateSent`, `path` (S3 key), `title`.

## Tests

`test/security/s6-document-upload.test.js` (access, validation, cleanup). `s4-pdf-download.test.js` asserts no route signs a caller-supplied storage path: keep that true if adding downloads (look up the record by id, check ownership, then sign).

## Known gaps

- No list, download or delete endpoints or UI.
- `User.numberOfDocuments` is never incremented, so the admin user list shows 0 for new uploads.
- No success message after upload; the popup just closes.
- UI text is hardcoded English; `client/src/locales/en/document.json` is not loaded.
