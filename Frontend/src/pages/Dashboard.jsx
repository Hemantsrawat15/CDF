// Dashboard.jsx
import React, { useState, useRef, useEffect } from "react";
import { Pie, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { WarehouseCard } from "../components/WarehouseCard";
import { FileCard } from "../components/FileCard";
import { warehouseData as defaultWarehouseData } from "../data/warehouseData"; // alias as fallback
import { ArrowDown, Search, Filter, BarChart3, PieChart } from "lucide-react";
import { API_BASE_URL, fetchFilesByType } from "../services/api";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const COLORS = {
  geospatial: "#3B82F6", // blue-600
  images: "#EF4444",     // red-500
  mmsi: "#10B981",       // green-500
};

const Dashboard = () => {
  const [warehouseData, setWarehouseData] = useState(defaultWarehouseData || []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedWarehouse, setSelectedWarehouse] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const filesSectionRef = useRef(null);

  // Helpers
  const monthKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

  const computeMonthlyUploads = (files, monthsBack = 12) => {
    const now = new Date();
    const months = [];
    for (let i = monthsBack - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(monthKey(d));
    }
    const counts = Object.fromEntries(months.map((m) => [m, 0]));
    files.forEach((f) => {
      if (!f.timestamp) return;
      const d = new Date(f.timestamp);
      const key = monthKey(d);
      if (counts[key] !== undefined) counts[key] += 1;
    });
    return months.map((m) => ({ month: m, uploads: counts[m] }));
  };

  const normalizeFile = (doc) => {
    const uuid = doc.uuid;
    return {
      id: uuid, // used as React key
      uuid,
      name: doc.filename,
      size: doc.size || 0,
      type: doc.content_type || doc.type || doc.type_of_data || "file",
      contentType: doc.content_type,
      bucket: doc.bucket,
      source: doc.source,
      timestamp: doc.timestamp, // ISO string if present
      // Use your existing API to download/open
      downloadUrl: `${API_BASE_URL}/file/metadata/${uuid}?download=true`,
      rawUrl: `${API_BASE_URL}/file/raw-data/${uuid}`,
      extras: doc.extras || {},
    };
  };

  // Fetch from API on mount
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const [geo, img, mmsi] = await Promise.all([
          fetchFilesByType("geospatial"),
          fetchFilesByType("images"),
          fetchFilesByType("mmsi"),
        ]);

        if (cancelled) return;

        const geospatialFiles = (geo || []).map(normalizeFile);
        const imageFiles = (img || []).map(normalizeFile);
        const mmsiFiles = (mmsi || []).map(normalizeFile);

        const warehouses = [
          {
            id: "geospatial",
            name: "Geospatial",
            color: COLORS.geospatial,
            files: geospatialFiles,
            totalFiles: geospatialFiles.length,
            monthlyUploads: computeMonthlyUploads(geospatialFiles),
          },
          {
            id: "images",
            name: "Images",
            color: COLORS.images,
            files: imageFiles,
            totalFiles: imageFiles.length,
            monthlyUploads: computeMonthlyUploads(imageFiles),
          },
          {
            id: "mmsi",
            name: "MMSI",
            color: COLORS.mmsi,
            files: mmsiFiles,
            totalFiles: mmsiFiles.length,
            monthlyUploads: computeMonthlyUploads(mmsiFiles),
          },
        ];

        setWarehouseData(warehouses);
      } catch (e) {
        console.error(e);
        setError(e.message || "Failed to load data");
        // Optional: keep fallback defaultWarehouseData
        if (defaultWarehouseData?.length) {
          setWarehouseData(defaultWarehouseData);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []); // load on mount

  const handleOpenFile = (file) => {
    // Prefer raw stream for in-browser preview, fallback to download
    const url = file.rawUrl || file.downloadUrl;
    if (!url) {
      alert("No URL available for this file.");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleOpenAllFiles = (warehouseId) => {
    const warehouse = warehouseData.find((w) => w.id === warehouseId);
    if (!warehouse) return;
    // Opening many tabs will be blocked; show a list instead
    const fileNames = warehouse.files.map((f) => f.name).join("\n");
    alert(`Files in ${warehouse.name}:\n\n${fileNames}`);
  };

  const scrollToFiles = () => {
    filesSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const filteredFiles = warehouseData.flatMap((warehouse) =>
    (warehouse.files || [])
      .filter(
        (file) =>
          (selectedWarehouse === "all" || warehouse.id === selectedWarehouse) &&
          file.name?.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .map((file) => ({ ...file, warehouse }))
  );

  // Chart data driven by API
  const pieData = {
    labels: warehouseData.map((w) => w.name),
    datasets: [
      {
        data: warehouseData.map((w) => w.totalFiles),
        backgroundColor: warehouseData.map((w) => w.color),
        borderColor: warehouseData.map((w) => w.color),
        borderWidth: 2,
        hoverOffset: 10,
      },
    ],
  };

  const barData = {
    labels: warehouseData.map((w) => w.name),
    datasets: [
      {
        label: "Total Files",
        data: warehouseData.map((w) => w.totalFiles),
        backgroundColor: warehouseData.map((w) => w.color + "40"),
        borderColor: warehouseData.map((w) => w.color),
        borderWidth: 2,
        borderRadius: 8,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: true, position: "bottom" },
      tooltip: {
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        titleColor: "white",
        bodyColor: "white",
        borderColor: "rgba(255, 255, 255, 0.2)",
        borderWidth: 1,
      },
    },
  };

  const barOptions = {
    ...chartOptions,
    scales: {
      y: { beginAtZero: true, grid: { color: "rgba(0, 0, 0, 0.1)" } },
      x: { grid: { display: false } },
    },
  };

  const totalFiles = warehouseData.reduce((sum, w) => sum + (w.totalFiles || 0), 0);
  const activeWarehouses = warehouseData.length;
  const avgFiles =
    activeWarehouses > 0 ? Math.round(totalFiles / activeWarehouses) : 0;
  const totalUploads = warehouseData.reduce(
    (sum, w) =>
      sum +
      (w.monthlyUploads || []).reduce((mSum, m) => mSum + (m.uploads || 0), 0),
    0
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Warehouse Dashboard
          </h1>
          <p className="text-gray-600">
            Monitor and manage your data warehouses with comprehensive analytics
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-12">
          <div className="flex items-center gap-3 mb-8">
            <BarChart3 size={24} className="text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">
              File Distribution Analytics
            </h2>
          </div>

          {loading ? (
            <div className="p-6 text-gray-500">Loading data...</div>
          ) : error ? (
            <div className="p-6 text-red-600">Error: {error}</div>
          ) : (
            <>
              {/* Warehouse Summary Cards */}
              <div className="max-w-7xl mx-auto px-6 pb-12">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Warehouse Overview
                  </h2>
                  <button
                    onClick={scrollToFiles}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors duration-200 font-medium"
                  >
                    <span>View Files</span>
                    <ArrowDown size={20} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
                  {warehouseData.map((warehouse) => (
                    <WarehouseCard key={warehouse.id} warehouse={warehouse} />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                {/* Pie Chart */}
                <div>
                  <div className="flex items-center gap-2 mb-6">
                    <PieChart size={20} className="text-gray-600" />
                    <h3 className="text-lg font-semibold text-gray-800">
                      Storage Distribution
                    </h3>
                  </div>
                  <div className="h-80 relative">
                    <Pie data={pieData} options={chartOptions} />
                  </div>
                </div>

                {/* Bar Chart */}
                <div>
                  <div className="flex items-center gap-2 mb-6">
                    <BarChart3 size={20} className="text-gray-600" />
                    <h3 className="text-lg font-semibold text-gray-800">
                      Files per Warehouse
                    </h3>
                  </div>
                  <div className="h-80 relative">
                    <Bar data={barData} options={barOptions} />
                  </div>
                </div>
              </div>

              {/* Summary Statistics */}
              <div className="mt-12 grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                  <div className="text-3xl font-bold text-blue-600 mb-2">
                    {totalFiles.toLocaleString()}
                  </div>
                  <div className="text-sm font-medium text-blue-800">
                    Total Files
                  </div>
                </div>
                <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                  <div className="text-3xl font-bold text-green-600 mb-2">
                    {activeWarehouses}
                  </div>
                  <div className="text-sm font-medium text-green-800">
                    Active Warehouses
                  </div>
                </div>
                <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                  <div className="text-3xl font-bold text-purple-600 mb-2">
                    {avgFiles.toLocaleString()}
                  </div>
                  <div className="text-sm font-medium text-purple-800">
                    Avg Files/Warehouse
                  </div>
                </div>
                <div className="text-center p-6 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl">
                  <div className="text-3xl font-bold text-orange-600 mb-2">
                    {totalUploads.toLocaleString()}
                  </div>
                  <div className="text-sm font-medium text-orange-800">
                    Total Uploads
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Files Section */}
      <div ref={filesSectionRef} className="bg-white">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <h2 className="text-2xl font-bold text-gray-900">File Management</h2>

            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative">
                <Search
                  size={20}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search files..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="relative">
                <Filter
                  size={20}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                />
                <select
                  value={selectedWarehouse}
                  onChange={(e) => setSelectedWarehouse(e.target.value)}
                  className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none appearance-none bg-white"
                >
                  <option value="all">All Warehouses</option>
                  {warehouseData.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Warehouse File Sections */}
          {warehouseData.map((warehouse) => {
            const warehouseFiles = filteredFiles.filter(
              (f) => f.warehouse.id === warehouse.id
            );

            if (
              warehouseFiles.length === 0 &&
              selectedWarehouse !== "all" &&
              selectedWarehouse !== warehouse.id
            ) {
              return null;
            }

            return (
              <div key={warehouse.id} className="mb-12">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: warehouse.color }}
                    ></div>
                    <h3 className="text-xl font-semibold text-gray-800">
                      {warehouse.name}
                    </h3>
                    <span className="text-sm text-gray-500">
                      ({warehouseFiles.length} file
                      {warehouseFiles.length !== 1 ? "s" : ""})
                    </span>
                  </div>

                  {warehouseFiles.length > 0 && (
                    <button
                      onClick={() => handleOpenAllFiles(warehouse.id)}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium hover:underline transition-colors"
                    >
                      Open All Files
                    </button>
                  )}
                </div>

                {warehouseFiles.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {warehouseFiles.map((file) => (
                      <FileCard
                        key={file.id}
                        file={file}
                        warehouseColor={warehouse.color}
                        onOpenFile={handleOpenFile}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">
                      No files found matching your criteria
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;