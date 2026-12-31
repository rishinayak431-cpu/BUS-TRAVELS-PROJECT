import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FaArrowRightLong,
  FaBan,
  FaPrint,
  FaRightFromBracket,
  FaShieldHalved,
  FaTicket,
  FaUser,
} from 'react-icons/fa6';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { formatINR } from '../../utils/busAssets';

const UserDashboard = () => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingRef, setCancellingRef] = useState('');

  useEffect(() => {
    let active = true;
    const loadBookings = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.getMyBookings();
        if (active) setBookings(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadBookings();
    return () => {
      active = false;
    };
  }, []);

  const handleCancel = async (ref) => {
    if (!window.confirm(`Cancel booking ${ref} and release your seats?`)) return;
    setCancellingRef(ref);
    setError('');
    try {
      const updated = await api.cancelBooking(ref);
      setBookings((prev) =>
        prev.map((b) => (b.booking_ref === ref ? updated : b))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingRef('');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const totalSpent = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

  return (
    <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4 space-y-8">
      {/* Header */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-violet-600/15 text-violet-600 dark:text-violet-400 flex items-center justify-center text-2xl font-bold">
            <FaUser />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {user?.name}
              </h1>
              <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-violet-600/15 text-violet-700 dark:text-violet-300">
                {user?.role}
              </span>
            </div>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {user?.email} {user?.phone ? `• ${user.phone}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 print:hidden">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600/15 text-violet-700 dark:text-violet-300 text-sm font-medium hover:bg-violet-600/25 transition-colors"
            >
              <FaShieldHalved /> Admin Dashboard
            </Link>
          )}
          <Link
            to="/bus"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors"
          >
            <FaTicket /> Book New Ticket
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-sm font-medium hover:border-red-500 hover:text-red-600 transition-colors"
          >
            <FaRightFromBracket /> Logout
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Total Bookings</p>
          <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mt-1">
            {bookings.length}
          </p>
        </div>
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Active Trips</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {confirmedCount}
          </p>
        </div>
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Total Spent</p>
          <p className="text-2xl font-bold text-violet-600 dark:text-violet-400 mt-1">
            {formatINR(totalSpent)}
          </p>
        </div>
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
          My Bookings
        </h2>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="h-48 rounded-xl bg-neutral-200/70 dark:bg-neutral-800/60 animate-pulse" />
        ) : bookings.length === 0 ? (
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-10 text-center space-y-3">
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              You have no bookings yet
            </h3>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Pick a route and reserve your seat in seconds.
            </p>
            <Link
              to="/bus"
              className="inline-block px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium"
            >
              Browse Buses
            </Link>
          </div>
        ) : (
          bookings.map((ticket) => {
            const isCancelled = ticket.status === 'cancelled';
            return (
              <div
                key={ticket.booking_ref}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-neutral-800">
                  <div>
                    <p className="text-xs text-neutral-500">Booking Ref</p>
                    <p className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
                      {ticket.booking_ref}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${
                      isCancelled
                        ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                        : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {ticket.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {ticket.bus_name}
                    </p>
                    <div className="flex items-center gap-2 pt-1 font-medium text-neutral-700 dark:text-neutral-300">
                      <span>{ticket.origin}</span>
                      <FaArrowRightLong className="text-violet-600 text-xs" />
                      <span>{ticket.destination}</span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {ticket.travel_date} • {ticket.departure_time} - {ticket.arrival_time}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-neutral-500">Boarding &amp; Drop</p>
                    <p className="text-neutral-800 dark:text-neutral-200 mt-0.5">
                      {ticket.pickup_point}
                    </p>
                    <p className="text-xs text-neutral-500">to {ticket.drop_point}</p>
                  </div>

                  <div className="md:text-right space-y-1.5">
                    <div className="flex flex-wrap md:justify-end gap-1.5">
                      {ticket.seats.map((seat) => (
                        <span
                          key={seat}
                          className="px-2 py-0.5 rounded bg-violet-600/15 text-violet-700 dark:text-violet-300 text-xs font-semibold"
                        >
                          {seat}
                        </span>
                      ))}
                    </div>
                    <p className="text-lg font-bold text-violet-600 dark:text-violet-400">
                      {formatINR(ticket.total_price)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-violet-500"
                  >
                    <FaPrint /> Print Ticket
                  </button>
                  {!isCancelled && (
                    <button
                      type="button"
                      disabled={cancellingRef === ticket.booking_ref}
                      onClick={() => handleCancel(ticket.booking_ref)}
                      className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-medium"
                    >
                      <FaBan />
                      {cancellingRef === ticket.booking_ref ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default UserDashboard;
