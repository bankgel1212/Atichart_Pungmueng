import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Link, useNavigate } from 'react-router-dom';
import { Video, FileText, File, Search, Menu, X, ChevronRight, Play } from 'lucide-react';

export default function Home() {
    const [contents, setContents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState('ทั้งหมด');
    const [searchQuery, setSearchQuery] = useState('');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const navigate = useNavigate();

    const categories = ['ทั้งหมด', 'การศึกษา', 'เทคโนโลยี', 'ธุรกิจ', 'ศิลปะ'];
    const categoryMap = {
        'ทั้งหมด': 'All',
        'การศึกษา': 'Education',
        'เทคโนโลยี': 'Technology',
        'ธุรกิจ': 'Business',
        'ศิลปะ': 'Art'
    };

    useEffect(() => {
        fetchContents();
    }, [selectedCategory]);

    const fetchContents = async () => {
        try {
            if (!supabase) return;
            setLoading(true);
            let query = supabase
                .from('contents')
                .select('*')
                .eq('status', 'published')
                .order('created_at', { ascending: false });

            if (selectedCategory !== 'ทั้งหมด') {
                query = query.eq('category', categoryMap[selectedCategory]);
            }

            const { data, error } = await query;
            if (error) throw error;

            if (data && data.length > 0) {
                const creatorIds = [...new Set(data.map(c => c.creator_id))];
                const { data: profiles } = await supabase
                    .from('profiles')
                    .select('id, username, full_name, avatar_url')
                    .in('id', creatorIds);

                const profilesMap = (profiles || []).reduce((acc, p) => {
                    acc[p.id] = p;
                    return acc;
                }, {});

                const mergedData = data.map(c => ({
                    ...c,
                    creator: profilesMap[c.creator_id]
                }));
                setContents(mergedData);
            } else {
                setContents([]);
            }
        } catch (error) {
            console.error('Error fetching content:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
        }
    };

    const filteredContents = contents.filter(c =>
        (c.title?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (c.description?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    );

    return (
        <div className="main-layout">
            <aside className={`sidebar ${sidebarOpen ? 'visible' : ''}`}>
                <div className="flex justify-between items-center mb-6 md:hidden">
                    <span className="font-bold">หมวดหมู่</span>
                    <button onClick={() => setSidebarOpen(false)}><X size={20} /></button>
                </div>
                <h2 className="text-xl font-bold mb-6 text-primary">หมวดหมู่</h2>
                <nav className="flex flex-col gap-2">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => { setSelectedCategory(cat); setSidebarOpen(false); }}
                            className={`sidebar-item ${selectedCategory === cat ? 'active' : ''}`}
                        >
                            <span>{cat}</span>
                            {selectedCategory === cat && <ChevronRight size={16} />}
                        </button>
                    ))}
                </nav>
            </aside>

            <div className="content-area">
                <div className="flex items-center gap-4 mb-8">
                    <button className="md:hidden p-2 border rounded" onClick={() => setSidebarOpen(true)}>
                        <Menu size={20} />
                    </button>
                    <form onSubmit={handleSearch} className="relative flex-1 max-w-xl">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="ค้นหาบทเรียนที่คุณสนใจ..."
                            className="search-input"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </form>
                </div>

                <div className="mb-10">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                        {selectedCategory === 'ทั้งหมด' ? 'ค้นพบทักษะใหม่' : `หลักสูตร ${selectedCategory}`}
                    </h1>
                    <p className="text-gray-500">เรียนรู้อะไรใหม่ๆ ได้ทุกวันที่ EduFlow</p>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="card h-64 animate-pulse bg-gray-100"></div>
                        ))}
                    </div>
                ) : filteredContents.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-lg border border-dashed">
                        <p className="text-gray-500 text-lg">ไม่พบเนื้อหาในหมวดหมู่นี้</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredContents.map((content) => (
                            <Link key={content.id} to={`/content/${content.id}`} className="card">
                                <div className="aspect-video bg-gray-100 relative overflow-hidden">
                                    {content.thumbnail_url ? (
                                        <img src={content.thumbnail_url} alt={content.title} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-300">
                                            {content.content_type === 'video' ? <Video size={48} /> : <FileText size={48} />}
                                        </div>
                                    )}
                                    <div className="absolute top-2 left-2 px-2 py-1 bg-white/90 rounded text-[10px] font-bold uppercase tracking-wider shadow-sm">
                                        {content.content_type === 'video' ? 'วิดีโอ' : content.content_type === 'pdf' ? 'PDF' : content.content_type}
                                    </div>
                                </div>
                                <div className="p-4 flex flex-col flex-1">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-[10px] uppercase font-bold text-primary">{content.category}</span>
                                        <span className="text-[10px] text-gray-400">{content.views_count || 0} การเข้าชม</span>
                                    </div>
                                    <h3 className="font-bold text-gray-900 mb-2 line-clamp-2">{content.title}</h3>
                                    <p className="text-xs text-gray-500 line-clamp-2 mb-4 flex-1">{content.description}</p>
                                    <div className="flex items-center gap-2 pt-3 border-t">
                                        <div className="w-6 h-6 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                                            {content.creator?.avatar_url ? (
                                                <img src={content.creator.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-gray-500">
                                                    {content.creator?.username?.substring(0, 1)?.toUpperCase() || '?'}
                                                </div>
                                            )}
                                        </div>
                                        <span className="text-xs font-semibold text-gray-700 truncate">
                                            {content.creator?.full_name || content.creator?.username || 'ผู้สอน'}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
