import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { checkAuth } from "./authSlice";

// Pages & Components
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Homepage from "./pages/Homepage";
import PracticePage from "./pages/PracticePage";
import ProblemPage from "./pages/ProblemPage";
import ProfilePage from "./pages/ProfilePage";
import AdminPanel from "./components/AdminPanel";
import Admin from "./pages/Admin";
import AdminVideo from "./components/AdminVideo";
import AdminDelete from "./components/AdminDelete";
import AdminUpload from "./components/AdminUpload";
import AdminUpdate from "./components/AdminUpdate";

// Protected Route Component
const ProtectedRoute = ({ isAuthenticated, children }) => {
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
};

// Admin Route Component
const AdminRoute = ({ isAuthenticated, user, children }) => {
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (user?.role !== "admin") {
    return <Navigate to="/" replace />;
  }
  return children;
};

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, user, authChecked } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-blue-500"></span>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public / Auth Routes */}
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/signup" element={isAuthenticated ? <Navigate to="/" replace /> : <Signup />} />

      {/* Protected User Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <Homepage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/practice"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <PracticePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/problem/:problemId"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <ProblemPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile/:username"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <ProfilePage defaultEditOpen />
          </ProtectedRoute>
        }
      />

      {/* Protected Admin Routes */}
      <Route
        path="/admin"
        element={
          <AdminRoute isAuthenticated={isAuthenticated} user={user}>
            <Admin />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/create"
        element={
          <AdminRoute isAuthenticated={isAuthenticated} user={user}>
            <AdminPanel />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/update"
        element={
          <AdminRoute isAuthenticated={isAuthenticated} user={user}>
            <AdminUpdate />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/update/:problemId"
        element={
          <AdminRoute isAuthenticated={isAuthenticated} user={user}>
            <AdminPanel />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/delete"
        element={
          <AdminRoute isAuthenticated={isAuthenticated} user={user}>
            <AdminDelete />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/video"
        element={
          <AdminRoute isAuthenticated={isAuthenticated} user={user}>
            <AdminVideo />
          </AdminRoute>
        }
      />
      <Route
        path="/admin/upload/:problemId"
        element={
          <AdminRoute isAuthenticated={isAuthenticated} user={user}>
            <AdminUpload />
          </AdminRoute>
        }
      />

      {/* Catch-all fallback */}
      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />}
      />
    </Routes>
  );
}

export default App;
