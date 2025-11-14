import { format } from 'date-fns';
import { DollarSign, UserPlus } from 'lucide-react';

export default function RecentActivity({ transactions, users }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent Transactions */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold">Recent Payouts</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {transactions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No recent transactions</p>
          ) : (
            transactions.map((txn, idx) => (
              <div key={idx} className="p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-green-100">
                      <DollarSign className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{txn.influencerName || 'N/A'}</p>
                      <p className="text-xs text-gray-500">{txn.trans_id || txn.couponCode}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-green-600">
                      +₹{(txn.credit || 0).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {txn.dateCreated ? format(new Date(txn.dateCreated), 'MMM dd, HH:mm') : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent Users */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b">
          <h3 className="text-lg font-semibold">Recent Users</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {users.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No recent users</p>
          ) : (
            users.map((user, idx) => (
              <div key={idx} className="p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-blue-100">
                      <UserPlus className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{user.name || user.mobileNo}</p>
                      <p className="text-xs text-gray-500">{user.influencerType || 'User'} • {user.mobileNo}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block px-2.5 py-1 text-xs font-medium rounded ${
                      user.status === 'Approved'
                        ? 'bg-green-100 text-green-800'
                        : user.status === 'Pending'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {user.status || 'Unknown'}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      {user.dateCreated ? format(new Date(user.dateCreated), 'MMM dd, HH:mm') : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
