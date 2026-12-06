'use client';

import { useState, useEffect, useRef } from 'react';

export default function AdminAdsPage() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: '', description: '', linkUrl: '/products' });
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef(null);

  const fetchAds = async () => {
    try {
      const res = await fetch('/api/ads');
      const data = await res.json();
      setAds(data.ads || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAds();
  }, []);

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setImageUrl(data.url);
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imageUrl) return alert('Please upload an ad image');
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/ads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...form, imageUrl }),
      });
      if (!res.ok) throw new Error('Failed to create ad');
      setForm({ title: '', description: '', linkUrl: '/products' });
      setImageUrl('');
      fetchAds();
    } catch (err) {
      alert(err.message);
    }
  };

  // ✅ DELETE AD
  const handleDeleteAd = async (id) => {
    if (!confirm('Delete this ad? This cannot be undone.')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/ads/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to delete ad');
      setAds(prev => prev.filter(ad => ad._id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '40px 24px' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '8px' }}>Manage Ads</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Upload and manage promotional banners.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', alignItems: 'start' }} className="admin-ads-grid">
        
        <form onSubmit={handleSubmit} style={{ background: 'var(--bg-elevated)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Upload New Ad</h3>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '8px', fontSize: '0.9rem' }}>Ad Image *</label>
            {!imageUrl ? (
              <div onClick={() => fileInputRef.current?.click()} style={{ border: '2px dashed var(--border)', borderRadius: '8px', padding: '30px 20px', textAlign: 'center', cursor: 'pointer', background: 'var(--bg)' }}>
                {uploading ? <i className="fas fa-spinner fa-spin" style={{ fontSize: '1.5rem', color: 'var(--primary)' }}></i> : (
                  <>
                    <i className="fas fa-image" style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '8px' }}></i>
                    <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Click to upload</p>
                  </>
                )}
              </div>
            ) : (
              <div style={{ position: 'relative' }}>
                <img src={imageUrl} alt="Preview" style={{ width: '100%', borderRadius: '8px', border: '1px solid var(--border)' }} />
                <button type="button" onClick={() => setImageUrl('')} style={{ position: 'absolute', top: '8px', right: '8px', background: 'var(--danger)', color: '#fff', border: 'none', borderRadius: '50%', width: '28px', height: '28px', cursor: 'pointer' }}>×</button>
              </div>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" onChange={(e) => handleFileUpload(e.target.files?.[0])} style={{ display: 'none' }} />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '0.9rem' }}>Ad Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Summer Sale" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '0.9rem' }}>Subtitle</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Up to 50% off" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
            <i className="fas fa-plus"></i> Publish Ad
          </button>
        </form>

        <div>
          <h3 style={{ fontWeight: 700, marginBottom: '20px' }}>Active Ads ({ads.length})</h3>
          {loading ? <p>Loading...</p> : ads.length === 0 ? <p style={{ color: 'var(--text-secondary)' }}>No ads yet.</p> : (
            <div style={{ display: 'grid', gap: '12px' }}>
              {ads.map(ad => (
                <div key={ad._id} style={{ background: 'var(--bg-elevated)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <img src={ad.imageUrl} alt={ad.title} style={{ width: '100px', height: '60px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{ad.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ad.description}</div>
                  </div>
                  <button onClick={() => handleDeleteAd(ad._id)} style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', border: 'none', width: '36px', height: '36px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <i className="fas fa-trash" style={{ fontSize: '0.85rem' }}></i>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style jsx global>{`
        @media (max-width: 768px) {
          .admin-ads-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}