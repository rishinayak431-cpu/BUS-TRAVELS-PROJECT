import busDefault from '../assets/bus.png';
import bus1 from '../assets/bus1.png';
import bus2 from '../assets/bus2.png';
import bus3 from '../assets/bus3.png';
import bus4 from '../assets/bus4.png';
import bus5 from '../assets/bus5.png';
import bus6 from '../assets/bus6.png';
import bus7 from '../assets/bus7.png';
import bus8 from '../assets/bus8.png';
import bus9 from '../assets/bus9.png';
import bus10 from '../assets/bus10.png';

const busImages = {
  bus: busDefault,
  bus1,
  bus2,
  bus3,
  bus4,
  bus5,
  bus6,
  bus7,
  bus8,
  bus9,
  bus10,
};

export function getBusImage(key) {
  return busImages[key] || busDefault;
}

export function getTodayISO() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split('T')[0];
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}
