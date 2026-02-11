import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

export default function Auth() {
    const [isLogin, setIsLogin] = useState(true);
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState(''); // Only for register
    const [role, setRole] = useState('learner'); // Only for register
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    const handleAuth = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (isLogin) {
                const { data: { user }, error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
                if (error) throw error;

                // Check role and redirect
                if (user) {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('role')
                        .eq('id', user.id)
                        .single();

                    if (profile?.role === 'creator') {
                        navigate('/creator');
                    } else {
                        navigate('/');
                    }
                } else {
                    navigate('/');
                }
            } else {
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            username,
                            role,
                        },
                    },
                });
                if (error) throw error;

                const user = data.user;
                if (user) {
                    // Create profile
                    const { error: profileError } = await supabase.from('profiles').insert([
                        {
                            id: user.id,
                            username,
                            role,
                            full_name: username, // Default to username
                        }
                    ]);
                    if (profileError) {
                        // Ignore duplicate key error if profile already created by trigger
                        if (profileError.code !== '23505') {
                            console.error('Error creating profile:', profileError);
                        }
                    }
                }

                // If email confirmation is disabled in Supabase, we get a session immediately
                if (data.session) {
                    // Redirect based on role (reuse logic or simple redirect)
                    if (role === 'creator') {
                        navigate('/creator');
                    } else {
                        navigate('/');
                    }
                } else {
                    alert('ลงทะเบียนสำเร็จ! กรุณาตรวจสอบอีเมลของคุณเพื่อยืนยันตัวตน');
                    setIsLogin(true);
                }
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '450px', margin: '4rem auto', padding: '2.5rem' }} className="card fade-in">
            <h2 className="text-3xl font-black text-gray-900 tracking-tight" style={{ textAlign: 'center', marginBottom: '2rem' }}>
                {isLogin ? 'ยินดีต้อนรับกลับมา' : 'สร้างบัญชีใหม่'}
            </h2>

            <form onSubmit={handleAuth} className="flex flex-col gap-6">
                {!isLogin && (
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-gray-500 uppercase tracking-widest">ชื่อผู้ใช้งาน</label>
                        <input
                            type="text"
                            required
                            className="w-full"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="ระบุชื่อผู้ใช้งาน"
                        />
                    </div>
                )}

                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-500 uppercase tracking-widest">อีเมล</label>
                    <input
                        type="email"
                        required
                        className="w-full"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <label className="text-sm font-bold text-gray-500 uppercase tracking-widest">รหัสผ่าน</label>
                    <input
                        type="password"
                        required
                        className="w-full"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                    />
                </div>

                {!isLogin && (
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-gray-500 uppercase tracking-widest">ฉันต้องการเป็น</label>
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            className="w-full p-3 bg-white border-2 border-gray-100 rounded-xl focus:border-blue-500 transition-all outline-none"
                        >
                            <option value="learner">ผู้เรียน (Learner)</option>
                            <option value="creator">ผู้สร้างเนื้อหา (Creator)</option>
                        </select>
                    </div>
                )}

                {error && <div style={{ color: 'var(--error-color)', fontSize: '0.875rem' }}>{error}</div>}

                <button type="submit" className="btn-primary py-4 text-lg font-black" disabled={loading}>
                    {loading ? 'กำลังดำเนินการ...' : isLogin ? 'เข้าสู่ระบบ' : 'ลงทะเบียน'}
                </button>
            </form>

            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                <button
                    className="text-sm"
                    style={{ background: 'none', textDecoration: 'underline', color: 'var(--primary-color)' }}
                    onClick={() => setIsLogin(!isLogin)}
                >
                    {isLogin ? "ยังไม่มีบัญชีใช่ไหม? ลงทะเบียน" : 'มีบัญชีอยู่แล้ว? เข้าสู่ระบบ'}
                </button>
            </div>
        </div>
    );
}
