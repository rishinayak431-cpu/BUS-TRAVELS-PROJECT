import React from 'react';
import { motion } from 'framer-motion';
import { GiSteeringWheel } from 'react-icons/gi';
import { MdOutlineChair } from 'react-icons/md';
import { FaRotate } from 'react-icons/fa6';

const MAX_SEATS = 6;

const SeatLayout = ({
  seats = [],
  selectedSeats = [],
  onToggleSeat,
  onRefresh,
  refreshing = false,
  lastUpdated = null,
}) => {
  // Organize seats into rows A, B, C, D (each with 10 columns)
  const rows = ['A', 'B', 'C', 'D'];
  const seatMap = new Map(seats.map((s) => [s.seat_number, s.status]));

  const rowGroups = rows.map((row) =>
    seats
      .filter((s) => s.seat_number.startsWith(row))
      .sort((a, b) => Number(a.seat_number.slice(1)) - Number(b.seat_number.slice(1)))
  );

  const getSeatClasses = (seatNumber) => {
    const status = seatMap.get(seatNumber);
    const isSelected = selectedSeats.includes(seatNumber);

    if (status === 'booked') {
      return 'bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 border-red-300 dark:border-red-700/70 cursor-not-allowed';
    }
    if (isSelected) {
      return 'bg-violet-600 text-white border-violet-700 shadow-sm hover:bg-violet-700 cursor-pointer';
    }
    return 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 cursor-pointer';
  };

  return (
    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Live Seat Layout
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Click available seats to select (max {MAX_SEATS} seats per booking)
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors disabled:opacity-60"
        >
          <FaRotate className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh Seats'}
        </button>
      </div>

      {/* Bus deck container */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[600px] bg-neutral-50 dark:bg-neutral-950/60 border border-dashed border-neutral-300 dark:border-neutral-700 rounded-xl p-5 flex items-center gap-5">
          {/* Driver Column */}
          <div className="flex flex-col items-center justify-start self-stretch border-r border-dashed border-neutral-300 dark:border-neutral-700 pr-4 pt-2">
            <GiSteeringWheel className="text-3xl text-neutral-500 dark:text-neutral-400 -rotate-90" />
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 mt-1">
              Driver
            </span>
          </div>

          {/* Seat Rows (2 + aisle + 2) */}
          <div className="flex-1 flex flex-col gap-3">
            {rowGroups.map((group, idx) => (
              <React.Fragment key={rows[idx]}>
                <div className="grid grid-cols-10 gap-2">
                  {group.map((seat) => {
                    const isBooked = seat.status === 'booked';
                    const isSelected = selectedSeats.includes(seat.seat_number);
                    return (
                      <motion.button
                        key={seat.seat_number}
                        type="button"
                        whileTap={isBooked ? {} : { scale: 0.92 }}
                        disabled={isBooked}
                        onClick={() => onToggleSeat(seat.seat_number)}
                        title={
                          isBooked
                            ? `Seat ${seat.seat_number} (Booked)`
                            : isSelected
                            ? `Seat ${seat.seat_number} (Selected)`
                            : `Seat ${seat.seat_number} (Available)`
                        }
                        className={`flex flex-col items-center justify-center rounded-lg border py-1.5 px-1 transition-all duration-150 ${getSeatClasses(
                          seat.seat_number
                        )}`}
                      >
                        <MdOutlineChair className="text-lg -rotate-90" />
                        <span className="text-[10px] font-semibold mt-0.5">
                          {seat.seat_number}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
                {/* Aisle space between row B and row C */}
                {idx === 1 && (
                  <div className="h-5 flex items-center justify-center">
                    <span className="text-[10px] uppercase tracking-[0.3em] text-neutral-400">
                      Aisle Walkway
                    </span>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Legend + Sync Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded border bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 inline-block" />
            <span className="text-neutral-600 dark:text-neutral-400">Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded border bg-violet-600 border-violet-700 inline-block" />
            <span className="text-neutral-600 dark:text-neutral-400">Selected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded border bg-red-100 dark:bg-red-900/40 border-red-300 dark:border-red-700 inline-block" />
            <span className="text-neutral-600 dark:text-neutral-400">Booked</span>
          </div>
        </div>

        {lastUpdated && (
          <span className="text-[11px] text-neutral-400">
            Live synced at {new Date(lastUpdated).toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
};

export default SeatLayout;
