import multer from "multer";

export const MAX_PDF_SIZE = 5 * 1024 * 1024;

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_SIZE,
    files: 1,
  },
});

export default pdfUpload;
