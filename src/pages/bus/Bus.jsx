import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FaMagnifyingGlass, FaFilterCircleXmark } from 'react-icons/fa6';
import { api } from '../../api/client';
import { getTodayISO } from '../../utils/busAssets';
import BusCard from '../../components/bus/BusCard';

const Bus = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [locations, setLocations] = useState({
    origins: [],
    destinations: [],
    bus_types: [],
  });
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    origin: searchParams.get('origin') || '',
    destination: searchParams.get('destination') || '',
    bus_type: searchParams.get('bus_type') || 'All',
    travel_date: searchParams.get('travel_date') || getTodayISO(),
    max_price: searchParams.get('max_price') || '',
    sort: searchParams.get('sort') || 'rating',
  });

  useEffect(() => {
    api
      .getLocations()
      .then(setLocations)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const fetchBuses = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.getBuses(filters);
        if (!active) return;
        setBuses(data);
      } catch (err) {
        if (!active) return;
        setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchBuses, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters]);

  const updateFilter = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      const qs = new URLSearchParams();
      Object.entries(next).forEach(([k, v]) => {
        if (v && v !== 'All') qs.set(k, v);
      });
      setSearchParams(qs, { replace: true });
      return next;
    });
  };

  const resetFilters = () => {
    const clean = {
      search: '',
      origin: '',
      destination: '',
      bus_type: 'All',
      travel_date: getTodayISO(),
      max_price: '',
      sort: 'rating',
    };
    setFilters(clean);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="w-full pt-[11ch] pb-16 lg:px-28 md:px-16 sm:px-7 px-4 space-y-7">
      {/* Heading */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
          Available Buses
        </h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          Browse live seat availability for{' '}
          <span className="font-medium text-neutral-800 dark:text-neutral-200">
            {filters.travel_date}
          </span>
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 items-end shadow-sm">
        <div className="space-y-1 lg:col-span-2">
          <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Search
          </label>
          <div className="relative">
            <FaMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-xs" />
            <input
              type="text"
              placeholder="Search bus, operator, city..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            From
          </label>
          <select
            value={filters.origin}
            onChange={(e) => updateFilter('origin', e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="">All</option>
            {locations.origins.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            To
          </label>
          <select
            value={filters.destination}
            onChange={(e) => updateFilter('destination', e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="">All</option>
            {locations.destinations.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Travel Date
          </label>
          <input
            type="date"
            min={getTodayISO()}
            value={filters.travel_date}
            onChange={(e) => updateFilter('travel_date', e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Sort By
          </label>
          <select
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="rating">Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        {/* Bus type pills */}
        <div className="sm:col-span-2 lg:col-span-5 flex flex-wrap items-center gap-2 pt-1">
          {['All', ...locations.bus_types].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => updateFilter('bus_type', type)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filters.bus_type === type
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-violet-500'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center justify-center gap-2 h-9 px-3 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
        >
          <FaFilterCircleXmark />
          Reset Filters
        </button>
      </div>

      {/* Results */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 rounded-xl bg-neutral-200/70 dark:bg-neutral-800/60 animate-pulse"
            />
          ))}
        </div>
      ) : buses.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-12 text-center space-y-3">
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            No buses match your filters
          </h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Try changing your departure city, destination, or bus type.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors"
          >
            Show All Buses
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Showing <strong className="text-neutral-800 dark:text-neutral-200">{buses.length}</strong>{' '}
            {buses.length === 1 ? 'bus' : 'buses'}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {buses.map((bus) => (
              <BusCard key={bus.id} bus={bus} travelDate={filters.travel_date} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default Bus;
