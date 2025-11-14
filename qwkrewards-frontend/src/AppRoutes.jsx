import React, { useEffect } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import Registration from "./pages/Registration";
import HistoryList from "./components/HistoryList/History";
import PaymentProcess from "./pages/PaymentProcess";
import { useSelector, useDispatch } from "react-redux";
import { setQR, clearQR } from "./store/feature/qrSlice";
const AppRoutes = ({ user, login, logout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const qr = useSelector((state) => state.qr.scannedQR);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const scannedQR = params.get("qr");
    if (scannedQR) {
      dispatch(setQR(scannedQR));
      if (user) {
        navigate("/dashboard");
      }
    }
  }, [location, user, navigate]);

  const handleLogin = (userData) => {
    login(userData);
    navigate("/dashboard");
  };
  const PrivateRoute = ({ user, children }) => {
    return user ? children : <Navigate to="/login" replace />;
  };
  const handleLogout = () => {
    logout();
    dispatch(clearQR());
  };

  return (
    <Routes>
      <Route path="/" element={<LoginPage onLogin={handleLogin} />} />
      <Route
        path="/dashboard"
        element={
          user ? (
            <DashboardPage user={user} onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/historyList"
        element={
          <PrivateRoute user={user}>
            <HistoryList />
          </PrivateRoute>
        }
      />
      <Route
        path="/paymentProcess"
        element={
          <PrivateRoute user={user}>
            <PaymentProcess />
          </PrivateRoute>
        }
      />
      <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
    </Routes>
  );
};

export default AppRoutes;
