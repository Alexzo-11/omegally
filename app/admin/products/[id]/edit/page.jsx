'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';

const CATEGORIES = [
  'Fashion', 'Electronics', 'Phones & Tablets', 'Computers & Laptops', 
  'Home & Kitchen', 'Health & Beauty', 'Sports & Outdoors', 'Toys & Games', 
  'Baby & Kids', 'Books & Stationery', 'Automotive', 'Groceries', 
  'Jewelry', 'Shoes & Bags', 'Other'
];

const inputStyle = { width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: '0.9rem', outline: 'none' };
const labelStyle = { display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '0.85rem', color: 'var(--text)' };

export default function EditProductPage() {
  const router = useRouter();
  const { id } = useParams();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    title: '', description: '', price: '', discountPrice: '', deliveryFee: '', stock: '', category: 'Fashion', brand: '', isFeatured: false
  });
  
  const [variants, setVariants] = useState([]); // ✅ Variants state
  const [images, setImages] = useState([]); 
  const [videoUrl, setVideoUrl] = useState(''); 
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  // Fetch existing product
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await fetch(`/api/products/${id}`);
        if (!res.ok) throw new Error('Product not found');
        const data = await res.json();

        setForm({
          title: data.title || '',
          description: data.description || '',
          price: data.price || '',
          discountPrice: data.discountPrice || '',
          deliveryFee: data.deliveryFee || '',
          stock: data.stock || '',
          category: data.category || 'Fashion',
          brand: data.brand || '',
          isFeatured: data.isFeatured || false
        });
        setImages(data.images || []);
        setVideoUrl(data.videoUrl || '');
        setVariants(data.variants || []); // ✅ Load existing variants
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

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
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        const data = await res.json();
        if (res.ok) newImages.push(data.url);
      }
      setImages(newImages);
    } catch (err) {
      setError('Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) return setError('Please upload at least 1 image');

    const hasVariants = variants.length > 0;
    if (!hasVariants && !form.price) return setError('Enter a main price or add variants');

    setError('');
    setSaving(true);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...form,
          price: hasVariants ? 0 : parseFloat(form.price) || 0,
          discountPrice: form.discountPrice ? parseFloat(form.discountPrice) : 0,
          deliveryFee: form.deliveryFee ? parseFloat(form.deliveryFee) : 0,
          stock: hasVariants ? 0 : parseInt(form.stock) || 0,
          images: images,
          videoUrl: videoUrl,
          isFeatured: form.isFeatured,
          variants: variants.map(v => ({
            size: v.size,
            color: v.color,
            price: parseFloat(v.price),
            stock: parseInt(v.stock) || 0,
          }))
        }),
      });

      if (!res.ok) throw new Error('Failed to update product');
      router.push('/admin/products');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '100px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '16px' }}></i>
        <p>Loading product details...</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBottom: '80px', maxWidth: '1000px' }}>
      
      <div style={{ marginBottom: '32px' }}>
        <Link href="/admin/products" className="btn btn-sm btn-ghost" style={{ paddingLeft: 0, marginBottom: '16px', color: 'var(--text-secondary)' }}>
          <i className="fas fa-arrow-left"></i> Back to Catalog
        </Link>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '8px' }}>Edit Product</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Update the details below to modify this item in your storefront.</p>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '16px', borderRadius: 'var(--radius-sm)', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <i className="fas fa-exclamation-circle"></i> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '32px', alignItems: 'start' }} className="edit-product-form">
        
        {/* LEFT: Media */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>Product Images</h3>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
              {images.map((img, i) => (
                <div key={i} style={{ position: 'relative', width: '70px', height: '70px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <img src={img} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <button type="button" onClick={() => setImages(images.filter((_, idx) => idx !== i))} style={{ position: 'absolute', top: 0, right: 0, background: 'rgba(239,68,68,0.9)', color: '#fff', border: 'none', width: '22px', height: '22px', cursor: 'pointer', borderRadius: '0 0 0 8px' }}>
                    <i className="fas fa-times" style={{ fontSize: '0.7rem' }}></i>
                  </button>
                </div>
              ))}
              {images.length < 5 && (
                <button type="button" onClick={() => fileInputRef.current?.click()} style={{ width: '70px', height: '70px', borderRadius: '10px', border: '2px dashed var(--border)', background: 'var(--bg)', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                  <i className="fas fa-plus" style={{ fontSize: '1.2rem' }}></i>
                </button>
              )}
            </div>
            <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
            {uploading && <p style={{ fontSize: '0.8rem', color: 'var(--primary)' }}>Uploading...</p>}
          </div>

          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>Video / GIF</h3>
            <input name="videoUrl" className="input" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="Paste video or GIF URL..." />
          </div>
        </div>

        {/* RIGHT: Details & Variants */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          <div className="card" style={{ padding: '32px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '24px' }}>Basic Details</h3>
            
            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle}>Product Title *</label>
              <input name="title" value={form.title} onChange={handleChange} required style={inputStyle} />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle}>Description</label>
              <textarea name="description" rows="4" value={form.description} onChange={handleChange} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={labelStyle}>Brand</label>
                <input name="brand" value={form.brand} onChange={handleChange} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Category *</label>
                <select name="category" value={form.category} onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer' }}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Variants Section */}
          <div className="card" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Product Variants</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0 0' }}>Optional. Add sizes & colors with individual prices.</p>
              </div>
              <button type="button" onClick={handleAddVariant} style={{ padding: '8px 16px', background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}>
                <i className="fas fa-plus"></i> Add Variant
              </button>
            </div>

            {variants.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                {variants.map((v, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: '8px', alignItems: 'center' }}>
                    <input placeholder="Size" value={v.size} onChange={(e) => handleVariantChange(i, 'size', e.target.value)} style={inputStyle} required />
                    <input placeholder="Color" value={v.color} onChange={(e) => handleVariantChange(i, 'color', e.target.value)} style={inputStyle} required />
                    <input type="number" placeholder="Price (₦)" value={v.price} onChange={(e) => handleVariantChange(i, 'price', e.target.value)} style={inputStyle} required />
                    <input type="number" placeholder="Stock" value={v.stock} onChange={(e) => handleVariantChange(i, 'stock', e.target.value)} style={inputStyle} required />
                    <button type="button" onClick={() => handleRemoveVariant(i)} style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', border: 'none', width: '36px', height: '36px', borderRadius: '8px', cursor: 'pointer' }}>
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Base Price (only when no variants) */}
            {variants.length === 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div><label style={labelStyle}>Main Price (₦) *</label><input name="price" type="number" value={form.price} onChange={handleChange} required style={inputStyle} /></div>
                <div><label style={labelStyle}>Discount (₦)</label><input name="discountPrice" type="number" value={form.discountPrice} onChange={handleChange} style={inputStyle} /></div>
                <div><label style={labelStyle}>Delivery Fee (₦)</label><input name="deliveryFee" type="number" value={form.deliveryFee} onChange={handleChange} style={inputStyle} /></div>
                <div><label style={labelStyle}>Stock *</label><input name="stock" type="number" value={form.stock} onChange={handleChange} required style={inputStyle} /></div>
              </div>
            )}

            {variants.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>Delivery Fee (₦)</label>
                <input name="deliveryFee" type="number" value={form.deliveryFee} onChange={handleChange} style={inputStyle} />
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', marginBottom: '24px' }}>
              <input type="checkbox" id="isFeatured" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} style={{ width: '22px', height: '22px', accentColor: 'var(--primary)', cursor: 'pointer' }} />
              <div>
                <label htmlFor="isFeatured" style={{ fontWeight: 700, cursor: 'pointer', display: 'block', margin: 0 }}>Feature this product</label>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Show this item on the homepage.</span>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={saving} style={{ width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1rem' }}>
              {saving ? <><i className="fas fa-spinner fa-spin"></i> Saving Changes...</> : <><i className="fas fa-check"></i> Update Product</>}
            </button>
          </div>
        </div>
      </form>

      <style jsx global>{`
        @media (max-width: 900px) {
          .edit-product-form { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}