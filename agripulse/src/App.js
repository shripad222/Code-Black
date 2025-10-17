import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import BuyerDashboard from './pages/BuyerDashboard';
import FarmerDashboard from './components/FarmerDashboard';
import Marketplace from './pages/Marketplace';
import BuyerMarketplace from './pages/BuyerMarketplace';
import Chat from './pages/Chat';
import FarmerChat from './pages/FarmerChat';
import BuyerAnalytics from './pages/BuyerAnalytics';
import FarmerLeaderboard from './pages/FarmerLeaderboard';
import Leaderboard from './pages/Leaderboard';
import KnowledgeHub from './pages/KnowledgeHub';
import MyListings from './components/MyListings';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import FarmerRecommendations from './pages/FarmerRecommendations';
import '../src/i18n';

function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Register />} />
        <Route path="/login" element={<Login />} />

        {/* Buyer Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <BuyerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/smart-recommendations"
          element={
            <ProtectedRoute>
              <FarmerRecommendations />
            </ProtectedRoute>
          }
        />

        <Route
          path="/buyer-marketplace"
          element={
            <ProtectedRoute>
              <BuyerMarketplace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <Chat />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buyer-analytics"
          element={
            <ProtectedRoute>
              <BuyerAnalytics />
            </ProtectedRoute>
          }
        />

        {/* Farmer Protected Routes */}
        <Route
          path="/farmer-dashboard"
          element={
            <ProtectedRoute>
              <FarmerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/marketplace"
          element={
            <ProtectedRoute>
              <Marketplace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/farmer-chat"
          element={
            <ProtectedRoute>
              <FarmerChat />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-listings"
          element={
            <ProtectedRoute>
              <MyListings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/farmer-leaderboard"
          element={
            <ProtectedRoute>
              <FarmerLeaderboard />
            </ProtectedRoute>
          }
        />

        {/* Shared Routes */}
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <Leaderboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/knowledge-hub"
          element={
            <ProtectedRoute>
              <KnowledgeHub />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;