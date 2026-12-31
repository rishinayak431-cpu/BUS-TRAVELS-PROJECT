import React, { useState } from 'react';
import {
  FaShieldHalved,
  FaHeadset,
  FaWifi,
  FaBolt,
  FaCircleCheck,
  FaMapLocationDot,
} from 'react-icons/fa6';
import { api } from '../../api/client';

const serviceItems = [
  {
    icon: FaShieldHalved,
    title: 'Safety Guarantee',
    desc: 'Verified operators, emergency exits, sanitized cabins, and real-time seat protection.',
  },
  {
    icon: FaMapLocationDot,
    title: 'Live Tracking',
    desc: 'Clear boarding and drop-off points with accurate schedules across every route.',
  },
  {
    icon: FaBolt,
    title: 'Instant Fare Engine',
    desc: 'Server-validated pricing with automatic service fee and promo code calculations.',
  },
  {
    icon: FaWifi,
    title: 'Onboard Comfort',
    desc: 'AC Deluxe, Sleeper, Tourist, and Electric coaches with WiFi and charging ports.',
  },
  {
    icon: FaHeadset,
    title: '24x7 Customer Support',
    desc: 'Reach our support team anytime using the form below or our helpline number.',
  },
  {
    icon: FaCircleCheck,
    title: 'One-Click Cancellation',
    desc: 'Cancel reservations easily from My Tickets and immediately free your seats.',
  },
];

const Services = () => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const res = await api.submitContact(form);
      setSuccessMsg(res.message);
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4 space-y-12">
      <div className="space-y-2 max-w-2xl">
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
          Services &amp; Support
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Everything you need for a smooth bus journey—backed by our FastAPI support desk.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {serviceItems.map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-3 shadow-sm hover:border-violet-500/60 transition-colors"
          >
            <div className="w-11 h-11 rounded-lg bg-violet-600/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Icon className="text-xl" />
            </div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {title}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {desc}
            </p>
          </div>
        ))}
      </div>

      {/* Contact Form (persisted in SQLite) */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-sm max-w-2xl">
        <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 mb-1">
          Send Us a Message
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-5">
          Messages are stored securely in the SQLite database via <code className="font-mono">POST /api/contact</code>.
        </p>

        {successMsg && (
          <div className="mb-4 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm">
            {successMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Your Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Priya Nair"
                className="w-full h-10 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="priya@example.com"
                className="w-full h-10 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Phone (Optional)
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: e.target.value }))
              }
              placeholder="+91 9876543210"
              className="w-full h-10 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Message *
            </label>
            <textarea
              required
              minLength={5}
              rows={4}
              value={form.message}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, message: e.target.value }))
              }
              placeholder="How can we help you?"
              className="w-full p-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-medium transition-colors"
          >
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Services;
