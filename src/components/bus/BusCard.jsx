import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaStar, FaChair, FaArrowRightLong } from 'react-icons/fa6';
import { formatINR, getBusImage } from '../../utils/busAssets';

const BusCard = ({ bus, travelDate }) => {
  const seatStatusColor =
    bus.available_seats <= 5
      ? 'text-red-600 dark:text-red-400'
      : bus.available_seats <= 15
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-emerald-600 dark:text-emerald-400';

  const detailUrl = `/bus/${bus.id}${
    travelDate ? `?travel_date=${encodeURIComponent(travelDate)}` : ''
  }`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="w-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:border-violet-400/60 dark:hover:border-violet-500/60 transition-all duration-300 flex flex-col"
    >
      {/* Image + Badges */}
      <div className="relative bg-neutral-100 dark:bg-neutral-800/70 p-4 flex items-center justify-center h-44">
        <span className="absolute top-3 left-3 text-xs font-medium px-2.5 py-1 rounded-full bg-violet-600 text-white">
          {bus.bus_type}
        </span>
        <span className="absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/90 dark:bg-neutral-900/90 text-neutral-800 dark:text-neutral-200 flex items-center gap-1 shadow-sm">
          <FaStar className="text-amber-500 text-xs" />
          {bus.rating.toFixed(1)}
        </span>
        <img
          src={getBusImage(bus.image_key)}
          alt={bus.name}
          className="h-32 w-auto object-contain drop-shadow-md"
        />
      </div>

      {/* Info */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div>
          <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {bus.name}
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {bus.operator} • {bus.bus_number}
          </p>
        </div>

        {/* Route timeline */}
        <div className="flex items-center justify-between gap-2 py-2.5 px-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 text-sm">
          <div>
            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
              {bus.departure_time}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {bus.origin}
            </p>
          </div>
          <div className="flex-1 flex flex-col items-center">
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {bus.duration}
            </span>
            <div className="w-full flex items-center gap-1 text-violet-600 dark:text-violet-400">
              <div className="h-[1px] flex-1 bg-violet-400/60" />
              <FaArrowRightLong className="text-xs" />
            </div>
          </div>
          <div className="text-right">
            <p className="font-semibold text-neutral-900 dark:text-neutral-100">
              {bus.arrival_time}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {bus.destination}
            </p>
          </div>
        </div>

        {/* Amenities */}
        <div className="flex flex-wrap gap-1.5">
          {bus.amenities.slice(0, 4).map((item) => (
            <span
              key={item}
              className="text-[11px] px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
            >
              {item}
            </span>
          ))}
          {bus.amenities.length > 4 && (
            <span className="text-[11px] px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400">
              +{bus.amenities.length - 4} more
            </span>
          )}
        </div>

        {/* Price + Action */}
        <div className="mt-auto pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
          <div>
            <p className="text-lg font-bold text-violet-600 dark:text-violet-400 leading-tight">
              {formatINR(bus.price)}
              <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                {' '}
                /seat
              </span>
            </p>
            <p className={`text-xs font-medium flex items-center gap-1 ${seatStatusColor}`}>
              <FaChair className="text-[11px]" />
              {bus.available_seats} of {bus.total_seats} seats left
            </p>
          </div>

          <Link
            to={detailUrl}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium transition-colors"
          >
            Select Seats
          </Link>
        </div>
      </div>
    </motion.div>
  );
};

export default BusCard;
