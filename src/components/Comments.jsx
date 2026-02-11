import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { MessageSquare, Send, Reply, CornerDownRight } from 'lucide-react';

export default function Comments({ contentId }) {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [replyTo, setReplyTo] = useState(null);
    const [replyText, setReplyText] = useState('');
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);

    useEffect(() => {
        supabase.auth.getUser().then(({ data }) => setUser(data.user));
        fetchComments();

        // Subscribe to changes
        const channel = supabase
            .channel(`content-comments-${contentId}`)
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'comments', filter: `content_id=eq.${contentId}` },
                () => {
                    fetchComments(); // Simplest way to keep user profiles synced
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [contentId]);

    const fetchComments = async () => {
        try {
            const { data, error } = await supabase
                .from('comments')
                .select(`
                    *,
                    profiles (username, avatar_url, full_name)
                `)
                .eq('content_id', contentId)
                .order('created_at', { ascending: true }); // Order by time for threading

            if (error) throw error;
            setComments(data);
        } catch (error) {
            console.error('Error fetching comments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e, parentId = null) => {
        e.preventDefault();
        const text = parentId ? replyText : newComment;
        if (!text.trim() || !user) return;

        try {
            const { error } = await supabase.from('comments').insert([
                {
                    content_id: contentId,
                    user_id: user.id,
                    text: text.trim(),
                    parent_id: parentId
                },
            ]);

            if (error) throw error;

            if (parentId) {
                setReplyTo(null);
                setReplyText('');
            } else {
                setNewComment('');
            }
        } catch (error) {
            alert('Error posting comment: ' + error.message);
        }
    };

    // Organize comments into threads
    const rootComments = comments.filter(c => !c.parent_id);
    const repliesMap = comments.filter(c => c.parent_id).reduce((acc, reply) => {
        if (!acc[reply.parent_id]) acc[reply.parent_id] = [];
        acc[reply.parent_id].push(reply);
        return acc;
    }, {});

    const CommentItem = ({ comment, isReply = false }) => (
        <div className={`flex flex-col gap-3 ${isReply ? 'ml-8 mt-4' : 'mt-6'}`}>
            <div className={`p-5 rounded-2xl shadow-sm border border-gray-100 ${isReply ? 'bg-gray-50/50' : 'bg-white'}`}>
                <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs overflow-hidden">
                            {comment.profiles?.avatar_url ? (
                                <img src={comment.profiles.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                            ) : (
                                (comment.profiles?.full_name || comment.profiles?.username || '?').substring(0, 1).toUpperCase()
                            )}
                        </div>
                        <div>
                            <p className="font-black text-gray-900 text-sm">{comment.profiles?.full_name || comment.profiles?.username || 'ผู้ใช้งาน'}</p>
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                                {new Date(comment.created_at).toLocaleDateString()}
                            </p>
                        </div>
                    </div>

                    {!isReply && user && (
                        <button
                            onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                            className="text-xs font-black text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-full transition-all"
                        >
                            <Reply size={14} /> {replyTo === comment.id ? 'ยกเลิก' : 'ตอบกลับ'}
                        </button>
                    )}
                </div>

                <p className="text-gray-700 text-sm leading-relaxed">{comment.text}</p>
            </div>

            {/* Reply Form */}
            {replyTo === comment.id && (
                <form onSubmit={(e) => handleSubmit(e, comment.id)} className="ml-8 flex gap-3 animate-fade-in">
                    <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`ตอบกลับ ${comment.profiles?.username || '...'}...`}
                        className="flex-1 py-3 px-5 rounded-xl border-2 border-blue-100 focus:border-blue-500 outline-none text-sm transition-all shadow-inner"
                        autoFocus
                    />
                    <button type="submit" className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg active:scale-95">
                        <Send size={18} />
                    </button>
                </form>
            )}

            {/* Render Replies */}
            {repliesMap[comment.id]?.map(reply => (
                <CommentItem key={reply.id} comment={reply} isReply={true} />
            ))}
        </div>
    );

    return (
        <div className="mt-16 pt-10 border-t border-gray-100">
            <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-black text-gray-900 flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                        <MessageSquare size={24} />
                    </div>
                    ความคิดเห็น <span className="text-gray-300 font-medium">({comments.length})</span>
                </h3>
            </div>

            {user ? (
                <form onSubmit={(e) => handleSubmit(e)} className="flex gap-4 mb-12 group">
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="แบ่งปันความคิดเห็นของคุณเกี่ยวกับเนื้อหานี้..."
                            className="w-full py-4 px-6 rounded-2xl border-2 border-gray-100 focus:border-blue-500 outline-none text-gray-900 transition-all shadow-sm group-focus-within:shadow-blue-100 group-focus-within:shadow-xl"
                        />
                    </div>
                    <button type="submit" className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 active:scale-95 flex items-center gap-2">
                        <Send size={18} /> โพสต์
                    </button>
                </form>
            ) : (
                <div className="mb-12 p-6 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200 text-center">
                    <p className="text-gray-500 font-bold">
                        กรุณา <a href="/auth" className="text-blue-600 hover:underline">เข้าสู่ระบบ</a> เพื่อร่วมแสดงความคิดเห็น
                    </p>
                </div>
            )}

            <div className="flex flex-col">
                {loading ? (
                    <div className="flex flex-col gap-4">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-24 bg-gray-50 rounded-2xl animate-pulse"></div>
                        ))}
                    </div>
                ) : rootComments.length === 0 ? (
                    <div className="text-center py-16">
                        <p className="text-gray-400 font-medium italic">ยังไม่มีความคิดเห็น มาร่วมแสดงความคิดเห็นเป็นคนแรกกันเถอะ!</p>
                    </div>
                ) : (
                    rootComments.map((comment) => (
                        <CommentItem key={comment.id} comment={comment} />
                    ))
                )}
            </div>
        </div>
    );
}
