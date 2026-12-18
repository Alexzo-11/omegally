'use client';

import { useEffect, useState } from 'react';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Broadcast form state
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [subject, setSubject] = useState('Exclusive Offer from Omegally!');
  const [message, setMessage] = useState(
    'Hello! We have new arrivals and exclusive deals just for you. Shop now at omegally.store!'
  );

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/users', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setCustomers(data.users || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCustomers();
  }, []);

  const sendEmailToAll = async () => {
    if (!subject.trim() || !message.trim()) {
      return alert('Please enter both a subject and a message.');
    }

    if (
      !confirm(
        `Are you sure you want to send this email to all ${customers.length} customers?`
      )
    )
      return;

    setSending(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/users/send-broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subject, message }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send emails');

      alert(`✅ Broadcast email sent to ${data.sentCount || customers.length} customers!`);
      setShowBroadcast(false);
    } catch (err) {
      alert(`❌ Error: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <main style={{ paddingTop: 'calc(var(--nav-height) + 40px)', paddingBottom: '80px', background: 'var(--bg)', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 24px' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Customers</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              {customers.length} registered user{customers.length !== 1 ? 's' : ''}.
            </p>
          </div>
          <button
            onClick={() => setShowBroadcast(true)}
            disabled={sending || customers.length === 0}
            style={{
              background: '#4F46E5',
              color: '#fff',
              border: 'none',
              padding: '12px 20px',
              borderRadius: '100px',
              fontWeight: 600,
              cursor: sending || customers.length === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              opacity: sending || customers.length === 0 ? 0.6 : 1,
            }}
          >
            <i className="fas fa-envelope"></i> Email All Customers
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
            <i className="fas fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '16px' }}></i>
            <p>Loading customers...</p>
          </div>
        ) : customers.length === 0 ? (
          <div style={{ background: 'var(--bg-elevated)', border: '1px dashed var(--border)', borderRadius: '16px', textAlign: 'center', padding: '60px 20px' }}>
            <i className="fas fa-users" style={{ fontSize: '2.5rem', color: 'var(--text-tertiary)', marginBottom: '16px' }}></i>
            <h3 style={{ fontWeight: 700 }}>No customers yet</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Customers will appear here after they register.</p>
          </div>
        ) : (
          <div style={{ background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border)', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                <thead style={{ background: 'var(--bg)' }}>
                  <tr>
                    <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Name</th>
                    <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Email</th>
                    <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Phone</th>
                    <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c._id} style={{ borderTop: '1px solid var(--border)' }}>
                      <td style={{ padding: '16px', fontWeight: 600 }}>{c.name}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{c.email}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>{c.phone || 'N/A'}</td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Broadcast Modal */}
        {showBroadcast && (
          <div
            onClick={(e) => e.target === e.currentTarget && setShowBroadcast(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              zIndex: 1000,
            }}
          >
            <div
              style={{
                background: 'var(--bg-elevated)',
                borderRadius: '16px',
                maxWidth: '540px',
                width: '100%',
                padding: '28px',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-xl)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0 }}>Email All Customers</h2>
                <button
                  onClick={() => setShowBroadcast(false)}
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: '50%',
                    width: '34px',
                    height: '34px',
                    cursor: 'pointer',
                    color: 'var(--text)',
                  }}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                This will send an email to all <strong>{customers.length}</strong> registered customers.
              </p>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '0.85rem' }}>Subject</label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text)',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '0.85rem' }}>Message</label>
                <textarea
                  rows="5"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text)',
                    fontSize: '0.9rem',
                    outline: 'none',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={sendEmailToAll}
                  disabled={sending}
                  style={{
                    flex: 1,
                    background: '#4F46E5',
                    color: '#fff',
                    border: 'none',
                    padding: '14px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: sending ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    opacity: sending ? 0.6 : 1,
                  }}
                >
                  {sending ? (
                    <><i className="fas fa-spinner fa-spin"></i> Sending...</>
                  ) : (
                    <><i className="fas fa-paper-plane"></i> Send to All ({customers.length})</>
                  )}
                </button>
                <button
                  onClick={() => setShowBroadcast(false)}
                  disabled={sending}
                  style={{
                    padding: '14px 24px',
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    color: 'var(--text)',
                    fontWeight: 600,
                    cursor: sending ? 'not-allowed' : 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}