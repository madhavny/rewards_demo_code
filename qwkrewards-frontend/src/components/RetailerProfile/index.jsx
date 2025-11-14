import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

const RetailerProfile = ({ userDetail }) => {
  let initials = "";
  const Avatar = ({ src, alt, size = "lg", initials, className = "  " }) => {
    const sizeClasses = {
      sm: "w-8 h-8 text-sm",
      md: "w-16 h-16 text-3xl font-mono ",
      lg: "w-20 h-20 text-2xl",
      xl: "w-24 h-24 text-3xl",
    };

    return (
      <div
        className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-violet-50 to-blue-100 flex items-center justify-center ${className}`}
      >
        <span className="font-semibold text-blue-800">{initials || "N/A"}</span>
      </div>
    );
  };

  const getInitials = (fullName) => {
    if (!fullName || typeof fullName !== "string") return "NA";
    return fullName
      .split(" ")
      .map((fullName) => fullName.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatCurrency = (amount) => {
    return `₹${amount?.toLocaleString("en-IN")}`;
  };

  return (
    <div className="bg-white mb-6 rounded-lg shadow-sm relative">
      <div className="absolute -top-9 left-1/2 transform -translate-x-1/2">
        <Avatar
          src={userDetail?.avatarUrl}
          alt={userDetail.name ? userDetail.name : userDetail.uniqueId}
          size="md"
          initials={getInitials(userDetail?.name)}
          className="ring-4 ring-blue-100 rounded-full shadow-md"
        />
      </div>

      <div className="pt-8 pb-2 text-center">
        <h1 className="text-2xl font-bold text-gray-900">
          {userDetail.name ? userDetail.name : userDetail.uniqueId}
        </h1>

        <div className="mt-2 inline-flex items-center px-3 py-1 bg-gray-100 border-1 border-gray-300 rounded-sm">
          <span className="text-gray-600 text-sm">{userDetail?.mobileNo}</span>
        </div>
      </div>
      {userDetail.type == 3 && (
        <div className={` grid grid-cols-2 gap-2 m-2`}>
          <div className="bg-blue-50 border-1 border-blue-300 pl-4 pr-4 rounded-sm">
            {" "}
            <p className="text-gray-600 text-sm pt-1">Total Scanned</p>{" "}
            <p className="text-3xl font-bold text-gray-900 font-stretch-125% font-mono">
              {userDetail?.totalScan}
            </p>
          </div>
          <div className="bg-green-100 border-1 border-green-300 rounded-sm pl-4 pr-4">
            <p className="text-gray-600 text-sm pt-1 ">Total Earned</p>
            <p className="text-3xl font-bold text-gray-900 font-mono ">
              {formatCurrency(userDetail?.totalEarnings)}
            </p>
          </div>
        </div>
      )}
      {userDetail.type != 3 && (
        <div className={`grid ${userDetail.type != 7 ? "grid-cols-2" : ""} gap-2 m-2`}>
          {userDetail.type != 7 && (
            <div className=" bg-green-50 border-1 border-green-300 pl-4 pr-4 rounded-sm flex flex-row justify-between items-center">
              <div>
                <p className="text-gray-600 text-sm pt-1">Stock In</p>{" "}
                <p className="text-3xl font-bold text-gray-900 font-stretch-125% font-mono">
                  {userDetail?.totalStockIn}
                </p>
              </div>
              <ArrowDownLeft className="text-green-600 stroke-3 w-8 h-8 " />
            </div>
          )}
          <div className="bg-blue-50 border-1 border-blue-300  rounded-sm pl-4 pr-4 flex flex-row justify-between items-center">
            <div>
              <p className="text-gray-600 text-sm pt-1">Stock Out</p>
              <p className="text-3xl font-bold text-gray-900 font-mono ">
                {userDetail?.totalStockOut}
              </p>
            </div>
            <ArrowUpRight className="text-blue-600 stroke-3 w-8 h-8 " />
          </div>
        </div>
      )}
    </div>
  );
};

export default RetailerProfile;
