import { useState } from "react";
import axios from "axios";

function UploadPdfDocument() {
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [visibility, setVisibility] = useState("hidden");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleDocument = (event) => {
    setSelectedDocument(event.target.files?.[0] || null);
    setUploadError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedDocument || uploading) return;

    const formData = new FormData();
    formData.append("document", selectedDocument);
    setUploading(true);
    setUploadError("");

    try {
      await axios.post("/api/pdf_document_upload", formData);
      setSelectedDocument(null);
      handleClose();
    } catch (error) {
      setUploadError(error.response?.data?.error || "Could not upload the PDF.");
    } finally {
      setUploading(false);
    }
  };

  const toggleVisibility = () => {
    setVisibility((current) => (current === "visible" ? "hidden" : "visible"));
    const toggleUploadDiv = window.document.getElementById("toggleRightUploadDiv");
    if (toggleUploadDiv) {
      toggleUploadDiv.style.visibility =
        toggleUploadDiv.style.visibility === "visible" ? "hidden" : "visible";
    }
  };

  const handleClose = () => {
    setVisibility("hidden");
    const toggleUploadDiv = window.document.getElementById("toggleRightUploadDiv");
    if (toggleUploadDiv) toggleUploadDiv.style.visibility = "visible";
  };

  return (
    <>
      <div className="StarRating" style={{ visibility }}>
        <div className="popup">
          <div className="content">
            <div className="product" />
            <div>
              <button
                type="button"
                style={{ visibility }}
                className="closePopupWindow"
                onClick={handleClose}
                aria-label="Close upload"
              >
                x
              </button>
              <h1>Upload document</h1>
              <input
                type="file"
                name="document"
                id="document"
                accept="application/pdf,.pdf"
                onChange={handleDocument}
              />
              {uploadError && <p role="alert">{uploadError}</p>}
            </div>
            <button
              id="reviewbutton"
              type="button"
              className={!selectedDocument ? "disabled" : ""}
              onClick={handleSubmit}
              disabled={!selectedDocument || uploading}
            >
              {uploading ? "Uploading..." : "Submit"}
            </button>
          </div>
        </div>
      </div>
      <button
        id="toggleRightUploadDiv"
        type="button"
        className="actionupload"
        onClick={toggleVisibility}
      >
        Upload document
      </button>
    </>
  );
}

export default UploadPdfDocument;
