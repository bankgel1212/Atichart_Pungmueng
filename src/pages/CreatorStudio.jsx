import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Edit, Trash, Video, FileText, File, Eye, EyeOff, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CreatorStudio() {
    const [contents, setContents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [showUploadForm, setShowUploadForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    // Upload/Edit Form State
    // Upload/Edit Form State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [contentType, setContentType] = useState('video');
    const [category, setCategory] = useState('Education');
    const [status, setStatus] = useState('draft');
    const [tags, setTags] = useState('');
    const [file, setFile] = useState(null);
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [currentMediaUrl, setCurrentMediaUrl] = useState(null);
    const [currentThumbnailUrl, setCurrentThumbnailUrl] = useState(null);
    const [videoUrl, setVideoUrl] = useState('');
    const [sourceType, setSourceType] = useState('file'); // 'file' or 'link'

    useEffect(() => {
        fetchContents();
    }, []);

    const fetchContents = async () => {
        try {
            setLoading(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { data, error } = await supabase
                .from('contents')
                .select('*')
                .eq('creator_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setContents(data || []);
        } catch (error) {
            console.error('Error fetching contents:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setUploading(true);
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                throw new Error('User not authenticated');
            }

            let mediaUrl = currentMediaUrl;
            let thumbnailUrl = currentThumbnailUrl;

            // 1. Handle Media Source
            if (sourceType === 'link') {
                if (!videoUrl) return alert('กรุณาระบุลิงก์วิดีโอ');
                mediaUrl = videoUrl;
            } else if (file) {
                const fileExt = file.name.split('.').pop();
                const fileName = `${Math.random()}.${fileExt}`;
                const filePath = `${user.id}/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from('content-media')
                    .upload(filePath, file, {
                        cacheControl: '3600',
                        upsert: false,
                        contentType: file.type || 'application/octet-stream' // Force content type
                    });

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('content-media')
                    .getPublicUrl(filePath);

                mediaUrl = publicUrl;
            } else if (!mediaUrl && !editingId) {
                return alert('กรุณาเลือกไฟล์');
            }

            // 2. Upload Thumbnail (if selected)
            if (thumbnailFile) {
                const fileExt = thumbnailFile.name.split('.').pop();
                const fileName = `thumb_${Math.random()}.${fileExt}`;
                const filePath = `${user.id}/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from('content-media')
                    .upload(filePath, thumbnailFile);

                if (uploadError) throw uploadError;

                const { data: { publicUrl } } = supabase.storage
                    .from('content-media')
                    .getPublicUrl(filePath);

                thumbnailUrl = publicUrl;
            }

            // Parse tags
            const tagsArray = tags.split(',').map(t => t.trim()).filter(t => t);

            // 3. Insert or Update record
            const payload = {
                title,
                description,
                content_type: contentType,
                category,
                media_url: mediaUrl,
                thumbnail_url: thumbnailUrl,
                status,
                tags: tagsArray,
                updated_at: new Date()
            };

            if (editingId) {
                // Update
                const { error: dbError } = await supabase
                    .from('contents')
                    .update(payload)
                    .eq('id', editingId);

                if (dbError) throw dbError;
                alert('อัปเดตเนื้อหาสำเร็จ!');
            } else {
                // Insert
                const { error: dbError } = await supabase.from('contents').insert([
                    {
                        creator_id: user.id,
                        ...payload,
                        created_at: new Date()
                    }
                ]);
                if (dbError) throw dbError;
                alert('อัปโหลดเนื้อหาสำเร็จ!');
            }

            setShowUploadForm(false);
            resetForm();
            fetchContents();

        } catch (error) {
            alert('Error saving content: ' + error.message);
        } finally {
            setUploading(false);
        }
    };

    const handleEdit = (content) => {
        setEditingId(content.id);
        setTitle(content.title);
        setDescription(content.description);
        setContentType(content.content_type);
        setCategory(content.category);
        setStatus(content.status);
        setTags(content.tags ? content.tags.join(', ') : '');
        setCurrentMediaUrl(content.media_url);
        setCurrentThumbnailUrl(content.thumbnail_url);

        // Handle Video Link logic for editing
        if (content.content_type === 'video') {
            setSourceType('link');
            setVideoUrl(content.media_url);
        } else {
            setSourceType('file');
            setVideoUrl('');
        }

        setFile(null);
        setThumbnailFile(null);
        setShowUploadForm(true);

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const toggleStatus = async (content) => {
        const newStatus = content.status === 'published' ? 'draft' : 'published';
        try {
            const { error } = await supabase
                .from('contents')
                .update({ status: newStatus })
                .eq('id', content.id);

            if (error) throw error;

            // Optimistic update
            setContents(contents.map(c => c.id === content.id ? { ...c, status: newStatus } : c));
        } catch (error) {
            alert('Error updating status: ' + error.message);
        }
    };

    const resetForm = () => {
        setEditingId(null);
        setTitle('');
        setDescription('');
        setContentType('video');
        setCategory('Education');
        setStatus('draft');
        setTags('');
        setFile(null);
        setThumbnailFile(null);
        setCurrentMediaUrl(null);
        setCurrentThumbnailUrl(null);
        setVideoUrl('');
        setSourceType('file');
    };

    const handleDelete = async (id) => {
        if (!window.confirm('คุณแน่ใจหรือไม่ว่าต้องการลบเนื้อหานี้?')) return;

        try {
            const { error } = await supabase.from('contents').delete().eq('id', id);
            if (error) throw error;
            setContents(contents.filter(c => c.id !== id));
        } catch (error) {
            alert('Error deleting content: ' + error.message);
        }
    };

    return (
        <div className="fade-in">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl">สตูดิโอผู้สร้าง</h2>
                <button
                    onClick={() => {
                        resetForm();
                        setShowUploadForm(!showUploadForm);
                    }}
                    className="btn-primary flex items-center gap-2"
                >
                    <Plus size={20} /> เนื้อหาใหม่
                </button>
            </div>

            {showUploadForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-90vh overflow-y-auto overflow-x-hidden flex flex-col">
                        <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
                            <h3 className="text-2xl font-bold text-gray-900">{editingId ? 'แก้ไขเนื้อหา' : 'สร้างเนื้อหาใหม่'}</h3>
                            <button
                                onClick={() => { setShowUploadForm(false); resetForm(); }}
                                className="p-2 hover:bg-gray-100 rounded-full text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                        </div>

                        <div className="p-10">
                            <form onSubmit={handleSubmit} className="flex flex-col gap-8">
                                <div className="space-y-6">
                                    <div>
                                        <label className="text-sm font-bold mb-2 block text-gray-700 uppercase tracking-wide">ชื่อหัวข้อ</label>
                                        <input
                                            type="text"
                                            required
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            placeholder="เช่น แนะนำการใช้งาน React Hooks"
                                            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all outline-none text-lg font-medium"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-sm font-bold mb-2 block text-gray-700 uppercase tracking-wide">คำอธิบาย</label>
                                        <textarea
                                            required
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder="ผู้เรียนจะได้เรียนรู้อะไรจากเนื้อหานี้?"
                                            rows={4}
                                            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all outline-none resize-none"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black mb-1 block text-blue-600 uppercase tracking-widest">Category</label>
                                            <div className="relative group">
                                                <select
                                                    value={category}
                                                    onChange={(e) => setCategory(e.target.value)}
                                                    className="w-full p-4 bg-white rounded-xl border-2 border-gray-100 text-gray-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none appearance-none cursor-pointer transition-all hover:border-gray-300"
                                                >
                                                    <option value="Education">📚 การศึกษา</option>
                                                    <option value="Technology">💻 เทคโนโลยี</option>
                                                    <option value="Business">💼 ธุรกิจ</option>
                                                    <option value="Art">🎨 ศิลปะ</option>
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 group-hover:text-blue-500 transition-colors">
                                                    <ChevronRight size={20} className="rotate-90" />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black mb-1 block text-blue-600 uppercase tracking-widest">Visibility Status</label>
                                            <div className="relative group">
                                                <select
                                                    value={status}
                                                    onChange={(e) => setStatus(e.target.value)}
                                                    className="w-full p-4 bg-white rounded-xl border-2 border-gray-100 text-gray-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none appearance-none cursor-pointer transition-all hover:border-gray-300"
                                                >
                                                    <option value="draft">📁 ฉบับร่าง (ส่วนตัว)</option>
                                                    <option value="pending_review">⏳ รอการตรวจสอบ</option>
                                                    <option value="published">🌐 เผยแพร่ (สาธารณะ)</option>
                                                </select>
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 group-hover:text-blue-500 transition-colors">
                                                    <ChevronRight size={20} className="rotate-90" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-sm font-bold mb-2 block text-gray-700 uppercase tracking-wide">แท็ก</label>
                                        <input
                                            type="text"
                                            value={tags}
                                            onChange={(e) => setTags(e.target.value)}
                                            placeholder="เช่น React, Coding, Web (แยกด้วยเครื่องหมายจุลภาค)"
                                            className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white transition-all outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="mt-4 p-8 bg-blue-50/50 rounded-2xl border border-blue-100">
                                    <h4 className="text-lg font-bold mb-6 text-gray-900 flex items-center gap-3">
                                        <div className="p-1.5 bg-blue-600 rounded-lg text-white">
                                            <FileText size={18} />
                                        </div>
                                        แหล่งที่มาเนื้อหา
                                    </h4>

                                    <div className="upload-options mb-8 p-1 bg-gray-100/80 rounded-xl inline-flex w-full">
                                        <button
                                            type="button"
                                            onClick={() => { setSourceType('file'); setContentType('image'); }}
                                            className={`flex-1 py-3 px-4 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${sourceType === 'file' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                        >
                                            <File size={18} /> อัปโหลดไฟล์
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setSourceType('link'); setContentType('video'); }}
                                            className={`flex-1 py-3 px-4 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${sourceType === 'link' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                        >
                                            <Video size={18} /> ลิงก์วิดีโอ
                                        </button>
                                    </div>

                                    {sourceType === 'link' ? (
                                        <div className="mb-0 animate-fade-in">
                                            <label className="text-sm font-bold mb-3 block text-gray-600 uppercase">URL วิดีโอ</label>
                                            <input
                                                type="url"
                                                value={videoUrl}
                                                onChange={(e) => setVideoUrl(e.target.value)}
                                                placeholder="วางลิงก์วิดีโอของคุณ (YouTube, Vimeo ฯลฯ)"
                                                className="w-full p-4 bg-white rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 outline-none shadow-sm"
                                            />
                                        </div>
                                    ) : (
                                        <div className="mb-0 animate-fade-in">
                                            <label className="text-sm font-bold mb-3 block text-gray-600 uppercase">
                                                ไฟล์เนื้อหาหลัก
                                            </label>

                                            {!file && !currentMediaUrl ? (
                                                <div className="file-upload-wrapper group">
                                                    <input
                                                        type="file"
                                                        onChange={(e) => {
                                                            const f = e.target.files[0];
                                                            setFile(f);
                                                            if (f) {
                                                                const type = f.type;
                                                                const ext = f.name.split('.').pop().toLowerCase();
                                                                if (type.includes('video') || ['mp4', 'mov', 'webm'].includes(ext)) setContentType('video');
                                                                else if (type.includes('pdf') || ext === 'pdf') setContentType('pdf');
                                                                else if (type.includes('audio') || ['mp3', 'wav', 'ogg'].includes(ext)) setContentType('audio');
                                                                else if (type.includes('image')) setContentType('image');
                                                                else setContentType('article');
                                                            }
                                                        }}
                                                        accept="video/*,image/*,application/pdf,audio/*"
                                                        className="file-input-hidden"
                                                    />
                                                    <div className="w-full p-12 border-2 border-dashed border-gray-200 rounded-3xl bg-white group-hover:border-blue-500 group-hover:bg-blue-50/20 transition-all flex flex-col items-center gap-4 cursor-pointer text-center">
                                                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 group-hover:bg-blue-100 group-hover:text-blue-500 transition-all shadow-inner">
                                                            <Plus size={40} />
                                                        </div>
                                                        <div className="space-y-1">
                                                            <p className="font-bold text-gray-900 text-xl tracking-tight">เลือกไฟล์หรือลากมาวางที่นี่</p>
                                                            <p className="text-sm text-gray-400 font-medium">วิดีโอ, PDF, เสียง, รูปภาพ (สูงสุด 50MB)</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-5 p-5 bg-blue-50/50 border-2 border-blue-200 rounded-3xl animate-fade-in shadow-sm">
                                                    <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white flex-shrink-0 shadow-lg shadow-blue-200">
                                                        <FileText size={32} />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <p className="font-black text-gray-900 truncate text-lg">{file ? file.name : 'ไฟล์ที่มีอยู่'}</p>
                                                            <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-white flex-shrink-0 animate-bounce">
                                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-3 mt-1.5">
                                                            <span className="text-[10px] font-black uppercase tracking-tighter bg-blue-600 text-white px-2 py-0.5 rounded-md">ประเภท: {contentType}</span>
                                                            {file && <span className="text-[10px] font-bold text-gray-400 uppercase">{(file.size / (1024 * 1024)).toFixed(2)} MB</span>}
                                                            {currentMediaUrl && !file && (
                                                                <a href={currentMediaUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-blue-600 hover:text-blue-700 underline decoration-2 underline-offset-4">เปิดตัวอย่าง</a>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setFile(null); if (!editingId) setCurrentMediaUrl(null); }}
                                                        className="w-12 h-12 flex items-center justify-center bg-white border border-gray-100 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-2xl transition-all hover:scale-105 active:scale-90"
                                                    >
                                                        <Trash size={22} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="mt-8 pt-8 border-t border-blue-100">
                                        <div className="flex items-center justify-between mb-4">
                                            <label className="text-xs font-black text-blue-600 uppercase tracking-widest">รูปภาพหน้าปก / รูปย่อ</label>
                                            <span className="text-[10px] font-bold text-gray-400 uppercase italic">ไม่บังคับแต่แนะนำให้ใส่</span>
                                        </div>
                                        <div className="flex gap-6 items-start">
                                            {(thumbnailFile || currentThumbnailUrl) ? (
                                                <div className="relative group w-full sm:w-72 aspect-video rounded-2xl overflow-hidden shadow-xl ring-2 ring-white bg-gray-900 border border-gray-200">
                                                    <img
                                                        src={thumbnailFile ? URL.createObjectURL(thumbnailFile) : currentThumbnailUrl}
                                                        alt="Cover"
                                                        className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-700"
                                                    />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center backdrop-blur-[2px]">
                                                        <button
                                                            type="button"
                                                            onClick={() => { setThumbnailFile(null); if (!editingId) setCurrentThumbnailUrl(null); }}
                                                            className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold text-sm transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                                                        >
                                                            <Trash size={16} /> ลบหน้าปก
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="file-upload-wrapper w-full sm:w-72 group">
                                                    <input
                                                        type="file"
                                                        onChange={(e) => setThumbnailFile(e.target.files[0])}
                                                        accept="image/*"
                                                        className="file-input-hidden"
                                                    />
                                                    <div className="w-full aspect-video border-2 border-dashed border-gray-200 rounded-2xl bg-white group-hover:border-blue-500 group-hover:bg-blue-50/20 transition-all flex flex-col items-center justify-center text-gray-400 cursor-pointer shadow-sm">
                                                        <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3 group-hover:bg-blue-100 group-hover:text-blue-600 transition-all">
                                                            <Edit size={24} />
                                                        </div>
                                                        <span className="text-sm font-bold group-hover:text-blue-600 transition-colors">เลือกรูปภาพหน้าปก</span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>

                        <div className="p-8 border-t border-gray-100 bg-white flex justify-end gap-4 rounded-b-2xl sticky bottom-0 z-10">
                            <button
                                type="button"
                                className="px-8 py-4 rounded-2xl text-sm font-black text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-all uppercase tracking-widest"
                                onClick={() => { setShowUploadForm(false); resetForm(); }}
                            >
                                ยกเลิก
                            </button>
                            <button
                                type="submit"
                                onClick={handleSubmit}
                                className="px-12 py-4 rounded-2xl text-sm font-black bg-blue-600 hover:bg-blue-700 text-white shadow-2xl shadow-blue-200 hover:shadow-blue-300 transition-all transform hover:-translate-y-1 active:translate-y-0 active:scale-95 disabled:opacity-50 flex items-center gap-3 uppercase tracking-widest"
                                disabled={uploading}
                            >
                                {uploading ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        กำลังดำเนินการ...
                                    </>
                                ) : (
                                    <>
                                        {editingId ? 'บันทึกการเปลี่ยนแปลง' : 'ปล่อยเนื้อหา'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {loading ? (
                    <div className="col-span-full py-12 text-center">
                        <p className="text-gray-500 font-bold">กำลังโหลดเนื้อหา...</p>
                    </div>
                ) : contents.length === 0 ? (
                    <div className="col-span-full py-20 text-center bg-white rounded-lg border border-dashed border-gray-300">
                        <p className="text-gray-500 font-bold">คุณยังไม่ได้อัปโหลดเนื้อหาใดๆ</p>
                    </div>
                ) : (
                    contents.map((content) => (
                        <div key={content.id} className="card flex flex-col h-full bg-white group border border-gray-200 shadow-sm hover:shadow-md transition-all">
                            <div className="aspect-video bg-gray-50 flex items-center justify-center relative overflow-hidden border-b border-gray-100">
                                {content.thumbnail_url ? (
                                    <img src={content.thumbnail_url} alt={content.title} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                                ) : (
                                    <div className="text-gray-300">
                                        {content.content_type === 'video' ? <Video size={40} /> : content.content_type === 'pdf' ? <FileText size={40} /> : <File size={40} />}
                                    </div>
                                )}
                                <div className={`absolute top-3 left-3 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${content.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                                    {content.status === 'published' ? 'เผยแพร่แล้ว' : content.status === 'pending_review' ? 'รอตรวจสอบ' : 'ฉบับร่าง'}
                                </div>
                            </div>

                            <div className="p-4 flex flex-col flex-1">
                                <h3 className="text-md font-bold text-gray-900 mb-1 line-clamp-2 min-h-[2.5rem]">
                                    {content.title}
                                </h3>
                                <div className="flex items-center gap-2 text-[11px] text-gray-500 font-medium mb-4">
                                    <span className="capitalize">{content.content_type === 'video' ? 'วิดีโอ' : content.content_type === 'pdf' ? 'PDF' : content.content_type === 'article' ? 'บทความ' : 'สื่อ'}</span>
                                    <span>•</span>
                                    <span>{content.category === 'Education' ? 'การศึกษา' : content.category === 'Technology' ? 'เทคโนโลยี' : content.category === 'Business' ? 'ธุรกิจ' : 'ศิลปะ'}</span>
                                </div>

                                <div className="flex items-center justify-between gap-2 mt-auto pt-4 border-t border-gray-50">
                                    <button
                                        className={`p-2 rounded-md transition-all ${content.status === 'published' ? 'bg-green-50 text-green-600 hover:bg-green-100' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}
                                        onClick={() => toggleStatus(content)}
                                        title={content.status === 'published' ? 'Unpublish' : 'Publish'}
                                    >
                                        {content.status === 'published' ? <Eye size={18} /> : <EyeOff size={18} />}
                                    </button>

                                    <div className="flex gap-2">
                                        <button
                                            className="p-2 bg-gray-50 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-md transition-all"
                                            onClick={() => handleEdit(content)}
                                            title="Edit"
                                        >
                                            <Edit size={18} />
                                        </button>
                                        <button
                                            className="p-2 bg-gray-50 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-md transition-all"
                                            onClick={() => handleDelete(content.id)}
                                            title="Delete"
                                        >
                                            <Trash size={18} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
