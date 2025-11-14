import React, { useEffect, useState } from "react";
import { useGetscanningHistoryQuery } from "../../store/services/getScanningHistory";
import moment from "moment";
import { showToast } from "../Toast/showToast";
import { useLocation, useNavigate } from "react-router-dom";
import { Popover } from "@headlessui/react";

import {
  MoveRight,
  MoveLeft,
  Package,
  ArrowLeft,
  Clock,
  Tag,
  User,
  TrendingUp,
  Calendar,
  Search,
  Filter,
  QrCode,
} from "lucide-react";

const HistoryList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { role } = location.state || {};
  const [scanningHistory, setScanningHistory] = useState([]);
  const [filter, setFilter] = useState("");
  const { data, isLoading, isSuccess, refetch } = useGetscanningHistoryQuery();
  const getScanningList = async () => {
    try {
      if (data?.success == true) {
        setScanningHistory(data.result);
      } else {
        showToast("error", "Error", data.messsage);
      }
    } catch (err) {}
  };

  useEffect(() => {
    refetch();
    getScanningList();
  }, [data, isLoading, isSuccess, refetch,filter]);

  const getRoleDisplayName = (roleNum) => {
    switch (roleNum) {
      case 1:
        return "Distributor";
      case 3:
        return "Retailer";
      case 5:
        return "Super Stockist";
      case 7:
        return "Factory";
      default:
        return "User";
    }
  };

  const getTransactionIcon = (item) => {
    if (item.credit === "Stock Out") {
      return <MoveRight className="w-4 h-4 text-blue-500" />;
    }
    return <MoveLeft className="w-4 h-4 text-green-500" />;
  };

  const getTransactionColor = (item) => {
    if (item.credit === "Stock Out") {
      return "text-blue-600 bg-blue-50 border-blue-200";
    }
    return "text-green-600 bg-green-50 border-green-200";
  };

  const EmptyState = () => (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="relative">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <Package className="w-10 h-10 text-gray-400" />
        </div>
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-orange-100 rounded-full flex items-center justify-center">
          <Search className="w-3 h-3 text-orange-500" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        No History Found
      </h3>
      <p className="text-gray-500 text-center max-w-sm mb-6">
        You haven't made any transactions yet. Your scanning history will appear
        here.
      </p>
    </div>
  );

  const LoadingSpinner = () => (
    <div className="fixed inset-0 z-[9999] bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-blue-100 rounded-full"></div>
        <div className="absolute top-0 left-0 w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
      <div className="mt-6 text-center">
        <p className="text-gray-900 text-lg font-semibold">Loading History</p>
        <p className="text-gray-500 text-sm mt-1">
          Please wait while we fetch your data...
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">

      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200 mr-2"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-gray-900">History</h1>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Popover className="relative">
                <Popover.Button disabled={true} className="p-2  rounded-full ">
                  <Filter className="w-5 h-5 text-gray-300" />
                </Popover.Button>

                <Popover.Panel className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-20">
                  <div className="flex flex-col space-y-1">
                    <button onClick={()=> setFilter('stockOut')} className="px-3 py-2 text-sm text-left text-gray-600 rounded">
                      Stock Out
                    </button>
                    <button onClick={()=> setFilter('stockIn')} className="px-3 py-2 text-sm text-left text-gray-600 rounded">
                      Stock In
                    </button>
                  </div>
                </Popover.Panel>
              </Popover>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {scanningHistory.length > 0 ? (
          <div className="space-y-3">
            {scanningHistory.map((item, i) => (
              <div
                key={i}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-all duration-200 hover:border-gray-300"
              >
                <div className="flex">
                  <div className="flex-1">
                    {role != 3 && (
                      <div className="flex items-start mb-3">
                        <Tag className="w-4 h-4 text-gray-400 mt-0.5 mr-2 flex-shrink-0" />
                        <p className="text-sm font-semibold text-gray-900 leading-tight">
                          {item?.productName}
                        </p>
                      </div>
                    )}

                    <div className="mb-3">
                      <h3 className="text-sm text-gray-900 mb-1">
                        {item.transactionRemark}
                      </h3>
                      {item.couponCode && (
                        <div className="inline-flex items-center px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-md">
                          <QrCode className="w-3 h-3 text-amber-600 mr-1" />
                          <span className="text-xs font-medium text-amber-700">
                            {item.couponCode}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className=" text-right flex-shrink-0">
                    {role == 3 && (
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                          {item.trans_id || "N/A"}
                        </p>
                        <div className="flex items-center justify-end">
                          <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                          <span className="text-lg font-bold text-green-600">
                            ₹{item.credit || 0}
                          </span>
                        </div>
                      </div>
                    )}

                    {role != 3 && (
                      <div
                        className={`inline-flex items-center px-2 py-2 rounded-lg border ${getTransactionColor(
                          item
                        )}`}
                      >
                        {getTransactionIcon(item)}
                        <span className="ml-2 text-sm font-semibold">
                          {item.credit == "Stock Out"
                            ? "Stock Out"
                            : item.credit || 0}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                {item.credit == "Stock Out" && (
                  <div className="mb-3 p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
                    <div className="flex items-center">
                      <User className="w-4 h-4 text-indigo-600 mr-2" />
                      <span className="text-sm text-indigo-800 font-medium">
                        Transferred to: {item?.transferToName}
                      </span>
                    </div>
                  </div>
                )}
                <div className="flex items-center text-gray-500">
                  <Calendar className="w-4 h-4 mr-1" />
                  <span className="text-sm">
                    {moment(item.dateCreated).format("DD MMM, hh:mm A")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </main>

      {isLoading && <LoadingSpinner />}
    </div>
  );
};

export default HistoryList;
