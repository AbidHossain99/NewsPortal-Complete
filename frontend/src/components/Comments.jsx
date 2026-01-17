import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const Comments = ({ newsId }) => {
    const { user } = useContext(AuthContext);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [showComments, setShowComments] = useState(false);

    const fetchComments = async () => {
        try {
            const res = await axios.get(`http://localhost:3000/news/${newsId}/comments`);
            setComments(res.data || []);
        } catch (error) {
            console.error("Failed to fetch comments");
        }
    };

    const handleAddComment = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`http://localhost:3000/news/${newsId}/comments`, { content: newComment });
            setNewComment('');
            fetchComments();
        } catch (error) {
            alert("Failed to post comment");
        }
    };

    const handleDeleteComment = async (id) => {
        if (!confirm("Delete comment?")) return;
        try {
            await axios.delete(`http://localhost:3000/comments/${id}`);
            fetchComments();
        } catch (error) {
            alert("Failed to delete comment");
        }
    };

    const toggleComments = () => {
        if (!showComments) {
            fetchComments();
        }
        setShowComments(!showComments);
    };

    return (
        <div style={{ marginTop: '1rem' }}>
            <button
                onClick={toggleComments}
                style={{ background: 'none', color: 'var(--primary-color)', padding: 0 }}
            >
                {showComments ? 'Hide Comments' : 'Show Comments'}
            </button>

            {showComments && (
                <div style={{ marginTop: '1rem', paddingLeft: '1rem', borderLeft: '2px solid rgba(255,255,255,0.1)' }}>
                    {/* Comment List */}
                    <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem' }}>
                        {comments.length === 0 && <small style={{ color: 'var(--text-secondary)' }}>No comments yet.</small>}
                        {comments.map(c => (
                            <div key={c.id} style={{ background: 'rgba(0,0,0,0.2)', padding: '0.5rem', borderRadius: '4px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'baseline' }}>
                                        <small style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>{c.username}</small>
                                        <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{new Date(c.createdAt).toLocaleString()}</small>
                                    </div>
                                    {(user.role === 'admin' || user.userId === c.userId) && (
                                        <button
                                            onClick={() => handleDeleteComment(c.id)}
                                            style={{ color: 'var(--danger-color)', fontSize: '0.75rem', background: 'none', padding: 0 }}
                                        >
                                            x
                                        </button>
                                    )}
                                </div>
                                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>{c.content}</p>
                            </div>
                        ))}
                    </div>

                    {/* Add Comment Form */}
                    <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                            className="form-input"
                            style={{ padding: '0.5rem', fontSize: '0.9rem' }}
                            placeholder="Write a comment..."
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            required
                        />
                        <button type="submit" className="btn btn-primary" style={{ width: 'auto', padding: '0.5rem 1rem' }}>Post</button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default Comments;
