import React from 'react'
import { FaMapPin, FaPhone, FaEnvelope } from 'react-icons/fa6'
import { Link } from 'react-router-dom'

import Logo from "../../assets/logo.png";

const Footer = () => {
  return (
    <footer className="w-full lg:px-28 md:px-16 sm:px-7 px-4 py-10 bg-neutral-200/60 dark:bg-neutral-900/70 border-t border-neutral-200 dark:border-neutral-800 mt-auto">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
        <div className="space-y-4 sm:col-span-2">
          <Link to="/" className='inline-block text-xl text-neutral-800 dark:text-neutral-200 font-bold'>
            <img src={Logo} alt="logo" className="w-40 h-auto object-contain" />
          </Link>
          <p className="text-neutral-600 dark:text-neutral-400 text-sm leading-relaxed pr-4 max-w-md">
            Book safe, comfortable, and affordable intercity bus tickets with live seat selection, instant fare calculation, and hassle-free e-ticket management.
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-base font-semibold text-neutral-800 dark:text-neutral-100">Quick Links</h2>
          <ul className="space-y-2 text-neutral-600 dark:text-neutral-400 text-sm">
            <li>
              <Link to="/" className='hover:text-violet-600 dark:hover:text-violet-400 ease-in-out duration-300'>Home</Link>
            </li>
            <li>
              <Link to="/about" className='hover:text-violet-600 dark:hover:text-violet-400 ease-in-out duration-300'>About Us</Link>
            </li>
            <li>
              <Link to="/bus" className='hover:text-violet-600 dark:hover:text-violet-400 ease-in-out duration-300'>Browse Buses</Link>
            </li>
            <li>
              <Link to="/tickets" className='hover:text-violet-600 dark:hover:text-violet-400 ease-in-out duration-300'>My Tickets</Link>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-base font-semibold text-neutral-800 dark:text-neutral-100">Services</h2>
          <ul className="space-y-2 text-neutral-600 dark:text-neutral-400 text-sm">
            <li>
              <Link to="/services" className='hover:text-violet-600 dark:hover:text-violet-400 ease-in-out duration-300'>Safety Guarantee</Link>
            </li>
            <li>
              <Link to="/services" className='hover:text-violet-600 dark:hover:text-violet-400 ease-in-out duration-300'>FAQ &amp; Support</Link>
            </li>
            <li>
              <Link to="/bus?bus_type=Private%20Luxury" className='hover:text-violet-600 dark:hover:text-violet-400 ease-in-out duration-300'>Luxury Buses</Link>
            </li>
            <li>
              <Link to="/bus?bus_type=Electric%20AC" className='hover:text-violet-600 dark:hover:text-violet-400 ease-in-out duration-300'>Electric AC Fleet</Link>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h2 className="text-base font-semibold text-neutral-800 dark:text-neutral-100">Get In Touch</h2>
          <div className="space-y-3 text-sm">
            <div className="flex gap-x-2.5 items-start">
              <FaMapPin className='text-base text-violet-600 dark:text-violet-400 mt-0.5 shrink-0' />
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Head Office</p>
                <p className="text-neutral-700 dark:text-neutral-300">24 Transit Plaza, Mumbai</p>
              </div>
            </div>

            <div className="flex gap-x-2.5 items-start">
              <FaPhone className='text-sm text-violet-600 dark:text-violet-400 mt-1 shrink-0' />
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">24x7 Helpline</p>
                <p className="text-neutral-700 dark:text-neutral-300">+91 1234567890</p>
              </div>
            </div>

            <div className="flex gap-x-2.5 items-start">
              <FaEnvelope className='text-sm text-violet-600 dark:text-violet-400 mt-1 shrink-0' />
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Email Support</p>
                <p className="text-neutral-700 dark:text-neutral-300">support@busticket.com</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-5 border-t border-neutral-300/70 dark:border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
        <p>© {new Date().getFullYear()} Online Bus Ticket Booking. All rights reserved.</p>
        <p>Powered by React, Tailwind CSS, FastAPI &amp; SQLite</p>
      </div>
    </footer>
  )
}

export default Footer
