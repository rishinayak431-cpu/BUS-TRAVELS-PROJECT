import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  FaArrowLeft,
  FaArrowRightLong,
  FaCalendarDays,
  FaStar,
  FaTag,
  FaCheck,
} from 'react-icons/fa6';
import { api } from '../../api/client';
import { formatINR, getBusImage, getTodayISO } from '../../utils/busAssets';
import SeatLayout from '../../components/seat/SeatLayout';

const MAX_SEATS = 6;

const BusDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [travelDate, setTravelDate] = useState(
    searchParams.get('travel_date') || getTodayISO()
  );
  const [bus, setBus] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [seatNotice, setSeatNotice] = useState('');

  // Live price calculation state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [priceInfo, setPriceInfo] = useState(null);
  const [calculatingPrice, setCalculatingPrice] = useState(false);
  const [availableOffers, setAvailableOffers] = useState([]);

  const loadBusDetail = useCallback(
    async (dateStr) => {
      setLoading(true);
      setError('');
      try {
        const data = await api.getBusDetail(id, dateStr);
        setBus(data);
        setSeats(data.seats);
        setLastUpdated(new Date().toISOString());
        // Drop any selected seats that became booked
        const bookedSet = new Set(
          data.seats.filter((s) => s.status === 'booked').map((s) => s.seat_number)
        );
        setSelectedSeats((prev) => prev.filter((s) => !bookedSet.has(s)));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  const refreshSeats = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await api.getBusSeats(id, travelDate);
      setSeats(data.seats);
      setLastUpdated(data.updated_at);
      setBus((prev) =>
        prev ? { ...prev, available_seats: data.available_seats } : prev
      );
      const bookedSet = new Set(data.booked_seats);
      setSelectedSeats((prev) => {
        const removed = prev.filter((s) => bookedSet.has(s));
        if (removed.length > 0) {
          setSeatNotice(
            `Seat(s) ${removed.join(', ')} were just booked and removed from your selection.`
          );
        }
        return prev.filter((s) => !bookedSet.has(s));
      });
    } catch (err) {
      setSeatNotice(err.message);
    } finally {
      setRefreshing(false);
    }
  }, [id, travelDate]);

  useEffect(() => {
    loadBusDetail(travelDate);
  }, [loadBusDetail, travelDate]);

  useEffect(() => {
    api
      .getOffers()
      .then(setAvailableOffers)
      .catch(() => {});
  }, []);

  // Poll live seat availability every 15 seconds while viewing this bus
  useEffect(() => {
    if (!bus) return undefined;
    const interval = setInterval(refreshSeats, 15000);
    return () => clearInterval(interval);
  }, [bus, refreshSeats]);

  // Server-side live price calculation whenever selected seats or promo changes
  useEffect(() => {
    if (!bus || selectedSeats.length === 0) {
      setPriceInfo(null);
      return;
    }
    let active = true;
    setCalculatingPrice(true);
    api
      .calculatePrice(bus.id, selectedSeats, appliedPromo)
      .then((res) => {
        if (active) setPriceInfo(res);
      })
      .catch(() => {
        if (active) setPriceInfo(null);
      })
      .finally(() => {
        if (active) setCalculatingPrice(false);
      });
    return () => {
      active = false;
    };
  }, [bus, selectedSeats, appliedPromo]);

  const handleDateChange = (nextDate) => {
    setTravelDate(nextDate);
    setSelectedSeats([]);
    setSeatNotice('');
    setSearchParams({ travel_date: nextDate }, { replace: true });
  };

  const handleToggleSeat = (seatNumber) => {
    setSeatNotice('');
    setSelectedSeats((prev) => {
      if (prev.includes(seatNumber)) {
        return prev.filter((s) => s !== seatNumber);
      }
      if (prev.length >= MAX_SEATS) {
        setSeatNotice(`You can select at most ${MAX_SEATS} seats per booking.`);
        return prev;
      }
      return [...prev, seatNumber].sort();
    });
  };

  const handleApplyPromo = (e) => {
    e.preventDefault();
    setAppliedPromo(promoInput.trim().toUpperCase());
  };

  const handleProceedCheckout = () => {
    if (!bus || selectedSeats.length === 0) return;
    navigate('/checkout', {
      state: {
        bus,
        travelDate,
        selectedSeats,
        promoCode: priceInfo?.promo_applied || '',
        priceInfo,
      },
    });
  };

  if (loading) {
    return (
      <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4">
        <div className="h-96 rounded-xl bg-neutral-200/70 dark:bg-neutral-800/60 animate-pulse" />
      </div>
    );
  }

  if (error || !bus) {
    return (
      <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4 space-y-4">
        <div className="p-6 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">
          {error || 'Bus not found.'}
        </div>
        <Link
          to="/bus"
          className="inline-flex items-center gap-2 text-sm font-medium text-violet-600 dark:text-violet-400 hover:underline"
        >
          <FaArrowLeft /> Back to all buses
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4 space-y-6">
      <Link
        to="/bus"
        className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-violet-600 dark:hover:text-violet-400"
      >
        <FaArrowLeft /> Back to Buses
      </Link>

      {/* Bus Summary Header */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-sm">
        <div className="lg:col-span-4 bg-neutral-100 dark:bg-neutral-800/70 rounded-xl p-5 flex items-center justify-center">
          <img
            src={getBusImage(bus.image_key)}
            alt={bus.name}
            className="h-44 w-auto object-contain drop-shadow-md"
          />
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-violet-600 text-white">
                  {bus.bus_type}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                  <FaStar className="text-[11px]" /> {bus.rating.toFixed(1)}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100">
                {bus.name}
              </h1>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                {bus.operator} • Bus No: {bus.bus_number}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Base Fare
              </p>
              <p className="text-2xl font-bold text-violet-600 dark:text-violet-400">
                {formatINR(bus.price)}
                <span className="text-xs font-normal text-neutral-500"> /seat</span>
              </p>
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {bus.available_seats} seats available
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div>
              <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {bus.departure_time}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {bus.origin}
              </p>
            </div>
            <div className="flex-1 min-w-[120px] flex flex-col items-center">
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {bus.duration}
              </span>
              <div className="w-full flex items-center gap-1 text-violet-600 dark:text-violet-400">
                <div className="h-[1px] flex-1 bg-violet-400/70" />
                <FaArrowRightLong />
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {bus.arrival_time}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {bus.destination}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5">
              {bus.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="text-xs px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                >
                  {amenity}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
                <FaCalendarDays className="text-violet-600" />
                Date
              </label>
              <input
                type="date"
                min={getTodayISO()}
                value={travelDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>
        </div>
      </div>

      {seatNotice && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm">
          {seatNotice}
        </div>
      )}

      {/* Main Grid: Seat Map + Live Price Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <SeatLayout
            seats={seats}
            selectedSeats={selectedSeats}
            onToggleSeat={handleToggleSeat}
            onRefresh={refreshSeats}
            refreshing={refreshing}
            lastUpdated={lastUpdated}
          />
        </div>

        {/* Live Price Calculator Card */}
        <div className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-5 shadow-sm lg:sticky lg:top-[10ch]">
          <div>
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Live Fare Summary
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Calculated live from the backend API
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-start justify-between gap-2">
              <span className="text-neutral-500 dark:text-neutral-400">
                Selected Seats ({selectedSeats.length})
              </span>
              <div className="flex flex-wrap justify-end gap-1.5">
                {selectedSeats.length === 0 ? (
                  <span className="text-neutral-400 text-xs">None selected</span>
                ) : (
                  selectedSeats.map((seat) => (
                    <span
                      key={seat}
                      className="px-2 py-0.5 rounded bg-violet-600/15 text-violet-700 dark:text-violet-300 text-xs font-semibold"
                    >
                      {seat}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-between text-xs text-neutral-500 dark:text-neutral-400">
              <span>Travel Date</span>
              <span className="font-medium text-neutral-800 dark:text-neutral-200">
                {travelDate}
              </span>
            </div>
          </div>

          {/* Promo code input */}
          <form onSubmit={handleApplyPromo} className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
              <FaTag className="text-violet-600" />
              Have a promo code?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. BUS10"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                className="flex-1 h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs font-medium uppercase text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button
                type="submit"
                disabled={selectedSeats.length === 0}
                className="px-3.5 h-9 rounded-lg bg-neutral-800 dark:bg-neutral-700 hover:bg-violet-600 text-white text-xs font-medium transition-colors disabled:opacity-50"
              >
                Apply
              </button>
            </div>
            {priceInfo?.promo_message && (
              <p
                className={`text-xs ${
                  priceInfo.promo_applied
                    ? 'text-emerald-600 dark:text-emerald-400 flex items-center gap-1'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {priceInfo.promo_applied && <FaCheck />}
                {priceInfo.promo_message}
              </p>
            )}
            {availableOffers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {availableOffers.map((offer) => (
                  <button
                    key={offer.code}
                    type="button"
                    onClick={() => {
                      setPromoInput(offer.code);
                      setAppliedPromo(offer.code);
                    }}
                    className="text-[11px] px-2 py-0.5 rounded border border-dashed border-violet-400 text-violet-600 dark:text-violet-400 hover:bg-violet-600/10"
                  >
                    {offer.code} (-{offer.discount_percent}%)
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Breakdown */}
          <div className="space-y-2.5 pt-3 border-t border-neutral-200 dark:border-neutral-800 text-sm">
            {calculatingPrice ? (
              <p className="text-xs text-neutral-400">Calculating fare...</p>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400">
                    Base Fare ({selectedSeats.length} × {formatINR(bus.price)})
                  </span>
                  <span className="font-medium text-neutral-900 dark:text-neutral-100">
                    {formatINR(priceInfo?.subtotal || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500 dark:text-neutral-400">
                    Service Fee
                  </span>
                  <span className="font-medium text-neutral-900 dark:text-neutral-100">
                    {formatINR(priceInfo?.service_fee || 0)}
                  </span>
                </div>
                {(priceInfo?.discount_amount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Discount ({priceInfo.promo_applied})</span>
                    <span className="font-semibold">
                      - {formatINR(priceInfo.discount_amount)}
                    </span>
                  </div>
                )}
                <div className="pt-2.5 border-t border-dashed border-neutral-300 dark:border-neutral-700 flex justify-between text-base font-bold">
                  <span className="text-neutral-900 dark:text-neutral-100">
                    Total Payable
                  </span>
                  <span className="text-violet-600 dark:text-violet-400">
                    {formatINR(priceInfo?.total_price || 0)}
                  </span>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={selectedSeats.length === 0 || calculatingPrice}
            onClick={handleProceedCheckout}
            className="w-full py-3 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:bg-neutral-400 dark:disabled:bg-neutral-700 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {selectedSeats.length === 0
              ? 'Select a Seat to Continue'
              : `Proceed to Checkout (${formatINR(priceInfo?.total_price || 0)})`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BusDetail;
