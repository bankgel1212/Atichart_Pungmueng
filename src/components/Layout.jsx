import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import { BookOpen } from 'lucide-react';

export default function Layout() {
    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <main className="container" style={{ flex: 1, padding: '2rem 1rem' }}>
                <Outlet />
            </main>
            <footer className="container text-sm" style={{ padding: '2rem 0', textAlign: 'center', opacity: 0.5 }}>
                &copy; {new Date().getFullYear()} EduFlow. สงวนลิขสิทธิ์ทุกประการ
            </footer>
        </div>
    );
}
