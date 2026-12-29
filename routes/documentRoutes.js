import mongoose from "mongoose";
import requireLogin from "../middlewares/requireLogin.js";
import requireAdminAccess from "../middlewares/requireAdminAccess.js";
import { uploadFile } from "../services/s3.js";
import upload from "../config/audioUpload.js";
import { log } from "../services/utils.js";

// PDF upload is unfinished: to be completed later.
export default (app) => {
  const Document = mongoose.model("documents");

  app.post("/api/pdf_document_upload", requireLogin, requireAdminAccess, upload.single("document"), async (req, res) => {
    log(req.file.originalname + " from api/pdf_document_upload");

    const pdfPath = "pdf/" + req.user.id + "/" + req.file.originalname;
    await uploadFile(req.file.buffer, pdfPath, req.file.mimetype);

    const document = await new Document({
      _user: req.user.id,
      dateSent: Date.now(),
      path: pdfPath,
      title: req.file.originalname,
    }).save();
    res.send(document);
  });
};
