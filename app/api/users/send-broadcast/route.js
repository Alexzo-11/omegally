// app/api/users/send-broadcast/route.js
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { connectToDatabase } from '@/lib/mongoose';
import User from '@/models/User';
import { verifyToken } from '@/lib/jwt';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM_EMAIL || 'orders@omegally.store';

export async function POST(req) {
  try {
    await connectToDatabase();

    // 1. Auth – admin only
    const token = req.headers.get('authorization')?.split(' ')[1];
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }
    const admin = await User.findById(decoded.id);
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    // 2. Get request body
    const { subject, message } = await req.json();
    if (!subject || !message) {
      return NextResponse.json({ error: 'Subject and message are required' }, { status: 400 });
    }

    // 3. Fetch all customers (exclude admins)
    const customers = await User.find({ role: 'user' }).select('email name').lean();
    const recipients = customers.filter((c) => c.email);

    if (recipients.length === 0) {
      return NextResponse.json({ error: 'No customers with email found' }, { status: 400 });
    }

    // 4. Send emails (in batches of 50 to avoid Resend limits)
    const BATCH_SIZE = 50;
    let sentCount = 0;
    const errors = [];

    for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
      const batch = recipients.slice(i, i + BATCH_SIZE);

      const emailPromises = batch.map((user) =>
        resend.emails.send({
          from: FROM,
          to: user.email,
          subject,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background:#f8fafc;">
              <div style="background:#ffffff; border-radius: 12px; padding: 28px;">
                <h1 style="color:#2563EB; margin:0 0 12px; font-size: 24px;">Omegally</h1>
                <p style="color:#0F172A; font-size: 16px; line-height: 1.6;">${message.replace(/\n/g, '<br />')}</p>
                <p style="color:#64748b; font-size: 13px; margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
                  — The Omegally Team<br/>
                  <a href="https://omegally.store" style="color:#2563EB;">www.omegally.store</a>
                </p>
              </div>
            </div>
          `,
        }).catch((err) => {
          errors.push({ email: user.email, error: err.message });
        })
      );

      const results = await Promise.all(emailPromises);
      sentCount += results.filter((r) => r && r.data).length;
    }

    return NextResponse.json({
      success: true,
      sentCount,
      failedCount: errors.length,
      errors: errors.slice(0, 5),
    });
  } catch (error) {
    console.error('Broadcast error:', error);
    return NextResponse.json({ error: error.message || 'Failed to send broadcast' }, { status: 500 });
  }
}