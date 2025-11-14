import React, { useState, useCallback, useEffect } from "react";
import {
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  Trash2,
  Eye,
  X,
  DownloadIcon,
} from "lucide-react";
import * as XLSX from "xlsx";
import { useDispatch, useSelector } from "react-redux";
import {
  downloadStockLedgerFile,
  downloadInfluencerLedgerFile,
} from "../store/dashboardSlice";
// import { downloadStockLedgerFile } from "../store/dashboardSlice";
import { showToast } from "./ShowToast";
// import { useGetSampleFileDataMutation } from "../../store/services/getSampleFile";
// import { useUploadCouponDataMutation } from "../../store/services/uploadData";
// import { useDownLoadDataMutation } from "../../store/services/downloadData";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://192.168.100.235:3000";
const FileUploadExport = ({ type }) => {
  const {
    stockFileInfo,
    paymentsFileInfo,
    loading: apiLoading,
  } = useSelector((state) => state.dashboard);

  const dispatch = useDispatch();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [fileData, setFileData] = useState(null);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(apiLoading);
  const [error, setError] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const openModal = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setUploadedFile(null);
    setFileData(null);
    setFileName("");
    setError("");
    setShowPreview(false);
    const fileInput = document.getElementById("fileInput");
    if (fileInput) fileInput.value = "";
  }, []);

  //   const [getSampleFileData, { isLoading }] = useGetSampleFileDataMutation();
  //   const [uploadCouponData, { isLoading: isUploaderLoading }] =
  //     useUploadCouponDataMutation();
  // const [DownloadExcel,{isLoading:isDownLoadingExcel}] = useDownLoadDataMutation()
  // const getSampleFile = async () => {
  //   try {
  //     const response = await getSampleFileData({ filetr: "filter" }).unwrap();

  //     if (response.success) {
  //       // showToast("success", "Success", response.message);
  //       downloadFromUrl(API_BASE_URL + response.fileName);
  //     } else {
  //       // showToast("warning", "Alert !", response.message);
  //     }
  //   } catch (error) {
  //     // showToast("error", "Error", "Error submitting form. Please try again.");
  //   }
  // };
const DownloadDataInExcel = async () => {
  try {
    let response;
   
    
    if (type == "Stock Ledger") {
      const result = await dispatch(downloadStockLedgerFile({ filter: "" })).unwrap();
      response = result;
    } else if (type == "Payment Ledger") {
      const result = await dispatch(downloadInfluencerLedgerFile({ filter: "" })).unwrap();
      response = result;
    }
    console.log(response,"this is response")
    if (response?.data?.success) {
      downloadFromUrl(API_BASE_URL + "/api/v1/" + response?.data?.fileName);
      showToast("success", "Success", response?.data?.message);
    }else{
      showToast("warning", "Alert !", response?.data?.message);
    }
  } catch (error) {
    console.error("Download error:", error);
    setError("Failed to download file");
  }
};

  const downloadFromUrl = async (url) => {
    if (!url) {
      setError("Please enter a valid URL");
      return;
    }

    setError("");

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const urlParts = url.split("/");
      const filename = urlParts[urlParts.length - 1] || "downloaded_file.csv";

      link.href = downloadUrl;
      link.setAttribute("download", filename);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      setError(`Failed to download file: ${err.message}`);
      console.log("something went wrong");
    }
  };
  const handleFileUpload = useCallback((event) => {
    const file = event.target.files[0];
    if (!file) return;

    const allowedTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please upload  CSV files");
      return;
    }

    setLoading(true);
    setError("");

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target.result;
        const workbook = XLSX.read(data, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        setUploadedFile(file);
        setFileData(jsonData);
        setFileName(file.name.split(".")[0]);
        setLoading(false);
      } catch (err) {
        setError(
          "Error reading file. Please make sure it's a valid Excel or CSV file."
        );
        setLoading(false);
      }
    };

    reader.readAsBinaryString(file);
  }, []);

  const uploadExcelData = async () => {
    if (!uploadedFile) {
      setError("Please select a file first");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("category", uploadedFile, fileName);
      const response = await uploadCouponData(formData).unwrap();

      if (response.success) {
        // showToast("success", "Success", response.message);
      } else {
        // showToast("warning", "Alert !", response.message);
      }
    } catch (error) {
      // showToast("error", "Error", "Error submitting form. Please try again.");
    }
  };

  const exportAsCSV = useCallback(() => {
    if (!fileData) return;

    const csvContent = fileData
      .map((row) =>
        row
          .map((cell) =>
            typeof cell === "string" && cell.includes(",")
              ? `"${cell}"`
              : cell || ""
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${fileName}_exported.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [fileData, fileName]);

  const clearFile = useCallback(() => {
    setUploadedFile(null);
    setFileData(null);
    setFileName("");
    setError("");
    setShowPreview(false);
    const fileInput = document.getElementById("fileInput");
    if (fileInput) fileInput.value = "";
  }, []);

  const togglePreview = useCallback(() => {
    setShowPreview(!showPreview);
  }, [showPreview]);

  return (
    <div>
      <div className="flex">
        {/* <button
          onClick={openModal}
          className="cursor-pointer flex items-center space-x-3 bg-blue-600 text-white px-2 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-lg text-xs font-semibold"
        >
          <FileSpreadsheet className="h-6 w-6" />
          <span>Upload New Data</span>
        </button> */}
        <button
          onClick={() => DownloadDataInExcel()}
          className="cursor-pointer flex items-center  bg-green-600 text-white p-2 rounded-lg hover:bg-green-700 transition-colors shadow-lg text-xs font-semibold"
        >
         
            <div className="flex flex-row items-center justify-center gap-2 ">
              <div
                className={`w-8 h-8  rounded-full bg-green-200 bg-opacity-30 flex items-center justify-center`}
              >
                <DownloadIcon className="h-4 w-4" />
              </div>
              <span>Download {type}</span>
            </div>
       
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80  flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  File Upload & Export
                </h2>
                <p className="text-gray-600">Upload CSV files.</p>
              </div>
              <button
                onClick={closeModal}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="px-4 overflow-y-auto mt-4 flex-1">
              <div className="mb-8 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-blue-800 mb-2">
                  How to use:
                </h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>
                    1. Click <b>"Export Sample File"</b> to download the sample
                    file.
                  </li>
                  <li>
                    2. Fill in the data in the sample file according to the
                    given headers.
                  </li>
                  <li>
                    3. Click <b>"Choose File"</b> and select your filled data
                    file.
                  </li>
                  <li>
                    4. Click <b>"Show Preview"</b> to review your data before
                    uploading.
                  </li>
                  <li>
                    5. Finally, click <b>"Upload as Excel"</b> to upload the
                    file.
                  </li>
                </ul>
              </div>

              <div className="mb-8">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 transition-colors">
                  <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <div className="mb-4">
                    <label htmlFor="fileInput" className="cursor-pointer">
                      <span className="text-lg font-medium text-gray-700 hover:text-blue-600">
                        Choose a file to upload
                      </span>
                      <input
                        id="fileInput"
                        type="file"
                        accept=".csv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="text-sm text-gray-500">Supports CSV files</p>
                </div>
              </div>

              {loading && (
                <div className="text-center py-4">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <p className="mt-2 text-gray-600">Processing file...</p>
                </div>
              )}

              {error && (
                <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
                  {error}
                </div>
              )}

              {uploadedFile && fileData && (
                <div className="bg-gray-50 rounded-lg p-6 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <FileSpreadsheet className="h-8 w-8 text-green-600" />
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">
                          {uploadedFile.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {fileData.length} rows × {fileData[0]?.length || 0}{" "}
                          columns
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={clearFile}
                      className="p-2 text-red-600 hover:bg-red-100 rounded-full transition-colors"
                      title="Remove file"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => uploadExcelData()}
                      className="flex items-center space-x-2 bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors"
                    >
                      <Upload className="h-4 w-4" />
                      <span>Upload as CSV</span>
                    </button>
                    {/* <button
                      onClick={exportAsCSV}
                      className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Download className="h-4 w-4" />
                      <span>Export as CSV</span>
                    </button> */}

                    <button
                      onClick={togglePreview}
                      className="flex items-center space-x-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                      <span>{showPreview ? "Hide" : "Show"} Preview</span>
                    </button>
                  </div>
                </div>
              )}

              {showPreview && fileData && (
                <div className="bg-white rounded-lg border shadow-sm">
                  <div className="p-4 border-b">
                    <h3 className="text-lg font-semibold text-gray-800">
                      Data Preview
                    </h3>
                    <p className="text-sm text-gray-600">
                      Showing first 10 rows
                    </p>
                  </div>
                  <div className="overflow-x-auto max-h-96">
                    <table className="min-w-full divide-y divide-gray-200">
                      <tbody className="bg-white divide-y divide-gray-200">
                        {fileData.slice(0, 10).map((row, rowIndex) => (
                          <tr
                            key={rowIndex}
                            className={rowIndex === 0 ? "bg-gray-50" : ""}
                          >
                            {row.map((cell, cellIndex) => (
                              <td
                                key={cellIndex}
                                className={`px-4 py-2 text-sm border-r border-gray-200 ${
                                  rowIndex === 0
                                    ? "font-medium text-gray-900 bg-gray-50"
                                    : "text-gray-700"
                                }`}
                              >
                                {cell || ""}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {fileData.length > 10 && (
                    <div className="p-3 text-center text-sm text-gray-500 border-t">
                      ... and {fileData.length - 10} more rows
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end py-3 px-6 border-t border-gray-200 gap-4 bg-gray-50">
              <button
                onClick={closeModal}
                className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
              {!uploadedFile && (
                <button
                  onClick={() => getSampleFile()}
                  disabled={isLoading}
                  className={`flex items-center space-x-2 ${
                    isLoading ? "bg-gray-400" : "bg-green-600"
                  } text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors`}
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {isLoading
                      ? "Fetching Sample File..."
                      : "Export Sample File"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploadExport;
