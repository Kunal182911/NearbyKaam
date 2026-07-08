import { useAuth } from "../context/AuthContext.jsx";

import MyBookings from "./MyBookings.jsx";
import ProviderBookings from "./ProviderBookings.jsx";


export default function Dashboard() {
  const { user } = useAuth();

  if (user?.role === "provider") {
    return <ProviderBookings />;
  }

  return <MyBookings />;
}
