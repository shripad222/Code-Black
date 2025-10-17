import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { useTranslation } from 'react-i18next';

function LocationSelector({ onLocationSelect }) {
  const [position, setPosition] = useState(null);

  useMapEvents({
    click(e) {
      setPosition(e.latlng);
      onLocationSelect(e.latlng);
    }
  });

  return position ? <Marker position={position} /> : null;
}

function RegionPicker({ formData, setFormData }) {
  const [searchQuery, setSearchQuery] = useState('');
  const { t } = useTranslation();

  const handleSearch = async () => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${searchQuery}`);
      const data = await res.json();
      if (data[0]) {
        const { lat, lon, display_name } = data[0];
        setFormData({ ...formData, region: display_name, lat, lng: lon });
      }
    } catch (error) {
      console.error('Region search failed:', error);
    }
  };

  const handleMapClick = (latlng) => {
    setFormData({
      ...formData,
      region: `${t('regionPicker.lat')}: ${latlng.lat}, ${t('regionPicker.lng')}: ${latlng.lng}`,
      lat: latlng.lat,
      lng: latlng.lng
    });
  };

  return (
    <div className="mb-3">
      <label className="form-label">{t('regionPicker.label')}</label>
      <div className="d-flex">
        <input
          type="text"
          className="form-control me-2"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('regionPicker.searchPlaceholder')}
        />
        <button type="button" className="btn btn-outline-primary" onClick={handleSearch}>
          {t('regionPicker.searchButton')}
        </button>
      </div>

      <div className="mt-3" style={{ height: '300px' }}>
        <MapContainer center={[15.2993, 74.124]} zoom={6} style={{ height: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <LocationSelector onLocationSelect={handleMapClick} />
        </MapContainer>
      </div>

      {formData.region && (
        <div className="mt-2 text-success">
          {t('regionPicker.selected')}: <strong>{formData.region}</strong>
        </div>
      )}
    </div>
  );
}

export default RegionPicker;