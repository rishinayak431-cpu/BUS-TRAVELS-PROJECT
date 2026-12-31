import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaArrowRightLong,
  FaCalendarDays,
  FaCopy,
  FaCheck,
  FaLocationDot,
  FaShieldHalved,
  FaTicket,
  FaBolt,
} from 'react-icons/fa6';

import BgImg from '../../assets/bg1.jpg';
import HeroBus from '../../assets/bus5.png';
import SaveImg from '../../assets/save.png';
import Bus1 from '../../assets/bus1.png';
import Bus6 from '../../assets/bus6.png';
import Bus9 from '../../assets/bus9.png';
import { api } from '../../api/client';
import { formatINR, getTodayISO } from '../../utils/busAssets';
import BusCard from '../../components/bus/BusCard';

const categories = [
  { title: 'Private Luxury', desc: 'Overnight premium coaches', image: HeroBus },
  { title: 'AC Deluxe', desc: 'Fast intercity comfort', image: Bus1 },
  { title: 'Electric AC', desc: 'Silent zero-emission rides', image: Bus6 },
  { title: 'Sleeper AC', desc: 'Full berth rest on long trips', image: Bus9 },
];

const Home = () => {
  const navigate = useNavigate();
  const [locations, setLocations] = useState({ origins: [], destinations: [] });
  const [offers, setOffers] = useState([]);
  const [featuredBuses, setFeaturedBuses] = useState([]);
  const [copiedCode, setCopiedCode] = useState('');
  const [searchForm, setSearchForm] = useState({
    origin: '',
    destination: '',
    travel_date: getTodayISO(),
  });
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      try {
        const [locData, offerData, busData] = await Promise.all([
          api.getLocations(),
          api.getOffers(),
          api.getBuses({ travel_date: getTodayISO(), sort: 'rating' }),
        ]);
        if (!active) return;
        setLocations(locData);
        setOffers(offerData);
        setFeaturedBuses(busData.slice(0, 3));
        setApiError('');
      } catch (err) {
        if (!active) return;
        setApiError(err.message);
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (searchForm.origin) qs.set('origin', searchForm.origin);
    if (searchForm.destination) qs.set('destination', searchForm.destination);
    if (searchForm.travel_date) qs.set('travel_date', searchForm.travel_date);
    navigate(`/bus?${qs.toString()}`);
  };

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(''), 2000);
    }
  };

  return (
    <div className="w-full pt-[8ch]">
      {/* Hero Section */}
      <section className="relative w-full min-h-[78vh] flex items-center lg:px-28 md:px-16 sm:px-7 px-4 py-14 overflow-hidden">
        <img
          src={BgImg}
          alt="Highway background"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/90 via-neutral-950/75 to-neutral-900/45" />

        <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-6 space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-600/25 border border-violet-400/40 text-violet-200 text-xs font-medium">
              <FaBolt className="text-violet-300" />
              Live Seat Availability &amp; Instant Fare Calculation
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.12]">
              Reserve Your Bus <br />
              <span className="text-violet-400">Tickets</span> Now
            </h1>

            <p className="text-neutral-300 text-base sm:text-lg max-w-xl leading-relaxed">
              Find and book intercity bus tickets in seconds. Pick your preferred seat on our live seat map, apply promo offers, and get an instant e-ticket.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/bus"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-medium transition-colors shadow-lg shadow-violet-900/40"
              >
                Choose Seat Now
                <FaArrowRightLong />
              </Link>
              <Link
                to="/tickets"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/20 font-medium transition-colors backdrop-blur-sm"
              >
                <FaTicket />
                My Tickets
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.85, delay: 0.15 }}
            className="lg:col-span-6 flex justify-center lg:justify-end"
          >
            <img
              src={HeroBus}
              alt="Luxury coach bus"
              className="w-full max-w-xl object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.65)]"
            />
          </motion.div>
        </div>
      </section>

      {/* Search Bar Section */}
      <section className="relative z-20 -mt-10 lg:px-28 md:px-16 sm:px-7 px-4">
        <motion.form
          onSubmit={handleSearchSubmit}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
              <FaLocationDot className="text-violet-600" />
              From
            </label>
            <select
              value={searchForm.origin}
              onChange={(e) =>
                setSearchForm((prev) => ({ ...prev, origin: e.target.value }))
              }
              className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="">All Departure Cities</option>
              {locations.origins.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
              <FaLocationDot className="text-violet-600" />
              To
            </label>
            <select
              value={searchForm.destination}
              onChange={(e) =>
                setSearchForm((prev) => ({ ...prev, destination: e.target.value }))
              }
              className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="">All Destinations</option>
              {locations.destinations.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
              <FaCalendarDays className="text-violet-600" />
              Travel Date
            </label>
            <input
              type="date"
              min={getTodayISO()}
              value={searchForm.travel_date}
              onChange={(e) =>
                setSearchForm((prev) => ({ ...prev, travel_date: e.target.value }))
              }
              className="w-full h-11 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-medium text-sm transition-colors cursor-pointer"
          >
            Check Buses
          </button>
        </motion.form>

        {apiError && (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm">
            <strong>Backend offline:</strong> {apiError}
          </div>
        )}
      </section>

      {/* Bus Categories Section */}
      <section className="w-full lg:px-28 md:px-16 sm:px-7 px-4 py-16 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            Category
          </h2>
          <Link
            to="/bus"
            className="text-sm font-medium text-violet-600 dark:text-violet-400 hover:underline"
          >
            View All
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.title}
              to={`/bus?bus_type=${encodeURIComponent(cat.title)}`}
              className="group relative bg-neutral-200/60 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 overflow-hidden hover:border-violet-500 transition-all duration-300"
            >
              <img
                src={cat.image}
                alt={cat.title}
                className="w-full h-36 object-contain group-hover:scale-105 transition-transform duration-300"
              />
              <div className="mt-3 text-center">
                <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                  {cat.title}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {cat.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Special Offers Section */}
      {offers.length > 0 && (
        <section className="w-full lg:px-28 md:px-16 sm:px-7 px-4 py-6 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              Special Offers
            </h2>
            <Link
              to="/bus"
              className="text-sm font-medium text-violet-600 dark:text-violet-400 hover:underline"
            >
              Book &amp; Save
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="bg-neutral-200/60 dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 flex items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <span className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                    {offer.discount_percent}% OFF
                  </span>
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                    {offer.title}
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400">
                    {offer.description}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="px-3 py-1.5 rounded-md border border-dashed border-violet-500 bg-violet-600/10 text-violet-700 dark:text-violet-300 text-xs font-bold tracking-wider">
                      {offer.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(offer.code)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium transition-colors"
                    >
                      {copiedCode === offer.code ? (
                        <>
                          <FaCheck /> Copied
                        </>
                      ) : (
                        <>
                          <FaCopy /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  {offer.min_amount > 0 && (
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Min fare: {formatINR(offer.min_amount)} • Max off: {formatINR(offer.max_discount)}
                    </p>
                  )}
                </div>
                <img
                  src={SaveImg}
                  alt="Save offer"
                  className="w-24 h-24 object-contain shrink-0 hidden sm:block"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Featured Buses */}
      {featuredBuses.length > 0 && (
        <section className="w-full lg:px-28 md:px-16 sm:px-7 px-4 py-14 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
              Popular Routes Today
            </h2>
            <Link
              to="/bus"
              className="text-sm font-medium text-violet-600 dark:text-violet-400 hover:underline"
            >
              Browse All Buses
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredBuses.map((bus) => (
              <BusCard key={bus.id} bus={bus} travelDate={getTodayISO()} />
            ))}
          </div>
        </section>
      )}

      {/* Highlights strip */}
      <section className="w-full lg:px-28 md:px-16 sm:px-7 px-4 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 bg-violet-600 rounded-2xl p-8 text-white">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <FaShieldHalved className="text-xl" />
            </div>
            <div>
              <h3 className="font-semibold">Safe &amp; Verified Fleet</h3>
              <p className="text-sm text-violet-100 mt-1">
                Sanitized coaches, live GPS tracking, and experienced drivers on every route.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <FaBolt className="text-xl" />
            </div>
            <div>
              <h3 className="font-semibold">Real-Time Seat Locking</h3>
              <p className="text-sm text-violet-100 mt-1">
                SQLite transactional booking prevents double-booking of the same seat on the same date.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <FaTicket className="text-xl" />
            </div>
            <div>
              <h3 className="font-semibold">Instant E-Ticket &amp; Cancel</h3>
              <p className="text-sm text-violet-100 mt-1">
                Look up bookings by reference code or email anytime, print tickets, or cancel in one click.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
