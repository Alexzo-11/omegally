'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const CATEGORIES = ['Fashion', 'Electronics', 'Phones & Tablets', 'Computers & Laptops', 'Home & Kitchen', 'Health & Beauty', 'Sports & Outdoors', 'Toys & Games', 'Baby & Kids', 'Books & Stationery', 'Automotive', 'Groceries', 'Jewelry', 'Shoes & Bags', 'Other'];

const inputStyle = { width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: '0.9rem', outline: 'none' };
const labelStyle = { display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text)' };

export default function NewProductPage() {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    title: '', description: '', price: '', discountPrice: '', deliveryFee: '', stock: '', category: 'Fashion', brand: '', isFeatured: false
  });
  
  const [variants, setVariants] = useState([]); // ✅ NEW STATE FOR VARIANTS
  const [images, setImages] = useState([]); 
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // ✅ VARIANT MANAGEMENT
  const handleAddVariant = () => {
    setVariants([...variants, { size: '', color: '', price: '', stock: '' }]);
  };

  const handleVariantChange = (index, field, value) => {
    const updated = [...variants];
    updated[index][field] = value;
    setVariants(updated);
  };

  const handleRemoveVariant = (index) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (images.length + files.length > 5) return alert('Maximum 5 images allowed');
    
    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const newImages = [...images];

      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/upload', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
        const data = await res.json();
        if (res.ok) newImages.push(data.url);
      }
      setImages(newImages);
    } catch (err) {
      setError('Image upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) return setError('Please upload at least 1 image');
    
    // If variants exist, ignore the main price/stock
    const hasVariants = variants.length > 0;
    if (!hasVariants && !form.price) return setError('Please enter a price or add variants');

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...form,
          price: hasVariants ? 0 : parseFloat(form.price),
          discountPrice: form.discountPrice ? parseFloat(form.discountPrice) : 0,
          deliveryFee: form.deliveryFee ? parseFloat(form.deliveryFee) : 0,
          stock: hasVariants ? 0 : parseInt(form.stock) || 0,
          images: images,
          isFeatured: form.isFeatured,
          variants: variants.map(v => ({
            size: v.size,
            color: v.color,
            price: parseFloat(v.price),
            stock: parseInt(v.stock) || 0,
          }))
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create product');
      router.push('/admin/products');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', paddingBottom: '80px', background: 'var(--bg)', minHeight: '100vh' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '0 24px' }}>
        
        <div style={{ marginBottom: '32px' }}>
          <Link href="/admin/products" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 500, marginBottom: '16px', textDecoration: 'none' }}>
            <i className="fas fa-arrow-left"></i> Back to Products
          </Link>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0 }}>Upload New Product</h1>
        </div>

        {error && <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ background: 'var(--bg-elevated)', padding: '32px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          
          {/* Images */}
          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>Product Images (Max 5) *</label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {images.map((img, i) => (
                <div key={i} style={{ position: 'relative', width: '72px', height: '72px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <img src={img} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <button type="button" onClick={() => setImages(images.filter((_, idx) => idx !== i))} style={{ position: 'absolute', top: 0, right: 0, background: 'var(--danger)', color: '#fff', border: 'none', width: '20px', height: '20px', cursor: 'pointer' }}>×</button>
                </div>
              ))}
              {images.length < 5 && (
                <button type="button" onClick={() => fileInputRef.current?.click()} style={{ width: '72px', height: '72px', borderRadius: '8px', border: '2px dashed var(--border)', background: 'var(--bg)', cursor: 'pointer' }}>
                  <i className="fas fa-plus"></i>
                </button>
              )}
            </div>
            <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
          </div>

          {/* Basic Info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
            <div><label style={labelStyle}>Product Title *</label><input name="title" value={form.title} onChange={handleChange} required style={inputStyle} /></div>
            <div><label style={labelStyle}>Brand</label><input name="brand" value={form.brand} onChange={handleChange} style={inputStyle} /></div>
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={labelStyle}>Description</label>
            <textarea name="description" rows="3" value={form.description} onChange={handleChange} style={{ ...inputStyle, resize: 'vertical' }} />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={labelStyle}>Category *</label>
            <select name="category" value={form.category} onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer' }}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* ✅ VARIANTS SECTION */}
          <div style={{ background: 'var(--bg)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Product Variants (Optional)</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>Add sizes and colors with different prices.</p>
              </div>
              <button type="button" onClick={handleAddVariant} style={{ padding: '8px 16px', background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}>
                <i className="fas fa-plus"></i> Add Variant
              </button>
            </div>

            {variants.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>No variants yet. This product will use the single base price below.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {variants.map((v, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: '8px', alignItems: 'center' }}>
                    <input placeholder="Size (e.g. M)" value={v.size} onChange={(e) => handleVariantChange(i, 'size', e.target.value)} style={inputStyle} required />
                    <input placeholder="Color (e.g. Red)" value={v.color} onChange={(e) => handleVariantChange(i, 'color', e.target.value)} style={inputStyle} required />
                    <input type="number" placeholder="Price (₦)" value={v.price} onChange={(e) => handleVariantChange(i, 'price', e.target.value)} style={inputStyle} required />
                    <input type="number" placeholder="Stock" value={v.stock} onChange={(e) => handleVariantChange(i, 'stock', e.target.value)} style={inputStyle} required />
                    <button type="button" onClick={() => handleRemoveVariant(i)} style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', border: 'none', width: '36px', height: '36px', borderRadius: '8px', cursor: 'pointer' }}>
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Base Price (Only used if no variants exist) */}
          {variants.length === 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div><label style={labelStyle}>Main Price (₦) *</label><input name="price" type="number" value={form.price} onChange={handleChange} required style={inputStyle} /></div>
              <div><label style={labelStyle}>Discount (₦)</label><input name="discountPrice" type="number" value={form.discountPrice} onChange={handleChange} style={inputStyle} /></div>
              <div><label style={labelStyle}>Delivery Fee (₦)</label><input name="deliveryFee" type="number" value={form.deliveryFee} onChange={handleChange} style={inputStyle} /></div>
              <div><label style={labelStyle}>Stock *</label><input name="stock" type="number" value={form.stock} onChange={handleChange} required style={inputStyle} /></div>
            </div>
          )}

          {/* Delivery Fee (always shown if variants exist) */}
          {variants.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <label style={labelStyle}>Delivery Fee (₦)</label>
              <input name="deliveryFee" type="number" value={form.deliveryFee} onChange={handleChange} style={inputStyle} />
            </div>
          )}

          {/* Feature toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', marginBottom: '24px' }}>
            <input type="checkbox" id="isFeatured" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)', cursor: 'pointer' }} />
            <label htmlFor="isFeatured" style={{ fontWeight: 700, cursor: 'pointer' }}>Feature this product on the homepage</label>
          </div>

          <button type="submit" className="btn-primary" disabled={loading || uploading} style={{ width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1.05rem' }}>
            {loading ? <><i className="fas fa-spinner fa-spin"></i> Publishing...</> : <><i className="fas fa-check-circle"></i> Publish Product</>}
          </button>
        </form>
      </div>
    </main>
  );
}