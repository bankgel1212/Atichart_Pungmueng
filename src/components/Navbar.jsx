import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { BookOpen, Search, User, LogIn, Upload, PlusCircle } from 'lucide-react';

export default function Navbar() {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (!supabase) return;
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            if (session?.user) fetchProfile(session.user.id);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            if (session?.user) {
                fetchProfile(session.user.id);
            } else {
                setProfile(null);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const fetchProfile = async (userId) => {
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();
        setProfile(data);
    };

    return (
        <nav className="bg-white border-b" style={{ height: '64px', display: 'flex', alignItems: 'center', position: 'sticky', top: 0, zIndex: 1000 }}>
            <div className="container flex items-center justify-between w-full">
                <Link to="/" className="flex items-center gap-2 group">
                    <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
                        <BookOpen size={24} />
                    </div>
                    <span className="text-xl font-bold tracking-tight text-primary">EduFlow</span>
                </Link>

                <div className="flex items-center gap-6">
                    {user ? (
                        <>
                            {profile?.role === 'creator' && (
                                <Link to="/creator" className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-blue-700 transition-colors">
                                    <PlusCircle size={18} />
                                    <span>สร้าง</span>
                                </Link>
                            )}
                            <Link to="/profile" className="flex items-center gap-3 py-1 px-3 border border-transparent hover:border-gray-100 hover:bg-gray-50 rounded-full transition-all">
                                <span className="text-sm font-semibold hidden md:block">{profile?.full_name || profile?.username}</span>
                                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden border border-blue-200">
                                    {profile?.avatar_url ? (
                                        <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-blue-600 font-bold text-xs">
                                            {profile?.username?.substring(0, 1)?.toUpperCase() || 'U'}
                                        </div>
                                    )}
                                </div>
                            </Link>
                        </>
                    ) : (
                        <div className="flex items-center gap-4">
                            <Link to="/auth" className="text-sm font-bold text-primary hover:text-blue-700">เข้าสู่ระบบ</Link>
                            <Link to="/auth" className="btn-primary text-sm px-5 py-2.5 rounded-md shadow-sm ring-1 ring-blue-600 hover:shadow-md transition-all">
                                เริ่มต้นใช้งานฟรี
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}
