import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaArrowLeft,
  FaArrowRightLong,
  FaCircleCheck,
  FaPrint,
  FaTicket,
} from 'react-icons/fa6';
import { api } from '../../api/client';
import { formatINR } from '../../utils/busAssets';
import { useAuth } from '../../context/AuthContext';

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const bookingDraft = location.state;

  const [form, setForm] = useState({
    passenger_name: user?.name || '',
    passenger_email: user?.email || '',
    passenger_phone: user?.phone || '',
    pickup_point: bookingDraft?.bus?.pickup_points?.[0] || '',
    drop_point: bookingDraft?.bus?.drop_points?.[0] || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  // If user landed directly on /checkout with no selection
  if (!bookingDraft && !confirmation) {
    return (
      <div className="w-full pt-[12ch] pb-20 lg:px-28 md:px-16 sm:px-7 px-4">
        <div className="max-w-lg mx-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
            No seats selected yet
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Please choose a bus and select your seats before proceeding to checkout.
          </p>
          <Link
            to="/bus"
            className="inline-block px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors"
          >
            Browse Buses
          </Link>
        </div>
      </div>
    );
  }

  // Show confirmed ticket view
  if (confirmation) {
    return (
      <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl mx-auto bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-lg"
        >
          <div className="bg-emerald-600 text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FaCircleCheck className="text-3xl shrink-0" />
              <div>
                <h1 className="text-xl font-bold">Booking Confirmed!</h1>
                <p className="text-sm text-emerald-100">
                  Your seats are locked and saved in the database.
                </p>
              </div>
            </div>
            <div className="bg-white/15 px-4 py-2 rounded-lg text-center sm:text-right">
              <p className="text-[11px] uppercase tracking-wider text-emerald-100">
                Booking Ref
              </p>
              <p className="text-lg font-bold tracking-wider">
                {confirmation.booking_ref}
              </p>
            </div>
          </div>

          <div className="p-6 space-y-5 text-sm">
            <div className="flex items-center justify-between p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div>
                <p className="font-bold text-base text-neutral-900 dark:text-neutral-100">
                  {confirmation.departure_time}
                </p>
                <p className="text-xs text-neutral-500">{confirmation.origin}</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Pickup: {confirmation.pickup_point}
                </p>
              </div>
              <div className="flex flex-col items-center px-3">
                <span className="text-xs text-neutral-500">
                  {confirmation.duration}
                </span>
                <FaArrowRightLong className="text-violet-600 my-1" />
                <span className="text-[11px] text-neutral-400">
                  {confirmation.travel_date}
                </span>
              </div>
              <div className="text-right">
                <p className="font-bold text-base text-neutral-900 dark:text-neutral-100">
                  {confirmation.arrival_time}
                </p>
                <p className="text-xs text-neutral-500">
                  {confirmation.destination}
                </p>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Drop: {confirmation.drop_point}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-neutral-500">Passenger</p>
                <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {confirmation.passenger_name}
                </p>
                <p className="text-xs text-neutral-500">
                  {confirmation.passenger_email}
                </p>
                <p className="text-xs text-neutral-500">
                  {confirmation.passenger_phone}
                </p>
              </div>
              <div className="space-y-1 sm:text-right">
                <p className="text-xs text-neutral-500">Bus &amp; Seats</p>
                <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {confirmation.bus_name} ({confirmation.bus_number})
                </p>
                <div className="flex flex-wrap sm:justify-end gap-1.5 pt-1">
                  {confirmation.seats.map((seat) => (
                    <span
                      key={seat}
                      className="px-2.5 py-0.5 rounded bg-violet-600 text-white text-xs font-semibold"
                    >
                      {seat}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-dashed border-neutral-300 dark:border-neutral-700 space-y-1.5">
              <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
                <span>Subtotal</span>
                <span>{formatINR(confirmation.subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
                <span>Service Fee</span>
                <span>{formatINR(confirmation.service_fee)}</span>
              </div>
              {confirmation.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Promo ({confirmation.promo_code})</span>
                  <span>- {formatINR(confirmation.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <span className="text-neutral-900 dark:text-neutral-100">
                  Total Paid
                </span>
                <span className="text-violet-600 dark:text-violet-400">
                  {formatINR(confirmation.total_price)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 font-medium hover:border-violet-500 transition-colors"
              >
                <FaPrint /> Print Ticket
              </button>
              <Link
                to={`/tickets?ref=${encodeURIComponent(confirmation.booking_ref)}`}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-medium transition-colors"
              >
                <FaTicket /> Manage Ticket
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const { bus, travelDate, selectedSeats, promoCode, priceInfo } = bookingDraft;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const booking = await api.createBooking({
        bus_id: bus.id,
        travel_date: travelDate,
        seats: selectedSeats,
        passenger_name: form.passenger_name,
        passenger_email: form.passenger_email,
        passenger_phone: form.passenger_phone,
        pickup_point: form.pickup_point,
        drop_point: form.drop_point,
        promo_code: promoCode || null,
      });
      setConfirmation(booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4 space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-violet-600 dark:hover:text-violet-400"
      >
        <FaArrowLeft /> Back to Seat Selection
      </button>

      <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
        Passenger Checkout
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 space-y-5 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Passenger Information
          </h2>

          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Full Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                placeholder="e.g. Rohan Sharma"
                value={form.passenger_name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, passenger_name: e.target.value }))
                }
                className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="rohan@example.com"
                value={form.passenger_email}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, passenger_email: e.target.value }))
                }
                className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                minLength={7}
                placeholder="+91 9876543210"
                value={form.passenger_phone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, passenger_phone: e.target.value }))
                }
                className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Pickup Point *
              </label>
              <select
                required
                value={form.pickup_point}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, pickup_point: e.target.value }))
                }
                className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {bus.pickup_points.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Drop Point *
              </label>
              <select
                required
                value={form.drop_point}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, drop_point: e.target.value }))
                }
                className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {bus.drop_points.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            {submitting
              ? 'Confirming Reservation...'
              : `Confirm & Book Seats (${formatINR(priceInfo?.total_price || 0)})`}
          </button>
        </form>

        {/* Summary */}
        <div className="lg:col-span-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Booking Summary
          </h2>

          <div className="space-y-1 text-sm">
            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
              {bus.name}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {bus.origin} → {bus.destination} • {travelDate}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {bus.departure_time} - {bus.arrival_time} ({bus.duration})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <span className="text-xs text-neutral-500 mr-1">Seats:</span>
            {selectedSeats.map((s) => (
              <span
                key={s}
                className="px-2.5 py-0.5 rounded bg-violet-600/15 text-violet-700 dark:text-violet-300 text-xs font-semibold"
              >
                {s}
              </span>
            ))}
          </div>

          <div className="space-y-2 pt-3 border-t border-neutral-200 dark:border-neutral-800 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-500">Base Subtotal</span>
              <span>{formatINR(priceInfo?.subtotal || bus.price * selectedSeats.length)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Service Fee</span>
              <span>{formatINR(priceInfo?.service_fee || 20 * selectedSeats.length)}</span>
            </div>
            {(priceInfo?.discount_amount || 0) > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Discount ({promoCode})</span>
                <span>- {formatINR(priceInfo.discount_amount)}</span>
              </div>
            )}
            <div className="pt-2.5 border-t border-dashed border-neutral-300 dark:border-neutral-700 flex justify-between text-base font-bold">
              <span className="text-neutral-900 dark:text-neutral-100">Total</span>
              <span className="text-violet-600 dark:text-violet-400">
                {formatINR(
                  priceInfo?.total_price || (bus.price + 20) * selectedSeats.length
                )}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-neutral-400">
            Final fare and seat availability are re-verified on the FastAPI server before saving to SQLite.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
