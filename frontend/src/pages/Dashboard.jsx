import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import Comments from '../components/Comments';

const Dashboard = () => {
    const { user, logout } = useContext(AuthContext);
    const [news, setNews] = useState([]);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [showCreateModal, setShowCreateModal] = useState(false);

    // Create News Form State
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');

    useEffect(() => {
        fetchNews();
    }, [page, search]);

    const fetchNews = async () => {
        try {
            const res = await axios.get(`http://localhost:3000/news?search=${search}&page=${page}&limit=5`);
            setNews(res.data.data || []);
        } catch (error) {
            console.error("Failed to fetch news", error);
        }
    };

    const handleCreateNews = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:3000/news', { title: newTitle, content: newContent });
            setShowCreateModal(false);
            setNewTitle('');
            setNewContent('');
            fetchNews(); // Refresh list
        } catch (error) {
            alert("Failed to create news");
        }
    };

    const handleDeleteNews = async (id) => {
        if (!confirm("Are you sure?")) return;
        try {
            await axios.delete(`http://localhost:3000/news/${id}`);
            fetchNews();
        } catch (error) {
            alert("Failed to delete news. You might not be the author.");
        }
    };

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 'bold' }}>News Portal</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Welcome, {user?.username} ({user?.role})</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                        + Create News
                    </button>
                    <button className="btn" style={{ background: 'rgba(255,255,255,0.1)' }} onClick={logout}>
                        Logout
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="card" style={{ marginBottom: '2rem', display: 'flex', gap: '1rem' }}>
                <input
                    type="text"
                    className="form-input"
                    placeholder="Search news..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* Create News Modal (Simple Inline for now) */}
            {showCreateModal && (
                <div className="card" style={{ marginBottom: '2rem', border: '1px solid var(--primary-color)' }}>
                    <h3>Create New Post</h3>
                    <form onSubmit={handleCreateNews} style={{ marginTop: '1rem' }}>
                        <div className="form-group">
                            <input
                                className="form-input"
                                placeholder="Title"
                                value={newTitle}
                                onChange={(e) => setNewTitle(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <textarea
                                className="form-input"
                                placeholder="Content"
                                rows="3"
                                value={newContent}
                                onChange={(e) => setNewContent(e.target.value)}
                                required
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button type="submit" className="btn btn-primary">Post</button>
                            <button type="button" className="btn" onClick={() => setShowCreateModal(false)} style={{ background: 'transparent' }}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            {/* News Feed */}
            <div style={{ display: 'grid', gap: '1.5rem' }}>
                {news.map(item => (
                    <div key={item.id} className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{item.title}</h2>
                            {(user.role === 'admin' || user.userId === item.authorId) && (
                                <button
                                    onClick={() => handleDeleteNews(item.id)}
                                    style={{ color: 'var(--danger-color)', background: 'none', padding: '0.5rem' }}
                                >
                                    Delete
                                </button>
                            )}
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                            By <span style={{ color: 'var(--primary-color)' }}>{item.authorName || 'Unknown'}</span> • {new Date(item.createdAt).toLocaleString()}
                        </p>
                        <p style={{ lineHeight: '1.6' }}>{item.content}</p>



                        {/* Comments Section */}
                        <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                            <Comments newsId={item.id} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Pagination */}
            <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                <button
                    className="btn"
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    style={{ width: 'auto', background: 'var(--surface-color)' }}
                >
                    Previous
                </button>
                <span style={{ display: 'flex', alignItems: 'center' }}>Page {page}</span>
                <button
                    className="btn"
                    onClick={() => setPage(p => p + 1)}
                    style={{ width: 'auto', background: 'var(--surface-color)' }}
                >
                    Next
                </button>
            </div>
        </div>
    );
};

export default Dashboard;
