import React from 'react';
import { FileText, Calendar, HardDrive, ExternalLink } from 'lucide-react';

export const FileCard = ({ file, warehouseColor, onOpenFile }) => {
  const getFileIcon = (type) => {
    return <FileText size={20} style={{ color: warehouseColor }} />;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div
      className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border-l-4 overflow-hidden group"
      style={{ borderLeftColor: warehouseColor }}
      onClick={() => onOpenFile(file)}
    >
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            {getFileIcon(file.type)}
            <div>
              <h4
                className="font-semibold text-gray-800 text-sm truncate max-w-[200px]"
                title={file.name}
              >
                {file.name}
              </h4>
              <span
                className="text-xs px-2 py-1 rounded-full text-white font-medium"
                style={{ backgroundColor: warehouseColor }}
              >
                {file.type}
              </span>
            </div>
          </div>
          <ExternalLink
            size={16}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          />
        </div>

        <div className="space-y-3 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <HardDrive size={14} />
            <span>{file.size}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar size={14} />
            <span>{formatDate(file.uploadDate)}</span>
          </div>
        </div>
      </div>

      {/* Hover Effect Overlay */}
      <div
        className="h-1 w-0 group-hover:w-full transition-all duration-300"
        style={{ backgroundColor: warehouseColor }}
      ></div>
    </div>
  );
};
