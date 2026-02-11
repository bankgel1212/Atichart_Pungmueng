import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Save } from 'lucide-react';

export default function Profile() {
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [fullName, setFullName] = useState('');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [updating, setUpdating] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        getProfile();
    }, []);

    const getProfile = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                navigate('/auth');
                return;
            }

            setUser(user);

            const { data, error, status } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (error && status !== 406) {
                throw error;
            }

            if (data) {
                setProfile(data);
                setFullName(data.full_name || '');
                setAvatarUrl(data.avatar_url || '');
            }
        } catch (error) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    const updateProfile = async () => {
        try {
            setUpdating(true);
            const { error } = await supabase.from('profiles').upsert({
                id: user.id,
                full_name: fullName,
                avatar_url: avatarUrl,
                updated_at: new Date(),
            });

            if (error) throw error;
            alert('อัปเดตโปรไฟล์สำเร็จ!');
            getProfile(); // Refresh
        } catch (error) {
            alert(error.message);
        } finally {
            setUpdating(false);
        }
    };

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        navigate('/');
    };

    if (loading) {
        return <div className="container text-center p-4">กำลังโหลด...</div>;
    }

    return (
        <div className="card fade-in" style={{ maxWidth: '800px', margin: '0 auto', padding: '2.5rem' }}>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl flex items-center gap-2">
                    <User /> โปรไฟล์
                </h2>
                <button onClick={handleSignOut} className="btn-secondary flex items-center gap-2">
                    <LogOut size={16} /> ออกจากระบบ
                </button>
            </div>

            <div className="flex flex-col gap-6">
                <div className="flex justify-center mb-4">
                    <div style={{ width: 100, height: 100, borderRadius: '50%', background: 'var(--surface-color)', border: '2px solid var(--primary-color)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {avatarUrl ? (
                            <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                            <User size={48} color="var(--text-secondary)" />
                        )}
                    </div>
                </div>

                <div>
                    <label className="text-sm font-bold text-gray-500 mb-2 block">อีเมล</label>
                    <input type="text" value={user?.email} disabled style={{ opacity: 0.7 }} />
                </div>

                <div>
                    <label className="text-sm font-bold text-gray-500 mb-2 block">ชื่อผู้ใช้งาน</label>
                    <input type="text" value={profile?.username || ''} disabled style={{ opacity: 0.7 }} />
                </div>

                <div>
                    <label className="text-sm font-bold text-gray-500 mb-2 block">ชื่อ-นามสกุล</label>
                    <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="ระบุชื่อ-นามสกุลของคุณ"
                    />
                </div>

                <div>
                    <label className="text-sm font-bold text-gray-500 mb-2 block">URL รูปโปรไฟล์</label>
                    <input
                        type="text"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://example.com/avatar.png"
                    />
                </div>

                <div className="mt-4">
                    <button
                        onClick={updateProfile}
                        className="btn-primary flex items-center justify-center gap-2 w-full"
                        disabled={updating}
                    >
                        <Save size={20} />
                        {updating ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
                    </button>
                </div>
            </div>
        </div>
    );
}
