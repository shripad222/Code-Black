import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { getUserProfile, auth } from '../services/firebase';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.min.css';

function Login() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const userCred = await signInWithEmailAndPassword(auth, formData.email, formData.password);
      const uid = userCred.user.uid;
      const profile = await getUserProfile(uid);

      if (!profile || !profile.role) {
        setError(t('login.roleError'));
        return;
      }

      navigate(profile.role === 'farmer' ? '/farmer-dashboard' : '/dashboard');
    } catch (err) {
      setError(t('login.failed') + ': ' + err.message);
    }
  };

  return (
    <div className="container d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
      <div className="card shadow-sm p-4" style={{ maxWidth: '400px', width: '100%' }}>
        <h3 className="text-center mb-4">🔐 {t('login.title')}</h3>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="mb-3">
            <label htmlFor="email" className="form-label">{t('login.emailLabel')}</label>
            <input
              type="email"
              name="email"
              id="email"
              className="form-control"
              placeholder={t('login.emailPlaceholder')}
              required
              onChange={handleChange}
            />
          </div>

          <div className="mb-3">
            <label htmlFor="password" className="form-label">{t('login.passwordLabel')}</label>
            <input
              type="password"
              name="password"
              id="password"
              className="form-control"
              placeholder={t('login.passwordPlaceholder')}
              required
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="btn btn-primary w-100">{t('login.button')}</button>
        </form>

        <div className="text-center mt-3">
          <small>
            {t('login.signupPrompt')}{' '}
            <Link to="/" className="text-success fw-bold">{t('login.signupLink')}</Link>
          </small>
        </div>
      </div>
    </div>
  );
}

export default Login;