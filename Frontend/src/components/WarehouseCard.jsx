import React from 'react';
import { Database, Files } from 'lucide-react';

export const WarehouseCard = ({ warehouse }) => {
  return (
    <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 overflow-hidden">
      {/* Header */}
      <div
        className="px-8 py-6 text-white relative overflow-hidden"
        style={{ backgroundColor: warehouse.color }}
      >
        <div className="absolute top-0 right-0 w-32 h-32 opacity-10 transform rotate-12">
          <Database size={128} />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <Database size={24} />
            <h3 className="text-xl font-bold">{warehouse.name}</h3>
          </div>
          <div className="flex items-center gap-2">
            <Files size={20} />
            <span className="text-3xl font-bold">
              {warehouse.totalFiles.toLocaleString()}
            </span>
            <span className="text-sm opacity-90">total files</span>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="p-6">
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-800">
              {Math.round(
                warehouse.monthlyUploads.reduce((sum, m) => sum + m.uploads, 0) /
                  12
              )}
            </div>
            <div className="text-sm text-gray-600">Avg/Month</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-800">
              {Math.max(...warehouse.monthlyUploads.map((m) => m.uploads))}
            </div>
            <div className="text-sm text-gray-600">Peak Month</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-800">
              {warehouse.monthlyUploads.reduce((sum, m) => sum + m.uploads, 0)}
            </div>
            <div className="text-sm text-gray-600">Total Uploads</div>
          </div>
        </div>
      </div>
    </div>
  );
};
