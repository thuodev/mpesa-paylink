import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Login from "./pages/Login.jsx";
import NewLink from "./pages/NewLink.jsx";
import Pay from "./pages/Pay.jsx";
import Register from "./pages/Register.jsx";
import LinkDetail from "./pages/LinkDetails.jsx";
import Account from "./pages/Account.jsx";
import EditProfile from "./pages/EditProfile.jsx";
import ChangePassword from "./pages/ChangePassword.jsx";
import Landing from "./pages/Landing.jsx";
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/pay/:slug" element={<Pay />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/links/new" element={<NewLink />} />
          <Route path="/links/:id" element={<LinkDetail />} />
          <Route path="/account" element={<Account />} />
          <Route path="/account/profile" element={<EditProfile />} />
          <Route path="/account/password" element={<ChangePassword />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
