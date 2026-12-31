import React from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom';

import Logo from "../../assets/logo.png"
import { LiaTimesSolid } from 'react-icons/lia';
import { FaBars, FaShieldHalved, FaUser, FaRightFromBracket } from 'react-icons/fa6';
import Theme from '../theme/Theme';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
    const { user, isAdmin, logout } = useAuth();
    const navigate = useNavigate();
    const [open, setOpen] = React.useState(false);

    const navLinks = [
        { href: "/", label: "Home" },
        { href: "/about", label: "About" },
        { href: "/bus", label: "Bus" },
        { href: "/services", label: "Services" },
        { href: "/tickets", label: "My Tickets" },
    ]

    const handleClick = () => setOpen(!open);
    const handleClose = () => setOpen(false);

    const handleLogout = async () => {
        await logout();
        setOpen(false);
        navigate("/");
    };

    return (
        <div className='w-full h-[8ch] bg-neutral-100 dark:bg-neutral-900 border-b border-neutral-200/80 dark:border-neutral-800 flex items-center md:flex-row lg:px-20 md:px-10 sm:px-7 px-4 fixed top-0 z-50'>
            {/* Logo section */}
            <Link to={"/"} onClick={handleClose} className='mr-8 shrink-0'>
                <img src={Logo} alt="logo" className="w-28 h-auto object-contain" />
            </Link>

            {/* Toggle button */}
            <button
                type="button"
                aria-label="Toggle menu"
                onClick={handleClick}
                className="flex-1 md:hidden text-neutral-600 dark:text-neutral-300 ease-in-out duration-300 flex items-center justify-end"
            >
                {
                    open ?
                        <LiaTimesSolid className='text-xl' />
                        :
                        <FaBars className='text-xl' />
                }
            </button>

            {/* Navigation links */}
            <div className={`${open ? 'flex absolute top-[8ch] left-0 w-full h-auto md:h-auto md:relative md:top-0' : 'hidden'} flex-1 md:flex flex-col md:flex-row gap-x-5 gap-y-4 md:items-center md:p-0 sm:p-5 p-5 justify-between md:bg-transparent bg-neutral-100 dark:bg-neutral-900 md:shadow-none shadow-md md:border-none border-b border-neutral-200 dark:border-neutral-800`}>
                <ul className="list-none flex md:items-center items-start gap-x-5 gap-y-2 flex-wrap md:flex-row flex-col text-sm text-neutral-600 dark:text-neutral-400 font-medium">
                    {navLinks.map((link) => (
                        <li key={link.href}>
                            <NavLink
                                to={link.href}
                                end={link.href === "/"}
                                onClick={handleClose}
                                className={({ isActive }) =>
                                    `ease-in-out duration-300 hover:text-violet-600 dark:hover:text-violet-400 ${
                                        isActive ? 'text-violet-600 dark:text-violet-400 font-semibold' : ''
                                    }`
                                }
                            >
                                {link.label}
                            </NavLink>
                        </li>
                    ))}
                </ul>

                <div className="flex md:items-center items-start gap-x-3 gap-y-3 flex-wrap md:flex-row flex-col text-sm font-medium">
                    {user ? (
                        <>
                            {isAdmin && (
                                <Link
                                    to="/admin"
                                    onClick={handleClose}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors"
                                >
                                    <FaShieldHalved />
                                    Admin
                                </Link>
                            )}
                            <Link
                                to="/account"
                                onClick={handleClose}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-neutral-200/80 dark:bg-neutral-800 hover:border-violet-500 border border-transparent text-neutral-800 dark:text-neutral-200 text-xs font-semibold transition-colors"
                            >
                                <FaUser className="text-violet-600 dark:text-violet-400" />
                                {user.name.split(' ')[0]}
                            </Link>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:border-red-500 hover:text-red-600 text-neutral-600 dark:text-neutral-300 text-xs font-medium transition-colors"
                            >
                                <FaRightFromBracket />
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/admin/login"
                                onClick={handleClose}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:border-violet-500 hover:text-violet-600 dark:hover:text-violet-400 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition-colors"
                            >
                                <FaShieldHalved />
                                Admin
                            </Link>
                            <Link
                                to="/login"
                                onClick={handleClose}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors"
                            >
                                <FaUser />
                                Login
                            </Link>
                        </>
                    )}
                    {/* Theme */}
                    <Theme />
                </div>
            </div>

        </div>
    )
}

export default Navbar
