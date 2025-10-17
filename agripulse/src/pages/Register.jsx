import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, saveUserProfile } from '../services/firebase';
import RegionPicker from '../components/RegionPicker';
import emailjs from 'emailjs-com';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.min.css';

function Register() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [roleSelected, setRoleSelected] = useState(false);
  const [formData, setFormData] = useState({
    role: '',
    email: '',
    password: '',
    name: '',
    region: ''
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRoleSelect = (e) => {
    setFormData({ ...formData, role: e.target.value });
    setRoleSelected(true);
  };

  const sendWelcomeEmail = (userData) => {
    emailjs.send(
      'service_1dqlkli',
      'template_c7nqiat',
      {
        name: userData.name,
        role: userData.role,
        email: userData.email
      },
      '3i3XSAUWQtuSwoY4p'
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const { email, password, name, region, role } = formData;

    if (!email || !password || !name || !region || !role) {
      setError(t('register.errorRequired'));
      return;
    }

    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCred.user.uid;
      await saveUserProfile(uid, { ...formData, uid });
      sendWelcomeEmail(formData);
      navigate('/login');
    } catch (err) {
      setError(
        err.message.includes('email-already-in-use')
          ? t('register.errorExists')
          : `${t('register.errorGeneric')}: ${err.message}`
      );
    }
  };

  return (
    <div className="container d-flex justify-content-center align-items-center mt-5">
      <div className="card shadow p-4" style={{ maxWidth: '500px', width: '100%' }}>
        <h3 className="text-center mb-4">{t('register.title')}</h3>

        {!roleSelected ? (
          <div className="mb-4">
            <label className="form-label">{t('register.roleLabel')}</label>
            <select name="role" className="form-select" onChange={handleRoleSelect} required>
              <option value="">{t('register.selectRole')}</option>
              <option value="farmer">{t('form.farmer')}</option>
              <option value="buyer">{t('form.buyer')}</option>
            </select>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <div className="alert alert-danger">{error}</div>}

            <div className="mb-3">
              <label className="form-label">{t('form.email')}</label>
              <input
                type="email"
                name="email"
                className="form-control"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label">{t('form.password')}</label>
              <input
                type="password"
                name="password"
                className="form-control"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label">{t('form.name')}</label>
              <input
                type="text"
                name="name"
                className="form-control"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <RegionPicker formData={formData} setFormData={setFormData} />

            <button type="submit" className="btn btn-success w-100 mt-3">
              {t('form.register')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default Register;