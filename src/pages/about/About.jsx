import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaShieldHalved, FaClock, FaUsers, FaRoute } from 'react-icons/fa6';
import Bus5 from '../../assets/bus5.png';

const stats = [
  { icon: FaRoute, label: 'Intercity Routes', value: '8+ Live' },
  { icon: FaUsers, label: 'Seats Per Coach', value: '40 Seats' },
  { icon: FaClock, label: 'Booking Speed', value: '< 30 sec' },
  { icon: FaShieldHalved, label: 'Double-Booking Guard', value: '100% SQLite' },
];

const About = () => {
  return (
    <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, x: -25 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-6 space-y-5"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-violet-600/15 text-violet-700 dark:text-violet-300 text-xs font-semibold">
            About Our Platform
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-neutral-100 leading-tight">
            Modern Bus Booking, Built for{' '}
            <span className="text-violet-600 dark:text-violet-400">Speed &amp; Reliability</span>
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 text-sm sm:text-base leading-relaxed">
            Our Online Bus Ticket Booking platform pairs a clean React &amp; Tailwind CSS interface with a FastAPI and SQLite backend. Every seat selection, fare breakdown, promo discount, and booking confirmation is verified server-side inside atomic database transactions.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/bus"
              className="px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors"
            >
              Browse Buses
            </Link>
            <Link
              to="/services"
              className="px-5 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:border-violet-500 text-sm font-medium transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 25 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-6 bg-neutral-200/60 dark:bg-neutral-900 rounded-2xl p-8 flex items-center justify-center border border-neutral-200 dark:border-neutral-800"
        >
          <img
            src={Bus5}
            alt="Modern coach bus"
            className="w-full max-w-md object-contain drop-shadow-xl"
          />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-2 shadow-sm"
          >
            <div className="w-10 h-10 rounded-lg bg-violet-600/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Icon className="text-lg" />
            </div>
            <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              {value}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default About;
