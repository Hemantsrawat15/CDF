// components/SourceSelection.jsx
import React, { useEffect, useState } from "react";
import { ChevronDown, Database, Layers } from "lucide-react";
import { API_BASE } from "../config";

const SourceSelection = ({
  selectedSource,
  selectedSubSource,
  selectedDataType,
  onSourceChange,
  onSubSourceChange,
  onDataTypeChange,
}) => {
  const [sources, setSources] = useState([]);
  const [subSources, setSubSources] = useState([]);
  const [loadingSources, setLoadingSources] = useState(true);
  const [loadingSubSources, setLoadingSubSources] = useState(false);

  useEffect(() => {
    const fetchSources = async () => {
      try {
        const response = await fetch(`${API_BASE}/sources/`);
        if (!response.ok) throw new Error(`HTTP error! ${response.status}`);
        const data = await response.json();
        const formatted = data.map((item) => ({
          id: item.id,
          label: item.name.toUpperCase(),
        }));
        setSources(formatted);
      } catch (err) {
        console.error("Error fetching sources:", err);
      } finally {
        setLoadingSources(false);
      }
    };
    fetchSources();
  }, []);

  useEffect(() => {
    const fetchSubSources = async () => {
      if (!selectedSource) return;
      try {
        setLoadingSubSources(true);
        const res = await fetch(`${API_BASE}/sub-sources/${selectedSource}`);
        if (res.status === 404) {
          setSubSources([]);
          return;
        }
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const data = await res.json();
        setSubSources(data);
      } catch (err) {
        console.error("Error fetching sub sources:", err);
        setSubSources([]);
      } finally {
        setLoadingSubSources(false);
      }
    };
    fetchSubSources();
  }, [selectedSource]);

  return (
    <div className="space-y-6">
      {/* Source */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">
          <Database className="w-4 h-4 inline mr-2" />
          Data Source
        </label>
        <div className="relative">
          <select
            value={selectedSource}
            onChange={(e) => onSourceChange(e.target.value)}
            className="w-full appearance-none bg-white border border-gray-300 rounded-lg px-4 py-3 pr-10 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          >
            <option value="">{loadingSources ? "Loading..." : "Select a source..."}</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Sub Source */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">
          <Layers className="w-4 h-4 inline mr-2" />
          Sub Source
        </label>
        <div className="relative">
          <select
            value={selectedSubSource}
            onChange={(e) => onSubSourceChange(e.target.value)}
            disabled={!selectedSource}
            className={`w-full appearance-none bg-white border border-gray-300 rounded-lg px-4 py-3 pr-10 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${!selectedSource ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <option value="">
              {loadingSubSources ? "Loading subsources..." : "Select a sub source..."}
            </option>
            {subSources.map((sub) => (
              <option key={sub.id} value={sub.id}>{sub.name}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Type of Data */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">
          <Database className="w-4 h-4 inline mr-2" />
          Type of Data
        </label>
        <div className="relative">
          <select
            value={selectedDataType}
            onChange={(e) => onDataTypeChange(e.target.value)}
            disabled={!selectedSource || !selectedSubSource}
            className={`w-full appearance-none bg-white border border-gray-300 rounded-lg px-4 py-3 pr-10 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${!selectedSource || !selectedSubSource ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <option value="">Select type of data...</option>
            <option value="geospatial">Geospatial data</option>
            <option value="images">Images</option>
            <option value="mmsi">MMSI</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
        </div>
      </div>
    </div>
  );
};

export default SourceSelection;