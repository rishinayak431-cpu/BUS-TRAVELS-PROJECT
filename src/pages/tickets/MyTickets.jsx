import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FaArrowRightLong,
  FaMagnifyingGlass,
  FaPrint,
  FaBan,
} from 'react-icons/fa6';
import { api } from '../../api/client';
import { formatINR } from '../../utils/busAssets';

const MyTickets = () => {
  const [searchParams] = useSearchParams();
  const [bookingRef, setBookingRef] = useState(searchParams.get('ref') || '');
  const [email, setEmail] = useState('');
  const [tickets, setTickets] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cancellingRef, setCancellingRef] = useState('');

  const runSearch = async (refVal, emailVal) => {
    const cleanRef = refVal.trim();
    const cleanEmail = emailVal.trim();
    if (!cleanRef && !cleanEmail) {
      setError('Enter a booking reference (e.g. BTB-DEMO01) or passenger email.');
      return;
    }
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const results = await api.lookupBookings({
        bookingRef: cleanRef,
        email: cleanEmail,
      });
      setTickets(results);
    } catch (err) {
      setError(err.message);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialRef = searchParams.get('ref');
    if (initialRef) {
      setBookingRef(initialRef);
      runSearch(initialRef, '');
    }
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch(bookingRef, email);
  };

  const handleCancel = async (ref) => {
    if (
      !window.confirm(
        `Cancel booking ${ref}? Your seats will be released immediately.`
      )
    ) {
      return;
    }
    setCancellingRef(ref);
    setError('');
    try {
      const updated = await api.cancelBooking(ref);
      setTickets((prev) =>
        prev.map((t) => (t.booking_ref === ref ? updated : t))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingRef('');
    }
  };

  return (
    <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4 space-y-7">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
          My Tickets
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Look up your reservations by booking reference or email address. Try sample ref{' '}
          <button
            type="button"
            onClick={() => {
              setBookingRef('BTB-DEMO01');
              setEmail('');
              runSearch('BTB-DEMO01', '');
            }}
            className="text-violet-600 dark:text-violet-400 font-semibold hover:underline"
          >
            BTB-DEMO01
          </button>
          .
        </p>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-4 items-end shadow-sm print:hidden"
      >
        <div className="space-y-1 md:col-span-2">
          <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Booking Reference
          </label>
          <input
            type="text"
            placeholder="e.g. BTB-DEMO01"
            value={bookingRef}
            onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
            className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm uppercase text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>
        <div className="space-y-1 md:col-span-2">
          <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Passenger Email
          </label>
          <input
            type="email"
            placeholder="e.g. demo@busticket.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors"
        >
          <FaMagnifyingGlass />
          {loading ? 'Searching...' : 'Find Tickets'}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {searched && !loading && tickets.length === 0 && !error && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-10 text-center space-y-2">
          <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            No bookings found
          </h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Double check your booking reference or email address.
          </p>
        </div>
      )}

      <div className="space-y-5">
        {tickets.map((ticket) => {
          const isCancelled = ticket.status === 'cancelled';
          return (
            <div
              key={ticket.booking_ref}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <div>
                  <span className="text-xs text-neutral-500">Booking Reference</span>
                  <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 tracking-wide">
                    {ticket.booking_ref}
                  </h2>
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
                <div className="space-y-1">
                  <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {ticket.bus_name}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {ticket.operator} • {ticket.bus_number}
                  </p>
                  <div className="flex items-center gap-2 pt-1 font-medium text-neutral-800 dark:text-neutral-200">
                    <span>{ticket.origin}</span>
                    <FaArrowRightLong className="text-violet-600 text-xs" />
                    <span>{ticket.destination}</span>
                  </div>
                  <p className="text-xs text-neutral-500">
                    {ticket.travel_date} • {ticket.departure_time} - {ticket.arrival_time}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs text-neutral-500">Passenger</p>
                  <p className="font-medium text-neutral-900 dark:text-neutral-100">
                    {ticket.passenger_name}
                  </p>
                  <p className="text-xs text-neutral-500">{ticket.passenger_email}</p>
                  <p className="text-xs text-neutral-500">
                    Pickup: {ticket.pickup_point} • Drop: {ticket.drop_point}
                  </p>
                </div>

                <div className="space-y-2 md:text-right">
                  <p className="text-xs text-neutral-500">Seats</p>
                  <div className="flex flex-wrap md:justify-end gap-1.5">
                    {ticket.seats.map((seat) => (
                      <span
                        key={seat}
                        className="px-2.5 py-0.5 rounded bg-violet-600/15 text-violet-700 dark:text-violet-300 text-xs font-semibold"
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

              <div className="flex flex-wrap gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-violet-500 transition-colors"
                >
                  <FaPrint /> Print Ticket
                </button>
                {!isCancelled && (
                  <button
                    type="button"
                    disabled={cancellingRef === ticket.booking_ref}
                    onClick={() => handleCancel(ticket.booking_ref)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-medium transition-colors"
                  >
                    <FaBan />
                    {cancellingRef === ticket.booking_ref
                      ? 'Cancelling...'
                      : 'Cancel & Release Seats'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MyTickets;
