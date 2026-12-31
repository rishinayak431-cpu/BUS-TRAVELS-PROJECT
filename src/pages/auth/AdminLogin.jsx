import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaShieldHalved, FaEnvelope, FaLock, FaArrowLeft } from 'react-icons/fa6';
import { useAuth } from '../../context/AuthContext';

const AdminLogin = () => {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(location.state?.error || '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await adminLogin(form.email, form.password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAdmin = () => {
    setError('');
    setForm({ email: 'admin@busticket.com', password: 'Admin@123' });
  };

  return (
    <div className="w-full pt-[12ch] pb-20 lg:px-28 md:px-16 sm:px-7 px-4 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="bg-gradient-to-r from-violet-700 to-violet-600 p-6 text-white space-y-2">
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
            <FaShieldHalved className="text-2xl" />
          </div>
          <h1 className="text-2xl font-bold">Admin Portal Login</h1>
          <p className="text-xs text-violet-100">
            Restricted access for managing buses, bookings, users, offers, and support messages.
          </p>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Admin Email
              </label>
              <div className="relative">
                <FaEnvelope className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-xs" />
                <input
                  type="email"
                  required
                  placeholder="admin@busticket.com"
                  value={form.email}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className="w-full h-11 pl-9 pr-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Password
              </label>
              <div className="relative">
                <FaLock className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-xs" />
                <input
                  type="password"
                  required
                  placeholder="Enter admin password"
                  value={form.password}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  className="w-full h-11 pl-9 pr-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              {submitting ? 'Verifying Admin...' : 'Sign In to Admin Dashboard'}
            </button>
          </form>

          {/* Default Admin Credentials Hint */}
          <div className="p-3.5 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-dashed border-violet-300 dark:border-violet-800 flex items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-semibold text-violet-900 dark:text-violet-200">
                Default Admin Account
              </p>
              <p className="text-violet-700/80 dark:text-violet-300/80">
                admin@busticket.com / Admin@123
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="px-3 py-1.5 rounded-lg bg-violet-600 text-white font-semibold hover:bg-violet-700 shrink-0"
            >
              Fill
            </button>
          </div>

          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 hover:text-violet-600 dark:hover:text-violet-400"
            >
              <FaArrowLeft /> User Login
            </Link>
            <Link
              to="/"
              className="text-neutral-500 dark:text-neutral-400 hover:text-violet-600 dark:hover:text-violet-400"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
