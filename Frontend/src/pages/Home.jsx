// pages/Home.jsx
import React, { useState } from "react";
import SourceSelection from "../components/SourceSelection";
import FileUpload from "../components/FileUpload";

const Home = ({
  selectedSource,
  selectedSubSource,
  onSourceChange,
  onSubSourceChange,
  onFileSelect,
}) => {
  const [selectedDataType, setSelectedDataType] = useState("");

  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Common Data Format
        </h1>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 mr-6">
        <SourceSelection
          selectedSource={selectedSource}
          selectedSubSource={selectedSubSource}
          selectedDataType={selectedDataType}
          onSourceChange={onSourceChange}
          onSubSourceChange={onSubSourceChange}
          onDataTypeChange={setSelectedDataType}
        />
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8">
        <FileUpload
          onFileSelect={onFileSelect}
          selectedSource={selectedSource}
          typeOfData={selectedDataType}
        />
      </div>
    </div>
  );
};

export default Home;