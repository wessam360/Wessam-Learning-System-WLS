'use client';

import { useState, useEffect } from 'react';
import { Edit2, Save, X, Loader2, Search, Trash2, AlertTriangle } from 'lucide-react';

interface Student {
  id: string;
  name: string;
  email: string;
  registrationId: string | null;
  phoneNumber: string | null;
  classes?: { id: string; name: string }[];
}

interface StudentDirectoryProps {
  apiBase: string;
  classes: { id: string; name: string }[];
  onChanged?: () => void;
}

export default function StudentDirectory({ apiBase, classes, onChanged }: StudentDirectoryProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', registrationId: '', phoneNumber: '', password: '', classId: '' });
  const [saving, setSaving] = useState(false);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', registrationId: '', phoneNumber: '', password: '', classId: '' });
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      let url: string;
      if (selectedClassId === '__NO_CLASS__') {
        url = `${apiBase}/students`;
      } else {
        url = selectedClassId ? `${apiBase}/students?classId=${selectedClassId}` : `${apiBase}/students`;
      }
      const res = await fetch(url);
      const data = await res.json();
      let students = data.students || [];
      if (selectedClassId === '__NO_CLASS__') {
        // Filter to students with no class assignments
        students = students.filter((s: any) => !s.classes || s.classes.length === 0);
      }
      setStudents(students);
    } catch {
      setError('Failed to load students.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudents(); }, [selectedClassId]);

  const openEdit = (s: Student) => {
    setEditingStudent(s);
    setEditForm({ name: s.name, email: s.email, registrationId: s.registrationId || '', phoneNumber: s.phoneNumber || '', password: '', classId: (s.classes && s.classes.length > 0 ? s.classes[0].id : '') });
  };

  const handleSave = async () => {
    if (!editingStudent) return;
    setSaving(true);
    setError(null);
    try {
      const newClassId = editForm.classId;
      const res = await fetch(`${apiBase}/students`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: editingStudent.id, ...editForm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update');
      setSuccess('Student updated successfully.');
      setEditingStudent(null);
      // Refresh roster view for the (possibly new) class
      if (newClassId !== selectedClassId) {
        setSelectedClassId(newClassId || '');
      } else {
        fetchStudents();
      }
      if (onChanged) onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update student');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingStudent) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/students?studentId=${deletingStudent.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove student');
      setSuccess(`Removed ${deletingStudent.name} successfully.`);
      setDeletingStudent(null);
      fetchStudents();
      if (onChanged) onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to remove student');
    } finally {
      setDeleting(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add student');
      setSuccess(`Added ${data.student.name} successfully.`);
      setShowAddModal(false);
      setAddForm({ name: '', email: '', registrationId: '', phoneNumber: '', password: '', classId: '' });
      fetchStudents();
      if (onChanged) onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add student');
    } finally {
      setAdding(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.registrationId || '').toLowerCase().includes(q) ||
      (s.phoneNumber || '').includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {error && <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/80 text-red-600 dark:text-red-300 text-sm flex items-center gap-2">{error}</div>}
      {success && <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/80 text-emerald-600 dark:text-emerald-300 text-sm flex items-center gap-2">{success}</div>}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--muted-text)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input type="text" placeholder="Search by name, email, reg ID, or phone..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="wls-input w-full text-sm" style={{ paddingLeft: '3rem' }} />
        </div>
        {classes.length > 0 && (
          <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} className="wls-input text-sm">
            <option value="">All Classes</option>
            {classes.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
            <option value="__NO_CLASS__">No Class</option>
          </select>
        )}
        <button onClick={() => setShowAddModal(true)} className="wls-btn-primary py-2 px-4 text-sm shrink-0">+ Add Student</button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-blue-500"><Loader2 className="w-6 h-6 animate-spin" /></div>
      ) : filteredStudents.length === 0 ? (
        <p className="text-xs text-[var(--muted-text)] py-8 text-center">No students found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--table-header)] text-[var(--muted-text)] uppercase font-semibold text-[10px]">
              <tr>
                <th className="py-3 px-3.5 rounded-l-lg">Reg ID</th>
                <th className="py-3 px-3.5">Name</th>
                <th className="py-3 px-3.5">Email</th>
                <th className="py-3 px-3.5">Phone</th>
                <th className="py-3 px-3.5 rounded-r-lg text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--card-border)]">
              {filteredStudents.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--table-row-hover)]">
                  <td className="py-3 px-3.5 font-mono font-semibold text-blue-500">{s.registrationId || 'N/A'}</td>
                  <td className="py-3 px-3.5 font-medium text-[var(--foreground)]">{s.name}</td>
                  <td className="py-3 px-3.5 text-[var(--muted-text)]">{s.email}</td>
                  <td className="py-3 px-3.5 text-[var(--muted-text)]">{s.phoneNumber || '—'}</td>
                  <td className="py-3 px-3.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openEdit(s)} className="wls-btn-secondary py-1.5 px-3 text-xs"><Edit2 className="w-3.5 h-3.5" /> Edit</button>
                      <button onClick={() => setDeletingStudent(s)} className="wls-btn-danger py-1.5 px-3 text-xs"><Trash2 className="w-3.5 h-3.5" /> Remove</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="wls-card max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--card-border)]">
              <h3 className="text-base font-bold text-[var(--foreground)]">Edit Student</h3>
              <button onClick={() => setEditingStudent(null)} className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1 rounded"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div><label className="text-xs font-semibold text-[var(--foreground)]">Name</label><input type="text" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              <div><label className="text-xs font-semibold text-[var(--foreground)]">Email</label><input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              <div><label className="text-xs font-semibold text-[var(--foreground)]">Registration ID</label><input type="text" value={editForm.registrationId} onChange={(e) => setEditForm({ ...editForm, registrationId: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              <div><label className="text-xs font-semibold text-[var(--foreground)]">Phone</label><input type="text" value={editForm.phoneNumber} onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              <div><label className="text-xs font-semibold text-[var(--foreground)]">New Password (leave blank to keep)</label><input type="password" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              {classes.length > 0 && (
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)]">Enrolled Class</label>
                  <select value={editForm.classId} onChange={(e) => setEditForm({ ...editForm, classId: e.target.value })} className="wls-input w-full mt-1 text-sm">
                    <option value="">No Class</option>
                    {classes.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditingStudent(null)} className="wls-btn-secondary py-2 px-4 text-sm">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="wls-btn-primary py-2 px-4 text-sm">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deletingStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="wls-card max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500 shrink-0"><AlertTriangle className="w-5 h-5" /></div>
              <div><h3 className="text-base font-bold text-[var(--foreground)]">Remove Student</h3><p className="text-xs text-[var(--muted-text)] mt-0.5">This action cannot be undone.</p></div>
            </div>
            <div className="p-4 rounded-xl bg-[var(--table-header)] border border-[var(--card-border)]">
              <p className="text-sm text-[var(--foreground)]">Are you sure you want to remove <strong>{deletingStudent.name}</strong>?</p>
              <p className="text-xs text-red-500 mt-2 font-semibold">All their records will be permanently deleted.</p>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeletingStudent(null)} className="wls-btn-secondary py-2 px-4 text-sm" disabled={deleting}>Cancel</button>
              <button onClick={handleDelete} disabled={deleting} className="wls-btn-danger py-2 px-4 text-sm">{deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Remove</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="wls-card max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--card-border)]">
              <h3 className="text-base font-bold text-[var(--foreground)]">Add New Student</h3>
              <button onClick={() => setShowAddModal(false)} className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1 rounded"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <div><label className="text-xs font-semibold text-[var(--foreground)]">Full Name *</label><input type="text" required value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              <div><label className="text-xs font-semibold text-[var(--foreground)]">Email *</label><input type="email" required value={addForm.email} onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-semibold text-[var(--foreground)]">Registration ID</label><input type="text" value={addForm.registrationId} onChange={(e) => setAddForm({ ...addForm, registrationId: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
                <div><label className="text-xs font-semibold text-[var(--foreground)]">Phone</label><input type="text" value={addForm.phoneNumber} onChange={(e) => setAddForm({ ...addForm, phoneNumber: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              </div>
              <div><label className="text-xs font-semibold text-[var(--foreground)]">Password (default: Student@123)</label><input type="password" value={addForm.password} onChange={(e) => setAddForm({ ...addForm, password: e.target.value })} className="wls-input w-full mt-1 text-sm" /></div>
              {classes.length > 0 && (
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)]">Enroll in Class</label>
                  <select value={addForm.classId} onChange={(e) => setAddForm({ ...addForm, classId: e.target.value })} className="wls-input w-full mt-1 text-sm">
                    <option value="__NO_CLASS__">No Class</option>
                    {classes.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="wls-btn-secondary py-2 px-4 text-sm">Cancel</button>
                <button type="submit" disabled={adding} className="wls-btn-primary py-2 px-4 text-sm">{adding ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Add Student</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
