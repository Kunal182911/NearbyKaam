import { Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./components/AppLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import BookingDetail from "./pages/BookingDetail.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Profile from "./pages/Profile.jsx";
import ProviderDetail from "./pages/ProviderDetail.jsx";
import Providers from "./pages/Providers.jsx";
import Signup from "./pages/Signup.jsx";
import VideoCall from "./pages/VideoCall.jsx";
import { useAuth } from "./context/AuthContext.jsx";


function ProviderRedirect({ children }) {
  const { isLoading, user } = useAuth();

  if (isLoading) return null;
  if (user?.role === "provider") return <Navigate to="/dashboard" replace />;
  return children;
}


export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<ProviderRedirect><Home /></ProviderRedirect>} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/providers" element={<ProviderRedirect><Providers /></ProviderRedirect>} />
        <Route path="/providers/:providerId" element={<ProviderRedirect><ProviderDetail /></ProviderRedirect>} />
        <Route
          path="/bookings/:bookingId"
          element={
            <ProtectedRoute>
              <BookingDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/video-call/:bookingId"
          element={
            <ProtectedRoute>
              <VideoCall />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
