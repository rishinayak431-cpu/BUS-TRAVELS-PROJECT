import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaUser, FaEnvelope, FaLock, FaPhone, FaShieldHalved } from 'react-icons/fa6';
import { useAuth } from '../../context/AuthContext';

const UserLogin = ({ defaultTab = 'login' }) => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/account';

  const [tab, setTab] = useState(defaultTab);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (tab === 'login') {
        const loggedUser = await login(form.email, form.password);
        navigate(loggedUser.role === 'admin' ? '/admin' : redirectTo, { replace: true });
      } else {
        await register(form);
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoUser = () => {
    setTab('login');
    setError('');
    setForm((prev) => ({
      ...prev,
      email: 'demo@busticket.com',
      password: 'User@123',
    }));
  };

  return (
    <div className="w-full pt-[12ch] pb-20 lg:px-28 md:px-16 sm:px-7 px-4 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-lg overflow-hidden"
      >
        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-neutral-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`py-3.5 text-sm font-semibold transition-colors ${
              tab === 'login'
                ? 'bg-violet-600 text-white'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            User Login
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError('');
            }}
            className={`py-3.5 text-sm font-semibold transition-colors ${
              tab === 'register'
                ? 'bg-violet-600 text-white'
                : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            Create Account
          </button>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              {tab === 'login' ? 'Welcome Back' : 'Create Your Account'}
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {tab === 'login'
                ? 'Sign in to view all your booked tickets and auto-fill checkout.'
                : 'Register for faster checkout and easy ticket management.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Full Name *
                  </label>
                  <div className="relative">
                    <FaUser className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-xs" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      placeholder="Riya Patel"
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="w-full h-11 pl-9 pr-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    Phone Number
                  </label>
                  <div className="relative">
                    <FaPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-xs" />
                    <input
                      type="tel"
                      placeholder="+91 9876543210"
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="w-full h-11 pl-9 pr-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Email Address *
              </label>
              <div className="relative">
                <FaEnvelope className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-xs" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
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
                Password *
              </label>
              <div className="relative">
                <FaLock className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-xs" />
                <input
                  type="password"
                  required
                  minLength={tab === 'register' ? 6 : 1}
                  placeholder={tab === 'register' ? 'At least 6 characters' : 'Enter your password'}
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
              {submitting
                ? tab === 'login'
                  ? 'Signing In...'
                  : 'Creating Account...'
                : tab === 'login'
                ? 'Sign In'
                : 'Register & Sign In'}
            </button>
          </form>

          {/* Demo User Card */}
          <div className="p-3.5 rounded-xl bg-neutral-100 dark:bg-neutral-800/70 border border-dashed border-neutral-300 dark:border-neutral-700 flex items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-semibold text-neutral-800 dark:text-neutral-200">
                Demo User Account
              </p>
              <p className="text-neutral-500 dark:text-neutral-400">
                demo@busticket.com / User@123
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemoUser}
              className="px-3 py-1.5 rounded-lg bg-violet-600/15 text-violet-700 dark:text-violet-300 font-semibold hover:bg-violet-600/25 shrink-0"
            >
              Fill
            </button>
          </div>

          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 text-center">
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-violet-600 dark:hover:text-violet-400"
            >
              <FaShieldHalved />
              Administrator? Go to Admin Login
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default UserLogin;
