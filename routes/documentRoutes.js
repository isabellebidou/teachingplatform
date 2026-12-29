import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import requireLogin from "../middlewares/requireLogin.js";
import requireAdminAccess from "../middlewares/requireAdminAccess.js";
import pdfUpload from "../config/pdfUpload.js";
import { uploadFile, deleteFile } from "../services/s3.js";

const parsePdfUpload = (req, res, next) => {
  pdfUpload.single("document")(req, res, (err) => {
    if (!err) return next();

    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "PDF must be 5 MB or smaller" });
    }

    console.error("PDF multipart parsing failed:", err.name);
    return res.status(400).json({ error: "Invalid document upload" });
  });
};

function safeDocumentTitle(originalname) {
  const basename = String(originalname || "")
    .replace(/\\/g, "/")
    .split("/")
    .pop()
    .replace(/[\x00-\x1f\x7f]/g, "")
    .trim()
    .slice(0, 200);

  return basename || "document.pdf";
}

function isPdf(file) {
  const contentType = file.mimetype?.split(";")[0].trim().toLowerCase();
  return (
    contentType === "application/pdf" &&
    file.buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  );
}

export default (app) => {
  const Document = mongoose.model("documents");

  app.post(
    "/api/pdf_document_upload",
    requireLogin,
    requireAdminAccess,
    parsePdfUpload,
    async (req, res) => {
      if (!req.file) {
        return res.status(400).json({ error: "No PDF file provided" });
      }

      if (!isPdf(req.file)) {
        return res.status(415).json({ error: "Upload must be a valid PDF file" });
      }

      const s3Key = `pdf/${req.user.id}/${randomUUID()}.pdf`;
      let uploadAttempted = false;
      let documentSaved = false;
      let status = 200;
      let responseBody;
      let failureStatus = 502;

      try {
        uploadAttempted = true;
        await uploadFile(req.file.buffer, s3Key, "application/pdf");

        failureStatus = 500;
        const document = await new Document({
          _user: req.user.id,
          dateSent: new Date(),
          path: s3Key,
          title: safeDocumentTitle(req.file.originalname),
        }).save();

        documentSaved = true;
        responseBody = document;
      } catch (err) {
        console.error("PDF upload failed:", err.name);
        status = failureStatus;
        responseBody = {
          error:
            failureStatus === 502
              ? "Document storage is unavailable"
              : "Could not save document",
        };
      } finally {
        if (uploadAttempted && !documentSaved) {
          try {
            await deleteFile(s3Key);
          } catch (err) {
            console.error("PDF S3 cleanup failed:", err.name, s3Key);
          }
        }
      }

      return res.status(status).send(responseBody);
    },
  );
};
