import React, { useState, useRef } from 'react';
import { UploadCloud, X, File, Image, Film, AlertCircle, CheckCircle2 } from 'lucide-react';
import { uploadAttachment } from '../../api/complaints';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
  'video/mp4',
  'video/quicktime',
];

export const AttachmentUpload = ({
  complaintId,
  onFilesChange,
  files: parentFiles = [],
  maxFiles = 3,
  onUploadSuccess,
  className = '',
}) => {
  const [internalFiles, setInternalFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState({});
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const activeFiles = complaintId ? internalFiles : parentFiles;

  const validateFile = (file) => {
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      toast.error(`Invalid format: ${file.name}. Only JPG, PNG, PDF, and MP4/MOV allowed.`);
      return false;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error(`File too large: ${file.name}. Maximum size is 10MB.`);
      return false;
    }
    return true;
  };

  const handleFiles = async (newFileList) => {
    const validFiles = [];
    const currentCount = activeFiles.length;

    for (let i = 0; i < newFileList.length; i++) {
      if (currentCount + validFiles.length >= maxFiles) {
        toast.error(`Maximum ${maxFiles} attachments allowed.`);
        break;
      }
      const file = newFileList[i];
      if (validateFile(file)) {
        // Generate preview URL if image
        const previewUrl = file.type.startsWith('image/')
          ? URL.createObjectURL(file)
          : null;
        file.preview = previewUrl;
        file.id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        validFiles.push(file);
      }
    }

    if (validFiles.length === 0) return;

    if (complaintId) {
      // Upload immediately
      for (const file of validFiles) {
        setInternalFiles((prev) => [...prev, file]);
        try {
          await uploadAttachment(complaintId, file, (percent) => {
            setUploadProgress((prev) => ({ ...prev, [file.id]: percent }));
          });
          toast.success(`Uploaded ${file.name}`);
          if (onUploadSuccess) onUploadSuccess(file);
        } catch (error) {
          toast.error(`Failed to upload ${file.name}`);
        }
      }
    } else {
      // Draft mode
      const updated = [...parentFiles, ...validFiles];
      if (onFilesChange) onFilesChange(updated);
    }
  };

  const removeFile = (indexToRemove, fileToRemove) => {
    if (fileToRemove.preview) {
      URL.revokeObjectURL(fileToRemove.preview);
    }
    if (complaintId) {
      setInternalFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    } else {
      const updated = parentFiles.filter((_, idx) => idx !== indexToRemove);
      if (onFilesChange) onFilesChange(updated);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const getFileIcon = (file) => {
    if (file.type?.startsWith('image/')) return <Image className="w-5 h-5 text-blue-600" />;
    if (file.type?.startsWith('video/')) return <Film className="w-5 h-5 text-purple-600" />;
    return <File className="w-5 h-5 text-rose-600" />;
  };

  return (
    <div className={clsx('space-y-4', className)}>
      {/* Dropzone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={clsx(
          'relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all',
          isDragging
            ? 'border-blue-500 bg-blue-50/50 scale-[1.01]'
            : 'border-gray-200 hover:border-blue-400 bg-slate-50/50'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.pdf,.mp4,.mov"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              handleFiles(Array.from(e.target.files));
              e.target.value = '';
            }
          }}
        />

        <div className="flex flex-col items-center justify-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 shadow-xs">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Click to upload <span className="font-normal text-slate-500">or drag & drop</span>
            </p>
            <p className="text-xs text-slate-400 mt-1">
              JPG, PNG, PDF, MP4 (Max {maxFiles} files, up to 10MB each)
            </p>
          </div>
        </div>
      </div>

      {/* Selected / Uploaded Files List */}
      {activeFiles.length > 0 && (
        <div className="space-y-2">
          {activeFiles.map((file, idx) => {
            const progress = uploadProgress[file.id];
            const isCompleted = progress === 100;

            return (
              <div
                key={file.id || idx}
                className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-100 shadow-2xs gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {file.preview ? (
                    <img
                      src={file.preview}
                      alt="preview"
                      className="w-10 h-10 object-cover rounded-lg border border-gray-100 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                      {getFileIcon(file)}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate max-w-xs">
                      {file.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>

                {/* Progress / Status & Remove button */}
                <div className="flex items-center gap-2">
                  {complaintId && progress !== undefined && (
                    <div className="flex items-center gap-1.5 mr-2">
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <div className="w-16 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-blue-600 h-1.5 rounded-full"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(idx, file);
                    }}
                    className="p-1 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AttachmentUpload;
