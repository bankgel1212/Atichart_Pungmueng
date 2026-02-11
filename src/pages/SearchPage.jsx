import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Search, Filter, Video, FileText, File } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

export default function SearchPage() {
    const [searchParams] = useSearchParams();
    const initialQuery = searchParams.get('q') || '';

    const [query, setQuery] = useState(initialQuery);
    const [category, setCategory] = useState('ทั้งหมด');
    const categories = ['ทั้งหมด', 'การศึกษา', 'เทคโนโลยี', 'ธุรกิจ', 'ศิลปะ'];
    const categoryMap = {
        'ทั้งหมด': 'All',
        'การศึกษา': 'Education',
        'เทคโนโลยี': 'Technology',
        'ธุรกิจ': 'Business',
        'ศิลปะ': 'Art'
    };
    const [contents, setContents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!supabase) return;
        fetchContents();
    }, [category, initialQuery]); // Re-fetch when category or URL query changes

    const fetchContents = async () => {
        try {
            setLoading(true);
            let queryBuilder = supabase
                .from('contents')
                .select('*')
                .eq('status', 'published')
                .order('created_at', { ascending: false });

            // Filter by Category
            if (category !== 'ทั้งหมด') {
                queryBuilder = queryBuilder.eq('category', categoryMap[category]);
            }

            // Filter by Search Query (Title or Description)
            if (query) {
                queryBuilder = queryBuilder.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
            }

            // Filter by Tag (Exact match)
            const tagQuery = searchParams.get('tag');
            if (tagQuery) {
                queryBuilder = queryBuilder.contains('tags', [tagQuery]);
            }

            const { data, error } = await queryBuilder;

            if (error) throw error;
            setContents(data || []);
        } catch (error) {
            console.error('Error fetching contents:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchContents();
    };

    return (
        <div className="fade-in">
            <div className="card mb-6">
                <h2 className="text-2xl mb-4 flex items-center gap-2">
                    <Search /> ค้นหาเนื้อหา
                </h2>

                <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
                    <div style={{ flex: 2 }}>
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="ค้นหาวิดีโอ, บทความ ฯลฯ..."
                            style={{ height: '42px' }}
                        />
                    </div>
                    <div style={{ flex: 1 }}>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            style={{ height: '42px' }}
                        >
                            <option value="ทั้งหมด">ทุกหมวดหมู่</option>
                            <option value="การศึกษา">การศึกษา</option>
                            <option value="เทคโนโลยี">เทคโนโลยี</option>
                            <option value="ธุรกิจ">ธุรกิจ</option>
                            <option value="ศิลปะ">ศิลปะ</option>
                        </select>
                    </div>
                    <button type="submit" className="btn-primary" style={{ height: '42px' }}>ค้นหา</button>
                </form>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                {loading ? (
                    <p>กำลังโหลด...</p>
                ) : contents.length === 0 ? (
                    <p className="col-span-full text-center text-sm" style={{ padding: '2rem' }}>ไม่พบเนื้อหาที่ตรงกับเงื่อนไขของคุณ</p>
                ) : (
                    contents.map((content) => (
                        <Link key={content.id} to={`/content/${content.id}`} className="card hover:shadow-lg transition-shadow" style={{ padding: 0, overflow: 'hidden', display: 'block' }}>
                            <div style={{ height: 160, background: 'var(--surface-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                                {content.thumbnail_url ? (
                                    <img src={content.thumbnail_url} alt={content.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <div className="flex flex-col items-center text-secondary">
                                        {content.content_type === 'video' ? <Video size={48} /> : content.content_type === 'pdf' ? <FileText size={48} /> : <File size={48} />}
                                    </div>
                                )}
                                <div style={{ position: 'absolute', bottom: 8, right: 8, background: 'rgba(0,0,0,0.7)', padding: '2px 6px', borderRadius: 4, fontSize: '0.75rem' }}>
                                    {content.content_type === 'video' ? 'วิดีโอ' : content.content_type === 'pdf' ? 'PDF' : content.content_type === 'article' ? 'บทความ' : content.content_type}
                                </div>
                            </div>
                            <div style={{ padding: '1rem' }}>
                                <h3 className="text-xl" style={{ marginBottom: '0.5rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{content.title}</h3>
                                <p className="text-sm" style={{ marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                    {content.description}
                                </p>
                                <div className="flex justify-between items-center text-sm" style={{ marginTop: '1rem' }}>
                                    <span style={{ background: 'var(--background-color)', padding: '2px 8px', borderRadius: 12 }}>{content.category === 'Education' ? 'การศึกษา' : content.category === 'Technology' ? 'เทคโนโลยี' : content.category === 'Business' ? 'ธุรกิจ' : content.category === 'Art' ? 'ศิลปะ' : content.category}</span>
                                    <span>{content.views_count || 0} การเข้าชม</span>
                                </div>
                            </div>
                        </Link>
                    ))
                )}
            </div>
        </div>
    );
}
