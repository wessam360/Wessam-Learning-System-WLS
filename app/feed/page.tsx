'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FormattedContent } from '@/components/FormattedContent';
import {
  MessageCircle,
  Send,
  ThumbsUp,
  User,
  Loader2,
  Menu,
  X,
  Home,
  LogOut,
  Settings,
  KeyRound,
  Save,
  Upload,
  Mail,
  Phone,
} from 'lucide-react';

interface PostItem {
  id: string;
  content: string;
  author: { id: string; name: string; role: string; profilePhoto: string | null };
  classes: { id: string; name: string }[];
  createdAt: string;
  commentCount: number;
  likeCount: number;
  likedByMe: boolean;
}

export default function FeedPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [profileBio, setProfileBio] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [availableClasses, setAvailableClasses] = useState<{ id: string; name: string }[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  const [postComments, setPostComments] = useState<Record<string, any[]>>({});
  const [commentText, setCommentText] = useState<Record<string, string>>({});

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (!data?.user) {
          router.replace('/login');
          return;
        }
        setUser(data.user);
        setAuthChecked(true);
        // Fetch profile
        const profRes = await fetch('/api/student/profile');
        if (profRes.ok) {
          const profData = await profRes.json();
          if (profData.profile) {
            setProfile(profData.profile);
            setProfileBio(profData.profile.bio || '');
            setProfileEmail(profData.profile.email || '');
            setProfilePhone(profData.profile.phoneNumber || '');
            setProfilePhoto(profData.profile.profilePhoto || null);
          }
        }
      } catch {
        router.replace('/login');
      }
    };
    checkAuth();
  }, [router]);

  const fetchClasses = async () => {
    try {
      if (user?.role === 'STUDENT') {
        const res = await fetch('/api/student/classes');
        const data = await res.json();
        if (data.classes) setAvailableClasses(data.classes);
      } else if (user?.role === 'TRAINER') {
        const res = await fetch('/api/trainer/classes');
        const data = await res.json();
        if (data.classes) setAvailableClasses(data.classes);
      }
    } catch {
      // ignore
    }
  };

  const fetchFeed = async () => {
    setLoading(true);
    try {
      const url = classFilter ? `/api/feed?classId=${classFilter}` : '/api/feed';
      const res = await fetch(url);
      const data = await res.json();
      if (data.posts) setPosts(data.posts);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authChecked) {
      fetchClasses();
      fetchFeed();
    }
  }, [authChecked, classFilter]);

  const handlePost = async () => {
    if (!newPostContent.trim()) return;
    setPosting(true);
    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newPostContent, classIds: selectedClasses }),
      });
      const data = await res.json();
      if (data.success) {
        setPosts((prev) => [data.post, ...prev]);
        setNewPostContent('');
        setSelectedClasses([]);
      }
    } catch {
      // ignore
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId: string) => {
    const res = await fetch(`/api/feed/${postId}/like`, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, likedByMe: data.liked, likeCount: data.liked ? p.likeCount + 1 : p.likeCount - 1 }
            : p
        )
      );
    }
  };

  const handleComment = async (postId: string) => {
    const text = commentText[postId]?.trim();
    if (!text) return;
    const res = await fetch(`/api/feed/${postId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text }),
    });
    const data = await res.json();
    if (data.comment) {
      setPostComments((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), data.comment],
      }));
      setCommentText((prev) => ({ ...prev, [postId]: '' }));
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p))
      );
    }
  };

  const toggleComments = async (postId: string) => {
    if (expandedPost === postId) {
      setExpandedPost(null);
    } else {
      setExpandedPost(postId);
      if (!postComments[postId]) {
        const res = await fetch(`/api/feed/${postId}/comments`);
        const data = await res.json();
        if (data.comments) {
          setPostComments((prev) => ({ ...prev, [postId]: data.comments }));
        }
      }
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Delete this post?')) return;
    const res = await fetch(`/api/feed/${postId}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const dashboardUrl = user?.role === 'STUDENT' ? '/student/dashboard' : user?.role === 'TRAINER' ? '/trainer/dashboard' : '/admin/dashboard';

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
      {/* Top bar */}
      <header className="sticky top-0 z-50 w-full border-b border-[var(--sidebar-border)] bg-[var(--sidebar-bg)]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <img src="/images.png" alt="WLS" className="w-9 h-9 rounded-xl object-cover shadow-md shadow-blue-500/20" />
            <span className="font-bold text-sm sm:text-base tracking-tight text-[var(--foreground)]">
              Social Feed
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href={dashboardUrl} className="text-xs text-[var(--muted-text)] hover:text-[var(--foreground)] transition-colors">
              Dashboard
            </Link>
            <button
              type="button"
              onClick={() => setShowProfile(!showProfile)}
              className="text-xs text-[var(--muted-text)] hover:text-[var(--foreground)] transition-colors flex items-center gap-1"
            >
              <Settings className="w-3.5 h-3.5" /> Profile
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Profile panel */}
        {showProfile && (
          <div className="wls-card p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--card-border)]">
              <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                <Settings className="w-5 h-5 text-blue-500" /> Edit Profile
              </h3>
              <button type="button" onClick={() => setShowProfile(false)} className="text-[var(--muted-text)] hover:text-[var(--foreground)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile photo */}
            <div className="flex items-center gap-4">
              <div className="relative">
                {profilePhoto ? (
                  <img src={profilePhoto} alt="Profile" className="w-16 h-16 rounded-xl object-cover border border-[var(--card-border)]" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500">
                    <User className="w-8 h-8" />
                  </div>
                )}
                <label className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center cursor-pointer shadow-md hover:bg-blue-700 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 2 * 1024 * 1024) {
                        setProfileMessage({ type: 'error', text: 'Image must be under 2MB.' });
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setProfilePhoto(reader.result as string);
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--foreground)]">{profile?.name || user?.name}</p>
                <p className="text-xs text-[var(--muted-text)]">{profile?.email || user?.email}</p>
              </div>
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[var(--foreground)]">Email Address</label>
                <input
                  type="email"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="wls-input w-full mt-1.5 text-sm"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--foreground)]">Phone Number</label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="wls-input w-full mt-1.5 text-sm"
                  placeholder="+1 234 567 890"
                />
              </div>
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--foreground)]">Bio</label>
              <textarea
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                placeholder="Tell us about yourself..."
                className="wls-input w-full min-h-[80px] text-sm"
                rows={3}
              />
            </div>

            {/* Password Change */}
            <div className="space-y-3 pt-4 border-t border-[var(--card-border)]">
              <h4 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-500" /> Change Password
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)]">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="wls-input w-full mt-1.5 text-sm"
                    placeholder="Current password"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)]">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="wls-input w-full mt-1.5 text-sm"
                    placeholder="New password (min 6 chars)"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)]">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="wls-input w-full mt-1.5 text-sm"
                    placeholder="Confirm new password"
                  />
                </div>
              </div>
            </div>

            {profileMessage && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold ${
                  profileMessage.type === 'success'
                    ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-500'
                    : 'bg-red-500/15 border border-red-500/40 text-red-500'
                }`}
              >
                {profileMessage.text}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={async () => {
                  setProfileSaving(true);
                  setProfileMessage(null);
                  try {
                    const body: any = { bio: profileBio, email: profileEmail, phoneNumber: profilePhone, profilePhoto: profilePhoto };
                    if (newPassword) {
                      if (newPassword !== confirmPassword) {
                        throw new Error('New passwords do not match.');
                      }
                      body.currentPassword = currentPassword;
                      body.newPassword = newPassword;
                    }
                    const res = await fetch('/api/student/profile', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(body),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || 'Failed to update profile');
                    setProfile(data.profile);
                    setProfileBio(data.profile.bio || '');
                    setProfileEmail(data.profile.email || '');
                    setProfilePhone(data.profile.phoneNumber || '');
                    setProfilePhoto(data.profile.profilePhoto || null);
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                    setProfileMessage({ type: 'success', text: data.message || 'Profile updated successfully.' });
                  } catch (err: any) {
                    setProfileMessage({ type: 'error', text: err.message });
                  } finally {
                    setProfileSaving(false);
                  }
                }}
                disabled={profileSaving}
                className="wls-btn-primary py-2 px-5 text-xs font-semibold shadow-md"
              >
                {profileSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </div>
        )}

        {/* Post composer */}
        <div className="wls-card p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500 shrink-0">
              <User className="w-4 h-4" />
            </div>
            <textarea
              value={newPostContent}
              onChange={(e) => setNewPostContent(e.target.value)}
              placeholder="Share a query or question..."
              className="wls-input flex-1 min-h-[60px] text-sm resize-none"
              rows={2}
            />
          </div>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-[var(--muted-text)]">Filter:</span>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="wls-input text-xs py-1.5 px-2"
              >
                <option value="">All Classes</option>
                {availableClasses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-[var(--muted-text)]">Target:</span>
              {availableClasses.map((c) => {
                const isSelected = selectedClasses.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedClasses((prev) =>
                        isSelected ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                      );
                    }}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      isSelected
                        ? 'bg-blue-500/15 border-blue-500/40 text-blue-500'
                        : 'bg-[var(--table-header)] border-[var(--card-border)] text-[var(--muted-text)] hover:border-blue-500/40'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
              {selectedClasses.length === 0 && (
                <span className="text-[10px] text-[var(--muted-text)]">(Global)</span>
              )}
            </div>
            <button
              type="button"
              onClick={handlePost}
              disabled={posting || !newPostContent.trim()}
              className="wls-btn-primary py-2 px-4 text-xs font-semibold shadow-md"
            >
              {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {posting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </div>

        {/* Feed list */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
          </div>
        ) : posts.length === 0 ? (
          <div className="wls-card p-8 text-center">
            <MessageCircle className="w-10 h-10 text-[var(--muted-text)] mx-auto mb-3" />
            <p className="text-sm text-[var(--muted-text)]">No posts yet. Be the first to share a query!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <div key={post.id} className="wls-card p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500 shrink-0">
                    {post.author.profilePhoto ? (
                      <img src={post.author.profilePhoto} alt="" className="w-9 h-9 rounded-xl object-cover" />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-[var(--foreground)]">{post.author.name}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--table-header)] text-[var(--muted-text)]">
                        {post.author.role}
                      </span>
                      {post.classes && post.classes.length > 0 && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500">
                          {post.classes.map((c) => c.name).join(', ')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted-text)] mt-0.5">
                      {new Date(post.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {(post.author.id === user?.id || user?.role === 'ADMIN' || user?.role === 'TRAINER') && (
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      className="text-[10px] text-[var(--muted-text)] hover:text-red-500 transition-colors"
                    >
                      Delete
                    </button>
                  )}
                </div>
                <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">{post.content}</p>
                <div className="flex items-center gap-4 pt-2 border-t border-[var(--card-border)]">
                  <button
                    type="button"
                    onClick={() => handleLike(post.id)}
                    className={`flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                      post.likedByMe ? 'text-blue-500' : 'text-[var(--muted-text)] hover:text-blue-500'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" /> {post.likeCount}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleComments(post.id)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted-text)] hover:text-blue-500 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> {post.commentCount}
                  </button>
                </div>

                {expandedPost === post.id && (
                  <div className="space-y-3 pt-2">
                    {(postComments[post.id] || []).map((c: any) => (
                      <div key={c.id} className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--table-row-hover)]">
                        <div className="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500 shrink-0">
                          {c.author.profilePhoto ? (
                            <img src={c.author.profilePhoto} alt="" className="w-7 h-7 rounded-lg object-cover" />
                          ) : (
                            <User className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[var(--foreground)]">{c.author.name}</span>
                            <span className="text-[10px] text-[var(--muted-text)]">{new Date(c.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="text-xs text-[var(--foreground)] mt-1">{c.content}</p>
                        </div>
                        {(c.author.id === user?.id || user?.role === 'ADMIN' || user?.role === 'TRAINER') && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm('Delete this comment?')) return;
                              const res = await fetch(`/api/feed/${post.id}/comments/${c.id}`, { method: 'DELETE' });
                              const data = await res.json();
                              if (data.success) {
                                setPostComments((prev) => ({
                                  ...prev,
                                  [post.id]: (prev[post.id] || []).filter((cm: any) => cm.id !== c.id),
                                }));
                                setPosts((prev) =>
                                  prev.map((p) => (p.id === post.id ? { ...p, commentCount: Math.max(0, p.commentCount - 1) } : p))
                                );
                              }
                            }}
                            className="text-[10px] text-[var(--muted-text)] hover:text-red-500 transition-colors"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentText[post.id] || ''}
                        onChange={(e) => setCommentText((prev) => ({ ...prev, [post.id]: e.target.value }))}
                        placeholder="Write a comment..."
                        className="wls-input flex-1 text-xs py-2"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && commentText[post.id]?.trim()) {
                            handleComment(post.id);
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleComment(post.id)}
                        className="wls-btn-primary py-2 px-3 text-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}