import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/navbar/Navbar';
import Footer from './components/footer/Footer';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Home from './pages/home/Home';
import Bus from './pages/bus/Bus';
import BusDetail from './pages/bus/BusDetail';
import Checkout from './pages/checkout/Checkout';
import MyTickets from './pages/tickets/MyTickets';
import About from './pages/about/About';
import Services from './pages/services/Services';
import UserLogin from './pages/auth/UserLogin';
import AdminLogin from './pages/auth/AdminLogin';
import UserDashboard from './pages/user/UserDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';

function App() {
  return (
    <Router>
      <div className='w-full min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-800 dark:text-neutral-300 flex flex-col overflow-x-hidden'>
        {/* Navbar */}
        <Navbar />

        {/* Page Content */}
        <main className='flex-1 w-full'>
          <Routes>
            <Route path='/' element={<Home />} />
            <Route path='/bus' element={<Bus />} />
            <Route path='/bus/:id' element={<BusDetail />} />
            <Route path='/checkout' element={<Checkout />} />
            <Route path='/tickets' element={<MyTickets />} />
            <Route path='/about' element={<About />} />
            <Route path='/services' element={<Services />} />
            <Route path='/login' element={<UserLogin defaultTab='login' />} />
            <Route path='/register' element={<UserLogin defaultTab='register' />} />
            <Route path='/admin/login' element={<AdminLogin />} />
            <Route
              path='/account'
              element={
                <ProtectedRoute>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path='/admin'
              element={
                <ProtectedRoute adminOnly>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path='*' element={<Home />} />
          </Routes>
        </main>

        {/* Footer */}
        <Footer />
      </div>
    </Router>
  );
}

export default App;
