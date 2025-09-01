// components/FileUpload.jsx
import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  File,
  X,
  Check,
  UploadCloud,
  FileText,
  Music,
  Video,
  FileImage,
  Folder,
} from "lucide-react";
import toast from "react-hot-toast";
import { API_BASE } from "../config";

const FileUpload = ({ onFileSelect, selectedSource, typeOfData }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileType, setFileType] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedUuid, setUploadedUuid] = useState(null);
  const fileInputRef = useRef(null);

  const acceptedFileTypes = {
    image: ["image/jpeg", "image/png", "image/gif", "image/svg+xml", "image/webp"],
    audio: ["audio/mpeg", "audio/wav", "audio/ogg"],
    video: ["video/mp4", "video/webm", "video/ogg"],
    pdf: ["application/pdf"],
    csv: ["text/csv", "application/vnd.ms-excel"],
    excel: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    ndjson: ["application/x-ndjson"],
    word: [
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  };

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const getFileTypeCategory = (type, name) => {
    // Try matching by mime type first
    const matchByMime = Object.keys(acceptedFileTypes).find((cat) =>
      acceptedFileTypes[cat].includes(type)
    );
    if (matchByMime) return matchByMime;

    // Fallback: check extension
    const ext = name?.split(".").pop()?.toLowerCase();
    if (!ext) return null;
    if (ext === "ndjson") return "ndjson";
    if (ext === "doc" || ext === "docx") return "word";
    if (ext === "xls" || ext === "xlsx") return "excel";
    if (ext === "csv") return "csv";
    if (ext === "pdf") return "pdf";
    if (["jpg", "jpeg", "png", "gif", "svg", "webp"].includes(ext)) return "image";
    if (["mp3", "wav", "ogg"].includes(ext)) return "audio";
    if (["mp4", "webm", "ogv", "ogg"].includes(ext)) return "video";
    return null;
  };

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      const file = e.dataTransfer.files?.[0];
      if (!file) return;

      const type = getFileTypeCategory(file.type, file.name);
      if (!type) {
        toast.error("Unsupported file type");
        return;
      }

      setSelectedFile(file);
      setFileType(type);
      onFileSelect([file]);

      if (type === "image" || type === "video") {
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        setPreviewUrl(null);
      }
    },
    [onFileSelect]
  );

  const handleFileSelect = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const type = getFileTypeCategory(file.type, file.name);
      if (!type) {
        toast.error("Unsupported file type");
        return;
      }

      setSelectedFile(file);
      setFileType(type);
      onFileSelect([file]);

      if (type === "image" || type === "video") {
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        setPreviewUrl(null);
      }
    },
    [onFileSelect]
  );

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadProgress(0);

    // 1) Ensure source is a name (backend ETL expects it)
    let sourceToSend =
      selectedSource !== undefined && selectedSource !== null
        ? String(selectedSource)
        : "unknown";

    if (/^\d+$/.test(sourceToSend)) {
      try {
        const resp = await fetch(`${API_BASE}/source/name/${sourceToSend}`);
        if (resp.ok) {
          const data = await resp.json();
          sourceToSend = data?.name || sourceToSend;
        }
      } catch (e) {
        console.warn("Could not resolve source name from id, using id.", e);
      }
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    const typeOfDataToSend = typeOfData || fileType || "unknown";

    let progressInterval;
    try {
      progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      const isDocument = ["pdf", "excel", "word"].includes(fileType);

      let endpoint = isDocument
        ? `${API_BASE}/upload-document`
        : `${API_BASE}/upload/detect`;

      if (isDocument) {
        formData.append("type_of_data", typeOfDataToSend);
      } else {
        formData.append("source", sourceToSend); // name like "ais"
        formData.append("type_of_data", typeOfDataToSend);
      }

      const res = await fetch(endpoint, { method: "POST", body: formData });

      clearInterval(progressInterval);

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(errText || "Upload failed");
      }

      const data = await res.json();
      setUploading(false);
      setUploadProgress(100);

      const uuidFromResponse =
        data?.file_uuid ||
        data?.minio_metadata?.uuid ||
        data?.minio?.uuid ||
        null;

      if (uuidFromResponse) {
        setUploadedUuid(uuidFromResponse);
      }

      if (fileType === "image" && uuidFromResponse) {
        setPreviewUrl(`${API_BASE}/file/raw-data/${uuidFromResponse}`);
      }

      toast.success("File uploaded successfully!");

      // Optional: keep success preview, or reset after a delay
      setTimeout(() => {
        setSelectedFile(null);
        setPreviewUrl(null);
        setFileType("");
        setUploadedUuid(null);
        setUploadProgress(0);
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
        onFileSelect([]);
      }, 1200);
    } catch (err) {
      if (progressInterval) clearInterval(progressInterval);
      toast.error("Upload failed: " + err.message);
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleCancel = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileType("");
    setUploadedUuid(null);
    setUploadProgress(0);
    setUploading(false);
    onFileSelect([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const renderFileIcon = () => {
    const iconClass = "w-12 h-12";
    switch (fileType) {
      case "video":
        return <Video className={`${iconClass} text-red-500`} />;
      case "audio":
        return <Music className={`${iconClass} text-green-500`} />;
      case "pdf":
        return <FileText className={`${iconClass} text-orange-500`} />;
      case "csv":
      case "excel":
      case "word":
        return <File className={`${iconClass} text-blue-500`} />;
      case "image":
        return <FileImage className={`${iconClass} text-purple-500`} />;
      default:
        return <File className={`${iconClass} text-gray-500`} />;
    }
  };

  if (!selectedFile) {
    return (
      <div className="w-full space-y-4">
        <div
          className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-all w-full ${
            dragActive ? "border-blue-400 bg-blue-50" : "border-gray-300 hover:border-gray-400"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            accept="image/*,audio/*,video/*,application/pdf,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/x-ndjson,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          />
          <div className="space-y-4 pointer-events-none">
            <div
              className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center transition-colors ${
                dragActive ? "bg-blue-100" : "bg-gray-100"
              }`}
            >
              <UploadCloud className={`w-8 h-8 ${dragActive ? "text-blue-500" : "text-gray-400"}`} />
            </div>
            <div>
              <p className={`text-lg font-medium ${dragActive ? "text-blue-600" : "text-gray-700"}`}>
                {dragActive ? "Drop files here" : "Drag & Drop Files Here"}
              </p>
              <p className="text-gray-500 mt-1">or</p>
              <button
                type="button"
                className="mt-2 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors pointer-events-auto"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                <Folder className="w-4 h-4 mr-2" />
                Browse Files
              </button>
            </div>
            <div className="text-sm text-gray-400">
              Supported: Images, Audio, Video, PDF, CSV, Excel, Word, NDJSON
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      <div className="bg-white rounded-lg border border-gray-200 p-4 w-full">
        <div className="flex flex-col space-y-4">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-lg overflow-hidden flex items-center justify-center bg-gray-100 border-2 border-gray-200 flex-shrink-0">
              {fileType === "image" && previewUrl ? (
                <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : fileType === "video" && previewUrl ? (
                <video src={previewUrl} className="w-full h-full object-cover" muted />
              ) : (
                renderFileIcon()
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 truncate">{selectedFile.name}</h3>
              <p className="text-sm text-gray-600">{formatFileSize(selectedFile.size)}</p>
              <p className="text-xs text-gray-500 uppercase">{fileType} File</p>
            </div>
          </div>
          <div className="flex items-center justify-end space-x-3 w-full">
            {!uploading ? (
              <>
                <button
                  onClick={handleUpload}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <UploadCloud className="w-4 h-4 mr-2" />
                  Upload
                </button>
                <button
                  onClick={handleCancel}
                  className="inline-flex items-center px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </button>
              </>
            ) : (
              <div className="w-full space-y-2">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-blue-600">Uploading...</span>
                  <button
                    onClick={handleCancel}
                    disabled={uploadProgress > 90}
                    className="inline-flex items-center px-3 py-1 text-xs border border-red-300 text-red-600 rounded hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <X className="w-3 h-3 mr-1" />
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {uploadedUuid && fileType === "image" && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 w-full">
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-green-800">✅ Upload Successful!</h3>
              <p className="text-green-700">Uploaded Image</p>
            </div>
            <div className="mt-4">
              <img
                src={`${API_BASE}/file/raw-data/${uploadedUuid}`}
                alt="Uploaded"
                className="max-w-full max-h-72 mx-auto rounded-lg shadow-md"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;