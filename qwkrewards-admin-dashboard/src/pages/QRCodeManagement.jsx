import { useEffect, useState } from "react";
import * as React from "react";
import {
  Search,
  QrCode,
  Calendar,
  User,
  CheckCircle,
  XCircle,
  TrendingUp,
  Copy,
  ArrowRightIcon,
  SquareArrowUpRight,
} from "lucide-react";
import { format } from "date-fns";
import { showToast } from "../components/ShowToast";
import QrCodeStockout from "../components/QrCodeStockout";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import FactoryQrCodeStockout from "../components/FactoryQrCodeStockout";

export default function QRCodeManagement() {
  const [qrCodes, setQrCodes] = useState({ data: [], pagination: {} });
  const [loading, setLoading] = useState(true);
  const [modelIsOpen, setModelIsOpen] = useState(false);
  const [factoryModelIsOpen, setFactoryModelIsOpen] = useState(false);
  const [refresh, setRefresh] = useState(false);
  const [tab, setTab] = useState("Box");

  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    search: "",
    status: "", // scanned, unscanned
    dateFrom: "",
    dateTo: "",
    tab: tab,
  });

  useEffect(() => {
    fetchQRCodes();
  }, [filters]);

  const fetchQRCodes = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });

      const API_BASE_URL =
        import.meta.env.VITE_API_BASE_URL || "http://192.168.100.235:3000";

      const response = await fetch(
        `${API_BASE_URL}/api/v1/qrCodeData?${queryParams}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        setQrCodes(data || { data: [], pagination: {}, summary: {} });
      } else {
        setQrCodes({ data: [], pagination: {}, summary: {} });
      }
    } catch (error) {
      setQrCodes({ data: [], pagination: {}, summary: {} });
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key !== "page" && { page: 1 }),
    }));
  };
  const handleTabChange = (event, newValue) => {
    setTab(newValue);
    handleFilterChange("tab", newValue);
  };
  const getStatusBadge = (scannedFlag) => {
    if (scannedFlag === 1) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="w-3 h-3 mr-1" />
          Scanned
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
        <XCircle className="w-3 h-3 mr-1" />
        Unscanned
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">QR Code Management</h1>
        <p className="text-gray-600 mt-2">
          View and manage all QR codes in the system
        </p>
      </div>

      {/* Statistics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-primary-100 rounded-lg p-3">
              <QrCode className="h-6 w-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total QR Codes
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {qrCodes.summary?.total || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-green-100 rounded-lg p-3">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Retailer Scanned
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {qrCodes.summary?.scanned || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-orange-100 rounded-lg p-3">
              <XCircle className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Unscanned</p>
              <p className="text-2xl font-bold text-gray-900">
                {qrCodes.summary?.unscanned || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-accent-100 rounded-lg p-3">
              <TrendingUp className="h-6 w-6 text-accent-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Scan Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {qrCodes.summary?.scanRate || 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Tabs
            value={tab}
            onChange={handleTabChange}
            textColor="green"
            indicatorColor="green"
            aria-label="secondary tabs example"
            sx={{
              "& .MuiTab-root": {
                textTransform: "none",
                borderRadius: "8px",
                mx: 0.5,
                transition: "0.3s",
                fontSize: "1rem",
                fontWeight: "bold",
              },
              "& .Mui-selected": {
                backgroundColor: "#314158",
                color: "#fff !important",
              },
            }}
          >
            <Tab value="Box" label="Box" />
            <Tab value="Child" label="Child" />
          </Tabs>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center justify-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search by code, batch..."
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="block w-full pl-10 pr-3 py-4 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="block w-25 px-3 py-2 border  border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">All Status</option>
            {tab == "Box" ? (
              <>
                <option value="factoryScan">Factory Scanned</option>
                <option value="ssScan">S.S Scanned</option>
              </>
            ) : (
              <option value="scanned">Retailer Scanned</option>
            )}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <div
              className="bg-blue-800 rounded-lg shadow-lg hover:bg-blue-700 items-center justify-center pl-2 flex flex-row gap-2"
              onClick={() => setFactoryModelIsOpen(true)}
            >
              <div>
                <p className="text-xs font-medium text-stone-100">
                  Factory Out
                </p>
              </div>
              <SquareArrowUpRight className="h-6 w-6 pr-2 text-gray-100" />
            </div>
            <div
              className="bg-blue-800 rounded-lg shadow-lg hover:bg-blue-700 items-center justify-center pl-2 flex flex-row gap-2"
              onClick={() => setModelIsOpen(true)}
            >
              <div>
                <p className="text-xs whitespace-nowrap font-medium text-stone-100">
                  S.S Stock Out
                </p>
              </div>
              <SquareArrowUpRight className="h-6 w-6 pr-2 text-gray-100" />
            </div>
          </div>
          {/* <input 
            type="date"
            value={filters.dateFrom}  
            onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
            placeholder="From Date"
          />


          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => handleFilterChange("dateTo", e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500"
            placeholder="To Date"
          /> */}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      QR Code
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      URL
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Batch
                    </th>
                    {tab == "Box" ? (
                      <>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Factory Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          S.S Status
                        </th>
                      </>
                    ) : (
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Retailer Status
                      </th>
                    )}

                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created Date
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {qrCodes.result?.map((qr) => (
                    <tr key={qr.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <QrCode className="w-5 h-5 text-blue-800 mr-2" />
                          <span className="text-sm font-medium text-gray-900">
                            {qr.couponCode}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm flex flex-1 items-center gap-2 justify-between text-gray-900 max-w-md truncate">
                          <span className="truncate">
                            {qr.link_coupon_code}
                          </span>
                          <Copy
                            onClick={() => {
                              navigator.clipboard.writeText(
                                qr.link_coupon_code
                              );
                              showToast(
                                "success",
                                "Success",
                                "Copied Successfully !"
                              );
                            }}
                            className="w-4 h-4 cursor-pointer hover:scale-110 transition-transform text-gray-400 hover:text-blue-700"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">
                          {qr.serial_no || "N/A"}
                        </span>
                      </td>
                      {tab == "Box" ? (
                        <>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(qr.factoryStockOutFlag)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(qr.ssStockOutFlag)}
                          </td>
                        </>
                      ) : (
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(qr.scannedFlag)}
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="w-4 h-4 mr-1" />
                          {qr.dateCreated
                            ? format(new Date(qr.dateCreated), "MMM dd, yyyy")
                            : "N/A"}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!loading && qrCodes.data?.length === 0 && (
              <div className="text-center py-12">
                <QrCode className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No QR codes found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Try adjusting your search or filter criteria.
                </p>
              </div>
            )}

            {qrCodes.pagination && qrCodes.pagination.total > 0 && (
              <div className="bg-white px-6 py-4 border-t flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing{" "}
                  {(qrCodes.pagination.page - 1) * qrCodes.pagination.limit + 1}{" "}
                  to{" "}
                  {Math.min(
                    qrCodes.pagination.page * qrCodes.pagination.limit,
                    qrCodes.pagination.total
                  )}{" "}
                  of {qrCodes.pagination.total} QR codes
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleFilterChange("page", filters.page - 1)}
                    disabled={filters.page === 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => handleFilterChange("page", filters.page + 1)}
                    disabled={filters.page >= qrCodes.pagination.pages}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <QrCodeStockout
        isOpen={modelIsOpen}
        onClose={() => {
          setModelIsOpen(false);
          setRefresh(!refresh);
        }}
        title={"S.S"}
        type={filters.type}
      />
      <FactoryQrCodeStockout
        isOpen={factoryModelIsOpen}
        onClose={() => {
          setFactoryModelIsOpen(false);
          setRefresh(!refresh);
        }}
        title={"Factory"}
      />
    </div>
  );
}
