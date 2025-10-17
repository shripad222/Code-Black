import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { auth, db } from '../services/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.min.css';

function Navbar() {

  const [user, setUser] = useState(null);
  const [role, setRole] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const snapshot = await get(ref(db, `users/${currentUser.uid}`));
        const profile = snapshot.val();
        if (profile?.role) {
          setRole(profile.role);
        }
      } else {
        setUser(null);
        setRole('');
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setRole('');
    navigate('/login');
  };

  const isAuthPage = location.pathname === '/login' || location.pathname === '/';

  const changeLanguage = (e) => {
    i18n.changeLanguage(e.target.value);
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-success">
      <div className="container-fluid">
        <Link
          className="navbar-brand"
          to={
            user
              ? role === 'farmer'
                ? '/farmer-dashboard'
                : '/dashboard'
              : '/'
          }
        >
          Agripulse
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto align-items-center">
            {/* 🌐 Language Toggler */}
            <li className="nav-item me-3">
              <select
                className="form-select form-select-sm"
                onChange={changeLanguage}
                value={i18n.language}
                aria-label="Language selector"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी</option>
                <option value="mr">मराठी</option>
                <option value="kok">कोंकणी</option>
              </select>
            </li>

            {user ? (
              <>
                {role === 'buyer' && (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link" to="/dashboard">{t('navbar.dashboard')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/marketplace">{t('navbar.marketplace')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/chat">{t('navbar.chat')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/buyer-analytics">{t('navbar.analytics')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/leaderboard">{t('navbar.leaderboard')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/knowledge-hub">{t('navbar.knowledgeHub')}</Link>
                    </li>
                  </>
                )}
                {role === 'farmer' && (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link" to="/farmer-dashboard">{t('navbar.dashboard')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/my-listings">{t('navbar.myListings')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/farmer-chat">{t('navbar.chat')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/smart-recommendations">{t('navbar.recommendations')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/farmer-leaderboard">{t('navbar.leaderboard')}</Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link" to="/knowledge-hub">{t('navbar.knowledgeHub')}</Link>
                    </li>
                  </>
                )}
                <li className="nav-item nav-link text-white">👤 {user.email}</li>
                <li className="nav-item">
                  <button className="btn btn-outline-light ms-2" onClick={handleLogout}>
                    {t('navbar.logout')}
                  </button>
                </li>
              </>
            ) : (
              isAuthPage && (
                <>
                  <li className="nav-item">
                    <Link className="btn btn-light me-2" to="/">{t('form.register')}</Link>
                  </li>
                  <li className="nav-item">
                    <Link className="btn btn-outline-light" to="/login">{t('form.login')}</Link>
                  </li>
                </>
              )
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;