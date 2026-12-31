import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaBus,
  FaChartColumn,
  FaEnvelope,
  FaPlus,
  FaRightFromBracket,
  FaShieldHalved,
  FaTag,
  FaTicket,
  FaTrash,
  FaUsers,
  FaBan,
  FaRotate,
  FaPenToSquare,
} from 'react-icons/fa6';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { formatINR } from '../../utils/busAssets';

const TABS = [
  { id: 'overview', label: 'Overview', icon: FaChartColumn },
  { id: 'bookings', label: 'Bookings', icon: FaTicket },
  { id: 'buses', label: 'Buses', icon: FaBus },
  { id: 'users', label: 'Users', icon: FaUsers },
  { id: 'offers', label: 'Offers', icon: FaTag },
  { id: 'messages', label: 'Messages', icon: FaEnvelope },
];

const EMPTY_BUS_FORM = {
  name: '',
  bus_number: '',
  bus_type: 'AC Deluxe',
  operator: '',
  origin: '',
  destination: '',
  departure_time: '08:00 AM',
  arrival_time: '12:00 PM',
  duration: '4h 00m',
  price: 550,
  total_seats: 40,
  amenities: 'AC, WiFi, Charging Port, Water Bottle',
  pickup_points: 'Central Stand, City Mall',
  drop_points: 'Main Bus Stand, Railway Station',
  rating: 4.5,
  image_key: 'bus1',
};

const EMPTY_OFFER_FORM = {
  code: '',
  title: '',
  description: '',
  discount_percent: 10,
  max_discount: 200,
  min_amount: 0,
};

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Data states
  const [overview, setOverview] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatus, setBookingStatus] = useState('all');
  const [buses, setBuses] = useState([]);
  const [users, setUsers] = useState([]);
  const [offers, setOffers] = useState([]);
  const [messages, setMessages] = useState([]);

  // Bus modal/form states
  const [showBusForm, setShowBusForm] = useState(false);
  const [editingBusId, setEditingBusId] = useState(null);
  const [busForm, setBusForm] = useState(EMPTY_BUS_FORM);

  // Offer form state
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerForm, setOfferForm] = useState(EMPTY_OFFER_FORM);

  const flashNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadTabData = useCallback(
    async (tab) => {
      setLoading(true);
      setError('');
      try {
        if (tab === 'overview') {
          setOverview(await api.adminOverview());
        } else if (tab === 'bookings') {
          setBookings(
            await api.adminBookings({ status: bookingStatus, search: bookingSearch })
          );
        } else if (tab === 'buses') {
          setBuses(await api.adminBuses());
        } else if (tab === 'users') {
          setUsers(await api.adminUsers());
        } else if (tab === 'offers') {
          setOffers(await api.adminOffers());
        } else if (tab === 'messages') {
          setMessages(await api.adminMessages());
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [bookingStatus, bookingSearch]
  );

  useEffect(() => {
    loadTabData(activeTab);
  }, [activeTab, loadTabData]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const handleCancelBooking = async (ref) => {
    if (!window.confirm(`Cancel booking ${ref} and release seats?`)) return;
    setError('');
    try {
      await api.adminCancelBooking(ref);
      flashNotice(`Booking ${ref} cancelled and seats released.`);
      loadTabData(activeTab);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveBus = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingBusId) {
        await api.adminUpdateBus(editingBusId, {
          name: busForm.name,
          bus_type: busForm.bus_type,
          operator: busForm.operator,
          origin: busForm.origin,
          destination: busForm.destination,
          departure_time: busForm.departure_time,
          arrival_time: busForm.arrival_time,
          duration: busForm.duration,
          price: Number(busForm.price),
          rating: Number(busForm.rating),
          image_key: busForm.image_key,
        });
        flashNotice('Bus updated successfully.');
      } else {
        await api.adminCreateBus({
          ...busForm,
          price: Number(busForm.price),
          total_seats: Number(busForm.total_seats),
          rating: Number(busForm.rating),
          amenities: busForm.amenities
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          pickup_points: busForm.pickup_points
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          drop_points: busForm.drop_points
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        });
        flashNotice('New bus added successfully.');
      }
      setShowBusForm(false);
      setEditingBusId(null);
      setBusForm(EMPTY_BUS_FORM);
      loadTabData('buses');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditBus = (bus) => {
    setEditingBusId(bus.id);
    setBusForm({
      ...EMPTY_BUS_FORM,
      name: bus.name,
      bus_number: bus.bus_number,
      bus_type: bus.bus_type,
      operator: bus.operator,
      origin: bus.origin,
      destination: bus.destination,
      departure_time: bus.departure_time,
      arrival_time: bus.arrival_time,
      duration: bus.duration,
      price: bus.price,
      total_seats: bus.total_seats,
      rating: bus.rating,
      image_key: bus.image_key,
    });
    setShowBusForm(true);
  };

  const handleDeleteBus = async (bus) => {
    if (!window.confirm(`Delete bus "${bus.name}" (${bus.bus_number})?`)) return;
    setError('');
    try {
      await api.adminDeleteBus(bus.id);
      flashNotice(`Deleted ${bus.name}.`);
      loadTabData('buses');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleUser = async (targetUser) => {
    setError('');
    try {
      const updated = await api.adminToggleUserActive(targetUser.id);
      flashNotice(
        `${updated.name} is now ${updated.is_active ? 'active' : 'suspended'}.`
      );
      loadTabData('users');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.adminCreateOffer({
        ...offerForm,
        discount_percent: Number(offerForm.discount_percent),
        max_discount: Number(offerForm.max_discount),
        min_amount: Number(offerForm.min_amount),
      });
      flashNotice('Promo offer created.');
      setShowOfferForm(false);
      setOfferForm(EMPTY_OFFER_FORM);
      loadTabData('offers');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleOffer = async (offerId) => {
    setError('');
    try {
      await api.adminToggleOffer(offerId);
      flashNotice('Offer status updated.');
      loadTabData('offers');
    } catch (err) {
      setError(err.message);
    }
  };

  const maxRevenue = overview
    ? Math.max(1, ...overview.revenue_by_type.map((r) => r.revenue))
    : 1;

  return (
    <div className="w-full pt-[10ch] pb-16 lg:px-20 md:px-10 sm:px-6 px-4 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-700 to-violet-600 text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
            <FaShieldHalved className="text-2xl" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <p className="text-xs text-violet-100">
              Signed in as {user?.name} ({user?.email})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadTabData(activeTab)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium transition-colors"
          >
            <FaRotate /> Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white text-violet-700 hover:bg-violet-50 text-xs font-semibold transition-colors"
          >
            <FaRightFromBracket /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === id
                ? 'bg-violet-600 text-white shadow-sm'
                : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:border-violet-500'
            }`}
          >
            <Icon className="text-xs" />
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading ? (
        <div className="h-64 rounded-2xl bg-neutral-200/70 dark:bg-neutral-800/60 animate-pulse" />
      ) : null}

      {/* OVERVIEW TAB */}
      {!loading && activeTab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
              <p className="text-xs text-neutral-500">Confirmed Revenue</p>
              <p className="text-2xl font-bold text-violet-600 dark:text-violet-400 mt-1">
                {formatINR(overview.total_revenue)}
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                {overview.today_bookings} active trips today
              </p>
            </div>
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
              <p className="text-xs text-neutral-500">Total Bookings</p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mt-1">
                {overview.total_bookings}
              </p>
              <p className="text-[11px] text-emerald-600 mt-1">
                {overview.confirmed_bookings} confirmed • {overview.cancelled_bookings} cancelled
              </p>
            </div>
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
              <p className="text-xs text-neutral-500">Fleet &amp; Offers</p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mt-1">
                {overview.total_buses} Buses
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                {overview.active_offers} active promo codes
              </p>
            </div>
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
              <p className="text-xs text-neutral-500">Users &amp; Inquiries</p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mt-1">
                {overview.total_users} Users
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                {overview.total_messages} support messages
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Revenue by bus type */}
            <div className="lg:col-span-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Revenue by Bus Category
              </h2>
              <div className="space-y-3">
                {overview.revenue_by_type.map((item) => {
                  const pct = Math.max(4, Math.round((item.revenue / maxRevenue) * 100));
                  return (
                    <div key={item.bus_type} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-neutral-700 dark:text-neutral-300">
                          {item.bus_type} ({item.bookings})
                        </span>
                        <span className="font-semibold text-violet-600 dark:text-violet-400">
                          {formatINR(item.revenue)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-violet-600 transition-all duration-500"
                          style={{ width: `${item.revenue > 0 ? pct : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent bookings */}
            <div className="lg:col-span-7 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4 overflow-x-auto">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                Recent Bookings
              </h2>
              <table className="w-full text-left text-xs min-w-[500px]">
                <thead className="text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
                  <tr>
                    <th className="py-2 pr-3">Ref</th>
                    <th className="py-2 pr-3">Passenger</th>
                    <th className="py-2 pr-3">Route</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {overview.recent_bookings.map((b) => (
                    <tr key={b.booking_ref}>
                      <td className="py-2.5 pr-3 font-semibold text-neutral-900 dark:text-neutral-100">
                        {b.booking_ref}
                      </td>
                      <td className="py-2.5 pr-3">{b.passenger_name}</td>
                      <td className="py-2.5 pr-3">
                        {b.origin} → {b.destination}
                      </td>
                      <td className="py-2.5 pr-3 font-medium">
                        {formatINR(b.total_price)}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            b.status === 'confirmed'
                              ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                              : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* BOOKINGS TAB */}
      {!loading && activeTab === 'bookings' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              All Bookings ({bookings.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Search ref, name, email..."
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-neutral-100"
              />
              <select
                value={bookingStatus}
                onChange={(e) => setBookingStatus(e.target.value)}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-neutral-100"
              >
                <option value="all">All Status</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  <th className="py-2 pr-3">Ref</th>
                  <th className="py-2 pr-3">Passenger</th>
                  <th className="py-2 pr-3">Bus &amp; Route</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Seats</th>
                  <th className="py-2 pr-3">Fare</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {bookings.map((b) => (
                  <tr key={b.booking_ref}>
                    <td className="py-3 pr-3 font-semibold text-neutral-900 dark:text-neutral-100">
                      {b.booking_ref}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-medium text-neutral-800 dark:text-neutral-200">
                        {b.passenger_name}
                      </div>
                      <div className="text-[11px] text-neutral-500">{b.passenger_email}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-medium">{b.bus_name}</div>
                      <div className="text-[11px] text-neutral-500">
                        {b.origin} → {b.destination}
                      </div>
                    </td>
                    <td className="py-3 pr-3">{b.travel_date}</td>
                    <td className="py-3 pr-3">{b.seats.join(', ')}</td>
                    <td className="py-3 pr-3 font-semibold text-violet-600 dark:text-violet-400">
                      {formatINR(b.total_price)}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          b.status === 'confirmed'
                            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3">
                      {b.status === 'confirmed' ? (
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(b.booking_ref)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-medium"
                        >
                          <FaBan /> Cancel
                        </button>
                      ) : (
                        <span className="text-neutral-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BUSES TAB */}
      {!loading && activeTab === 'buses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Manage Fleet ({buses.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingBusId(null);
                setBusForm(EMPTY_BUS_FORM);
                setShowBusForm((v) => !v);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold"
            >
              <FaPlus /> {showBusForm ? 'Close Form' : 'Add New Bus'}
            </button>
          </div>

          {showBusForm && (
            <form
              onSubmit={handleSaveBus}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs"
            >
              <h3 className="sm:col-span-2 lg:col-span-4 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {editingBusId ? 'Edit Bus Details' : 'Create New Bus Route'}
              </h3>
              <input
                required
                placeholder="Bus Name"
                value={busForm.name}
                onChange={(e) => setBusForm({ ...busForm, name: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                disabled={Boolean(editingBusId)}
                placeholder="Bus Number (e.g. EX-9090)"
                value={busForm.bus_number}
                onChange={(e) => setBusForm({ ...busForm, bus_number: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 disabled:opacity-50"
              />
              <input
                required
                placeholder="Operator"
                value={busForm.operator}
                onChange={(e) => setBusForm({ ...busForm, operator: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <select
                value={busForm.bus_type}
                onChange={(e) => setBusForm({ ...busForm, bus_type: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              >
                <option>AC Deluxe</option>
                <option>Sleeper AC</option>
                <option>Tourist AC</option>
                <option>Private Luxury</option>
                <option>Electric AC</option>
              </select>
              <input
                required
                placeholder="Origin City"
                value={busForm.origin}
                onChange={(e) => setBusForm({ ...busForm, origin: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                placeholder="Destination City"
                value={busForm.destination}
                onChange={(e) => setBusForm({ ...busForm, destination: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                placeholder="Departure (08:00 AM)"
                value={busForm.departure_time}
                onChange={(e) => setBusForm({ ...busForm, departure_time: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                placeholder="Arrival (12:00 PM)"
                value={busForm.arrival_time}
                onChange={(e) => setBusForm({ ...busForm, arrival_time: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                placeholder="Duration (4h 00m)"
                value={busForm.duration}
                onChange={(e) => setBusForm({ ...busForm, duration: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                type="number"
                min={1}
                placeholder="Price (INR)"
                value={busForm.price}
                onChange={(e) => setBusForm({ ...busForm, price: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                type="number"
                step="0.1"
                min={1}
                max={5}
                placeholder="Rating"
                value={busForm.rating}
                onChange={(e) => setBusForm({ ...busForm, rating: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <select
                value={busForm.image_key}
                onChange={(e) => setBusForm({ ...busForm, image_key: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              >
                {['bus1', 'bus2', 'bus3', 'bus5', 'bus6', 'bus8', 'bus9', 'bus10'].map((k) => (
                  <option key={k} value={k}>
                    Image: {k}
                  </option>
                ))}
              </select>
              {!editingBusId && (
                <>
                  <input
                    placeholder="Amenities (comma-separated)"
                    value={busForm.amenities}
                    onChange={(e) => setBusForm({ ...busForm, amenities: e.target.value })}
                    className="sm:col-span-2 h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  />
                  <input
                    placeholder="Pickup Points (comma-separated)"
                    value={busForm.pickup_points}
                    onChange={(e) => setBusForm({ ...busForm, pickup_points: e.target.value })}
                    className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  />
                  <input
                    placeholder="Drop Points (comma-separated)"
                    value={busForm.drop_points}
                    onChange={(e) => setBusForm({ ...busForm, drop_points: e.target.value })}
                    className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
                  />
                </>
              )}
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowBusForm(false);
                    setEditingBusId(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold"
                >
                  {editingBusId ? 'Save Changes' : 'Create Bus'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead className="text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  <th className="py-2 pr-3">Bus</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Route</th>
                  <th className="py-2 pr-3">Schedule</th>
                  <th className="py-2 pr-3">Fare</th>
                  <th className="py-2 pr-3">Seats Today</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {buses.map((bus) => (
                  <tr key={bus.id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                        {bus.name}
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        {bus.operator} • {bus.bus_number}
                      </div>
                    </td>
                    <td className="py-3 pr-3">{bus.bus_type}</td>
                    <td className="py-3 pr-3">
                      {bus.origin} → {bus.destination}
                    </td>
                    <td className="py-3 pr-3">
                      {bus.departure_time} - {bus.arrival_time}
                    </td>
                    <td className="py-3 pr-3 font-semibold text-violet-600 dark:text-violet-400">
                      {formatINR(bus.price)}
                    </td>
                    <td className="py-3 pr-3">
                      {bus.available_seats} / {bus.total_seats}
                    </td>
                    <td className="py-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditBus(bus)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-neutral-100 dark:bg-neutral-800 hover:bg-violet-600 hover:text-white transition-colors"
                      >
                        <FaPenToSquare /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBus(bus)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600/15 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white transition-colors"
                      >
                        <FaTrash /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {!loading && activeTab === 'users' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4 overflow-x-auto">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Registered Users ({users.length})
          </h2>
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
              <tr>
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Bookings</th>
                <th className="py-2 pr-3">Total Spent</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {u.name}
                    </div>
                    <div className="text-[11px] text-neutral-500">
                      {u.email} {u.phone ? `• ${u.phone}` : ''}
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                        u.role === 'admin'
                          ? 'bg-violet-600/15 text-violet-700 dark:text-violet-300'
                          : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 pr-3">{u.bookings_count}</td>
                  <td className="py-3 pr-3 font-medium">{formatINR(u.total_spent)}</td>
                  <td className="py-3 pr-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        u.is_active
                          ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3">
                    {u.id === user?.id ? (
                      <span className="text-neutral-400">Current Admin</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleUser(u)}
                        className="px-2.5 py-1 rounded border border-neutral-300 dark:border-neutral-700 hover:border-violet-500 text-[11px] font-medium"
                      >
                        {u.is_active ? 'Suspend' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* OFFERS TAB */}
      {!loading && activeTab === 'offers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Promo Codes ({offers.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowOfferForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold"
            >
              <FaPlus /> {showOfferForm ? 'Close Form' : 'New Promo Code'}
            </button>
          </div>

          {showOfferForm && (
            <form
              onSubmit={handleCreateOffer}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs"
            >
              <input
                required
                placeholder="Code (e.g. WELCOME25)"
                value={offerForm.code}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, code: e.target.value.toUpperCase() })
                }
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 uppercase"
              />
              <input
                required
                placeholder="Title"
                value={offerForm.title}
                onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                placeholder="Description"
                value={offerForm.description}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, description: e.target.value })
                }
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                type="number"
                min={1}
                max={90}
                placeholder="Discount %"
                value={offerForm.discount_percent}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, discount_percent: e.target.value })
                }
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                required
                type="number"
                min={1}
                placeholder="Max Discount (INR)"
                value={offerForm.max_discount}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, max_discount: e.target.value })
                }
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <input
                type="number"
                min={0}
                placeholder="Min Amount (INR)"
                value={offerForm.min_amount}
                onChange={(e) =>
                  setOfferForm({ ...offerForm, min_amount: e.target.value })
                }
                className="h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700"
              />
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold"
                >
                  Save Promo Code
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded border border-dashed border-violet-500 text-violet-600 dark:text-violet-400 text-xs font-bold">
                    {offer.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleOffer(offer.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      offer.is_active
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {offer.is_active ? 'Active' : 'Disabled'}
                  </button>
                </div>
                <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">
                  {offer.title}
                </h3>
                <p className="text-xs text-neutral-500">{offer.description}</p>
                <p className="text-[11px] text-neutral-400">
                  {offer.discount_percent}% off • Max {formatINR(offer.max_discount)} • Min{' '}
                  {formatINR(offer.min_amount)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MESSAGES TAB */}
      {!loading && activeTab === 'messages' && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            Support Messages ({messages.length})
          </h2>
          {messages.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No support messages submitted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 space-y-1.5 text-sm"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {msg.name}{' '}
                      <span className="font-normal text-xs text-neutral-500">
                        ({msg.email}
                        {msg.phone ? ` • ${msg.phone}` : ''})
                      </span>
                    </p>
                    <span className="text-[11px] text-neutral-400">
                      {new Date(msg.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-neutral-700 dark:text-neutral-300 text-xs leading-relaxed">
                    {msg.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
