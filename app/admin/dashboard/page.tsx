'use client';

import React, { useState, useEffect } from 'react';
import StudentDirectory from '@/components/StudentDirectory';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  BookOpen,
  Users,
  UserCheck,
  Upload,
  Plus,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  GraduationCap,
  RefreshCw,
  Search,
  LayoutDashboard,
  Layers,
  FileSpreadsheet,
  ArrowRight,
  Menu,
  X,
  LogOut,
  ChevronRight,
  UserX,
  FileText,
} from 'lucide-react';

interface ClassItem {
  id: string;
  name: string;
  description: string | null;
  trainers: { trainer: { id: string; name: string; email: string } }[];
  _count: { students: number; quizzes: number; assignments: number };
}

interface TrainerItem {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  trainerClasses: { class: { id: string; name: string } }[];
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);

  // Guard: ensure admin is authenticated before rendering dashboard
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.replace('/login');
          return;
        }
        const data = await res.json();
        if (data?.user?.role !== 'ADMIN') {
          router.replace('/login');
          return;
        }
      } catch {
        router.replace('/login');
        return;
      } finally {
        setAuthChecked(true);
      }
    };
    checkAuth();
  }, []);

  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'CLASSES' | 'TRAINERS' | 'CSV_IMPORT' | 'STUDENT_DIRECTORY'>('OVERVIEW');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [trainers, setTrainers] = useState<TrainerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Forms
  const [newClassName, setNewClassName] = useState('');
  const [newClassDesc, setNewClassDesc] = useState('');
  const [creatingClass, setCreatingClass] = useState(false);

  const [newTrainerName, setNewTrainerName] = useState('');
  const [newTrainerEmail, setNewTrainerEmail] = useState('');
  const [newTrainerPhone, setNewTrainerPhone] = useState('');
  const [newTrainerPassword, setNewTrainerPassword] = useState('');
  const [creatingTrainer, setCreatingTrainer] = useState(false);

  const [assignClassId, setAssignClassId] = useState('');
  const [assignTrainerId, setAssignTrainerId] = useState('');
  const [assigningTrainer, setAssigningTrainer] = useState(false);

  // Deleting
  const [deletingTrainerId, setDeletingTrainerId] = useState<string | null>(null);
  const [deletingClassId, setDeletingClassId] = useState<string | null>(null);

  // CSV / Excel Import
  const [importMode, setImportMode] = useState<'paste' | 'file'>('file');
  const [targetClassId, setTargetClassId] = useState('');
  const [csvContent, setCsvContent] = useState('');
  const [csvFileName, setCsvFileName] = useState('');
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const [importResult, setImportResult] = useState<any | null>(null);

  // Class detail viewer
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [classStudents, setClassStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [classesRes, trainersRes] = await Promise.all([
        fetch('/api/admin/classes'),
        fetch('/api/admin/trainers'),
      ]);

      if (classesRes.status === 401 || trainersRes.status === 401) {
        router.push('/login');
        return;
      }

      const classesData = await classesRes.json();
      const trainersData = await trainersRes.json();

      if (classesData.classes) {
        setClasses(classesData.classes);
        if (classesData.classes.length > 0 && !targetClassId) {
          setTargetClassId(classesData.classes[0].id);
        }
      }
      if (trainersData.trainers) {
        setTrainers(trainersData.trainers);
      }
    } catch {
      setError('Failed to connect to server. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalStudentsCount = classes.reduce((acc: number, c: any) => acc + (c._count?.students || 0), 0);
  const totalQuizzesCount = classes.reduce((acc: number, c: any) => acc + (c._count?.quizzes || 0), 0);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setCreatingClass(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newClassName.trim(), description: newClassDesc.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create class');
      setSuccess(`Class "${data.class.name}" created successfully.`);
      setNewClassName('');
      setNewClassDesc('');
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreatingClass(false);
    }
  };

  const handleDeleteClass = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to permanently delete class "${name}"? This removes all enrolled student links, quizzes, and assignments.`)) return;
    setDeletingClassId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/classes/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete class');
      setSuccess(`Class "${name}" deleted.`);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDeletingClassId(null);
    }
  };

  const handleCreateTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrainerName || !newTrainerEmail || !newTrainerPassword) return;
    setCreatingTrainer(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/trainers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CREATE',
          name: newTrainerName.trim(),
          email: newTrainerEmail.trim().toLowerCase(),
          phoneNumber: newTrainerPhone.trim() || undefined,
          password: newTrainerPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create trainer');
      setSuccess(`Trainer ${data.trainer.name} registered.`);
      setNewTrainerName('');
      setNewTrainerEmail('');
      setNewTrainerPhone('');
      setNewTrainerPassword('');
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreatingTrainer(false);
    }
  };

  const handleDeleteTrainer = async (trainerId: string, trainerName: string) => {
    if (!confirm(`Are you sure you want to permanently remove trainer "${trainerName}"? This unassigns them from all classes.`)) return;
    setDeletingTrainerId(trainerId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/trainers?trainerId=${trainerId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete trainer');
      setSuccess(`Trainer "${trainerName}" has been removed from the academy.`);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDeletingTrainerId(null);
    }
  };

  const handleAssignTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignClassId || !assignTrainerId) return;

    // "No Class" sentinel — skip actual assignment
    if (assignClassId === '__NO_CLASS__') {
      setSuccess('Trainer set to No Class (unassigned).');
      setAssignClassId('');
      setAssignTrainerId('');
      return;
    }

    setAssigningTrainer(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/trainers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ASSIGN',
          classId: assignClassId,
          trainerId: assignTrainerId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to assign trainer');
      setSuccess('Trainer assigned to class.');
      setAssignClassId('');
      setAssignTrainerId('');
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAssigningTrainer(false);
    }
  };

  const handleUnassignTrainer = async (classId: string, trainerId: string) => {
    try {
      const res = await fetch('/api/admin/trainers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'UNASSIGN', classId, trainerId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to unassign trainer');
      setSuccess('Trainer unassigned from class.');
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
    if (isExcel) {
      // Excel files are sent as binary — store the File object
      setExcelFile(file);
      setCsvContent('__excel__'); // sentinel so submit button enables
    } else {
      setExcelFile(null);
      const reader = new FileReader();
      reader.onload = (event) => {
        setCsvContent((event.target?.result as string) || '');
      };
      reader.readAsText(file);
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetClassId) {
      setError('Please select a target class.');
      return;
    }
    if (importMode === 'paste' && !csvContent.trim()) {
      setError('Please paste CSV data into the text area.');
      return;
    }
    if (importMode === 'file' && !csvFileName) {
      setError('Please select a CSV or Excel file.');
      return;
    }
    setImportingCsv(true);
    setError(null);
    setSuccess(null);
    setImportResult(null);
    try {
      let res: Response;

      if (importMode === 'paste') {
        // Send as JSON with pasted CSV text
        res = await fetch('/api/admin/students/import-csv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ classId: targetClassId, csvContent }),
        });
      } else if (excelFile) {
        // Send Excel file as multipart
        const form = new FormData();
        form.append('classId', targetClassId);
        form.append('file', excelFile);
        res = await fetch('/api/admin/students/import-csv', { method: 'POST', body: form });
      } else {
        // Send CSV file as multipart
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const form = new FormData();
        form.append('classId', targetClassId);
        form.append('file', blob, csvFileName || 'students.csv');
        res = await fetch('/api/admin/students/import-csv', { method: 'POST', body: form });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');
      setImportResult(data);
      setSuccess(`✓ ${data.count} students imported successfully into the selected class.`);
      setCsvContent('');
      setCsvFileName('');
      setExcelFile(null);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setImportingCsv(false);
    }
  };

  const downloadSampleCsv = () => {
    const csvContent =
      'registration_id,student_name,phone_number,password\n' +
      'REG-2026-001,Ali Hassan,+923001234567,default@123\n' +
      'REG-2026-002,Fatima Zahra,+923007654321,default@123\n' +
      'REG-2026-003,Zain Ahmed,+923129876543,default@123\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'wls_students_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const viewClassStudents = async (classItem: ClassItem) => {
    setSelectedClassId(classItem.id);
    setLoadingStudents(true);
    try {
      const res = await fetch(`/api/trainer/classes?classId=${classItem.id}`);
      const data = await res.json();
      if (data.classes) {
        const found = data.classes.find((c: any) => c.id === classItem.id);
        setClassStudents(found?.students || []);
      }
    } catch {
      setClassStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const navItems = [
    { id: 'OVERVIEW', label: 'Platform Overview', icon: LayoutDashboard },
    { id: 'CLASSES', label: 'Classes & Courses', icon: BookOpen, count: classes.length },
    { id: 'TRAINERS', label: 'Trainer Directory', icon: UserCheck, count: trainers.length },
    { id: 'CSV_IMPORT', label: 'Bulk Student Import', icon: Upload },
    { id: 'STUDENT_DIRECTORY', label: 'Student Directory', icon: Users },
  ];

  if (!authChecked) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-[var(--background)]">
        <aside className="hidden md:block w-72 shrink-0 p-5 border-r border-[var(--card-border)]">
          <div className="space-y-3">
            <div className="h-4 w-32 bg-[var(--card-border)] animate-pulse rounded" />
            <div className="h-4 w-24 bg-[var(--card-border)] animate-pulse rounded" />
          </div>
        </aside>
        <main className="flex-1 p-5 sm:p-8 space-y-6">
          <div className="space-y-4">
            <div className="h-6 w-48 bg-[var(--card-border)] animate-pulse rounded" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="wls-card p-6 space-y-3">
                  <div className="h-4 w-3/4 bg-[var(--card-border)] animate-pulse rounded" />
                  <div className="h-3 w-1/2 bg-[var(--card-border)] animate-pulse rounded" />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-[var(--background)]">
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
        />
      )}

      {/* Professional LMS Sidebar */}
      <aside
        className={`wls-sidebar fixed md:sticky top-0 md:top-16 z-50 md:z-30 h-screen md:h-[calc(100vh-4rem)] w-72 shrink-0 p-5 sm:p-6 flex flex-col justify-between transition-transform duration-300 ease-in-out shadow-2xl md:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="space-y-6">
          {/* Brand/Role Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[var(--sidebar-border)]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[var(--foreground)]">Admin Console</h2>
                <p className="text-[11px] text-[var(--muted-text)]">Master Management</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-[var(--muted-text)] hover:text-[var(--foreground)] hover:bg-[var(--card-border)]/50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 dark:bg-blue-950/70 text-white dark:text-blue-400 border border-blue-600 dark:border-blue-800/80 shadow-sm'
                      : 'text-[var(--muted-text)] hover:text-[var(--foreground)] hover:bg-[var(--card-border)]/40'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-blue-500' : 'text-[var(--muted-text)]'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.count !== undefined && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        isActive
                          ? 'bg-blue-200/50 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300'
                          : 'bg-[var(--card-border)] text-[var(--muted-text)]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Card */}
        <div className="pt-4 border-t border-[var(--sidebar-border)] space-y-3">
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-full bg-blue-500/10 text-blue-500 font-bold flex items-center justify-center text-xs border border-blue-500/20">
              WA
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-[var(--foreground)] truncate">Master Admin</span>
              <span className="text-[11px] text-[var(--muted-text)] truncate">wessamaftab@gmail.com</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Responsive Canvas */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 max-w-7xl mx-auto w-full">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--card-border)]">
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] text-[var(--foreground)] shadow-sm"
              aria-label="Open navigation sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--foreground)]">
                {activeTab === 'OVERVIEW' && 'Platform Overview'}
                {activeTab === 'CLASSES' && 'Classes & Courses Management'}
                {activeTab === 'TRAINERS' && 'Trainer Directory & Staffing'}
                {activeTab === 'CSV_IMPORT' && 'Bulk Student Ingestion'}
                {activeTab === 'STUDENT_DIRECTORY' && 'Student Directory & Credentials'}
              </h1>
              <p className="text-xs text-[var(--muted-text)] mt-0.5">
                Wessam Learning System • Academy Operations Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={fetchData}
              disabled={loading}
              className="wls-btn-secondary py-2 px-3.5 text-xs font-semibold"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Data</span>
            </button>
          </div>
        </div>

        {/* Global Feedback Banners */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/80 text-red-700 dark:text-red-300 text-xs flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span className="font-medium">{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 font-bold ml-2">
              ×
            </button>
          </div>
        )}
        {success && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/80 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span className="font-medium">{success}</span>
            </div>
            <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700 font-bold ml-2">
              ×
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'OVERVIEW' && (
          <div className="space-y-6 sm:space-y-8">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              <div className="wls-card p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-bold uppercase tracking-wider">Active Classes</span>
                  <BookOpen className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">{classes.length}</div>
                <div className="text-[11px] text-[var(--muted-text)]">Academic cohorts</div>
              </div>

              <div className="wls-card p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-bold uppercase tracking-wider">Trainers</span>
                  <UserCheck className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">{trainers.length}</div>
                <div className="text-[11px] text-[var(--muted-text)]">Instructors & faculty</div>
              </div>

              <div className="wls-card p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-bold uppercase tracking-wider">Enrolled Students</span>
                  <GraduationCap className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">{totalStudentsCount}</div>
                <div className="text-[11px] text-[var(--muted-text)]">Learners registered</div>
              </div>

              <div className="wls-card p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between text-[var(--muted-text)]">
                  <span className="text-xs font-bold uppercase tracking-wider">Assessments</span>
                  <FileSpreadsheet className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[var(--foreground)]">{totalQuizzesCount}</div>
                <div className="text-[11px] text-[var(--muted-text)]">Quizzes & evaluations</div>
              </div>
            </div>

            {/* Quick Actions & Recent Classes */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
              {/* Quick Actions Panel */}
              <div className="wls-card p-6 space-y-4">
                <h3 className="text-sm font-bold text-[var(--foreground)]">Quick Actions</h3>
                <div className="space-y-2.5">
                  <button
                    onClick={() => setActiveTab('CLASSES')}
                    className="w-full flex items-center justify-between p-3.5 rounded-xl border border-[var(--card-border)] hover:border-blue-500/50 hover:bg-blue-500/5 text-left text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-[var(--foreground)]">
                      <Plus className="w-4 h-4 text-blue-500" /> Add New Course / Class
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--muted-text)]" />
                  </button>
                  <button
                    onClick={() => setActiveTab('TRAINERS')}
                    className="w-full flex items-center justify-between p-3.5 rounded-xl border border-[var(--card-border)] hover:border-indigo-500/50 hover:bg-indigo-500/5 text-left text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-[var(--foreground)]">
                      <UserCheck className="w-4 h-4 text-indigo-500" /> Register & Assign Trainer
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--muted-text)]" />
                  </button>
                  <button
                    onClick={() => setActiveTab('CSV_IMPORT')}
                    className="w-full flex items-center justify-between p-3.5 rounded-xl border border-[var(--card-border)] hover:border-emerald-500/50 hover:bg-emerald-500/5 text-left text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-[var(--foreground)]">
                      <Upload className="w-4 h-4 text-emerald-500" /> Bulk Student Ingestion
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--muted-text)]" />
                  </button>
                </div>
              </div>

              {/* Class Summary */}
              <div className="wls-card p-6 lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--foreground)]">Registered Courses & Classes</h3>
                  <button
                    onClick={() => setActiveTab('CLASSES')}
                    className="text-xs text-blue-500 hover:underline font-semibold"
                  >
                    Manage All ({classes.length})
                  </button>
                </div>

                {classes.length === 0 ? (
                  <p className="text-xs text-[var(--muted-text)] py-8 text-center">No classes registered yet.</p>
                ) : (
                  <div className="divide-y divide-[var(--card-border)]">
                    {classes.slice(0, 5).map((c: any) => (
                      <div key={c.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--foreground)] truncate">{c.name}</div>
                          <div className="text-[11px] text-[var(--muted-text)] truncate mt-0.5">
                            {c.trainers.length > 0
                              ? `Trainers: ${c.trainers.map((t: any) => t.trainer.name).join(', ')}`
                              : 'No trainer assigned'}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[11px] px-2.5 py-1 rounded-full bg-[var(--table-header)] text-[var(--foreground)] font-semibold">
                            {c._count?.students || 0} Students
                          </span>
                          <button
                            onClick={() => {
                              setActiveTab('CLASSES');
                              viewClassStudents(c);
                            }}
                            className="text-xs text-blue-500 hover:underline font-semibold"
                          >
                            Roster
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CLASSES & COURSES */}
        {activeTab === 'CLASSES' && (
          <div className="space-y-6 sm:space-y-8">
            {/* Create Class Form */}
            <div className="wls-card p-6 space-y-4">
              <h3 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-500" /> Create New Academic Course / Class
              </h3>
              <form onSubmit={handleCreateClass} className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  placeholder="Class Name (e.g. CS-101: Web Engineering)"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  className="wls-input sm:col-span-1 text-xs"
                  required
                />
                <input
                  type="text"
                  placeholder="Course Description (optional)"
                  value={newClassDesc}
                  onChange={(e) => setNewClassDesc(e.target.value)}
                  className="wls-input sm:col-span-1 text-xs"
                />
                <button
                  type="submit"
                  disabled={creatingClass}
                  className="wls-btn-primary py-2.5 text-xs font-semibold shadow-md"
                >
                  {creatingClass ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Create Course
                </button>
              </form>
            </div>

            {/* Class Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {classes.map((c: any) => (
                <div key={c.id} className="wls-card p-6 flex flex-col justify-between space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="text-sm font-bold text-[var(--foreground)] leading-snug">{c.name}</h4>
                      <button
                        onClick={() => handleDeleteClass(c.id, c.name)}
                        disabled={deletingClassId === c.id}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors shrink-0"
                        title="Delete Course/Class"
                      >
                        {deletingClassId === c.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {c.description && (
                      <p className="text-[11px] text-[var(--muted-text)] line-clamp-2">{c.description}</p>
                    )}
                  </div>

                  <div className="space-y-3 pt-3.5 border-t border-[var(--card-border)]">
                    <div className="flex items-center justify-between text-xs text-[var(--muted-text)]">
                      <span>Enrolled Students</span>
                      <span className="font-bold text-[var(--foreground)]">{c._count?.students || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[var(--muted-text)]">
                      <span>Assessments</span>
                      <span className="font-bold text-[var(--foreground)]">{c._count?.quizzes || 0} Quizzes</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[var(--muted-text)]">
                      <span>Assigned Trainers</span>
                      <span className="font-medium text-[var(--foreground)] truncate max-w-[140px]">
                        {c.trainers.length > 0 ? c.trainers.map((t: any) => t.trainer.name).join(', ') : 'None'}
                      </span>
                    </div>
                    <div className="pt-2 flex items-center gap-2">
                      <button
                        onClick={() => viewClassStudents(c)}
                        className="flex-1 wls-btn-secondary py-2 text-xs font-semibold justify-center"
                      >
                        Student Roster
                      </button>
                      <button
                        onClick={() => handleDeleteClass(c.id, c.name)}
                        className="p-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold transition-colors"
                        title="Delete Class"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Student Roster Modal */}
            {selectedClassId && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="wls-card max-w-2xl w-full p-6 sm:p-7 space-y-5 max-h-[85vh] flex flex-col shadow-2xl">
                  <div className="flex items-center justify-between pb-3.5 border-b border-[var(--card-border)]">
                    <div>
                      <h3 className="text-base font-bold text-[var(--foreground)]">Class Student Roster</h3>
                      <p className="text-xs text-[var(--muted-text)]">
                        {classes.find((c: any) => c.id === selectedClassId)?.name}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedClassId(null)}
                      className="text-[var(--muted-text)] hover:text-[var(--foreground)] p-1.5 rounded-lg"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto">
                    {loadingStudents ? (
                      <div className="py-12 flex justify-center text-blue-500">
                        <Loader2 className="w-6 h-6 animate-spin" />
                      </div>
                    ) : classStudents.length === 0 ? (
                      <p className="text-xs text-[var(--muted-text)] py-8 text-center">
                        No students enrolled in this class yet. Use "Bulk Student Import" to add learners.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[var(--table-header)] text-[var(--muted-text)] uppercase font-semibold text-[10px]">
                            <tr>
                              <th className="py-3 px-3.5 rounded-l-lg">Registration ID</th>
                              <th className="py-3 px-3.5">Student Name</th>
                              <th className="py-3 px-3.5">Phone</th>
                              <th className="py-3 px-3.5 rounded-r-lg">Email</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--card-border)]">
                            {classStudents.map((cs: any) => (
                              <tr key={cs.id} className="hover:bg-[var(--table-row-hover)]">
                                <td className="py-3 px-3.5 font-mono font-semibold text-blue-500">
                                  {cs.student.registrationId || 'N/A'}
                                </td>
                                <td className="py-3 px-3.5 font-medium text-[var(--foreground)]">
                                  {cs.student.name}
                                </td>
                                <td className="py-3 px-3.5 text-[var(--muted-text)]">
                                  {cs.student.phoneNumber || '—'}
                                </td>
                                <td className="py-3 px-3.5 text-[var(--muted-text)] truncate max-w-[160px]">
                                  {cs.student.email}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="pt-3.5 border-t border-[var(--card-border)] flex justify-end">
                    <button
                      onClick={() => setSelectedClassId(null)}
                      className="wls-btn-secondary py-2 px-4 text-xs font-semibold"
                    >
                      Close Roster
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TRAINERS */}
        {activeTab === 'TRAINERS' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
              {/* Register Trainer */}
              <div className="wls-card p-6 space-y-4">
                <h3 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-500" /> Register Faculty Trainer
                </h3>
                <form onSubmit={handleCreateTrainer} className="space-y-3.5">
                  <div>
                    <label className="text-xs font-semibold text-[var(--muted-text)]">Full Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Dr. Wessam Aftab"
                      value={newTrainerName}
                      onChange={(e) => setNewTrainerName(e.target.value)}
                      className="wls-input w-full mt-1.5 text-xs"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-semibold text-[var(--muted-text)]">Email Address</label>
                      <input
                        type="email"
                        placeholder="trainer@wls.edu"
                        value={newTrainerEmail}
                        onChange={(e) => setNewTrainerEmail(e.target.value)}
                        className="wls-input w-full mt-1.5 text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[var(--muted-text)]">Phone Number</label>
                      <input
                        type="text"
                        placeholder="+923001234567"
                        value={newTrainerPhone}
                        onChange={(e) => setNewTrainerPhone(e.target.value)}
                        className="wls-input w-full mt-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[var(--muted-text)]">Initial Password</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={newTrainerPassword}
                      onChange={(e) => setNewTrainerPassword(e.target.value)}
                      className="wls-input w-full mt-1.5 text-xs"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={creatingTrainer}
                    className="wls-btn-primary w-full py-2.5 text-xs font-semibold shadow-md"
                  >
                    {creatingTrainer ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
                    Register Trainer
                  </button>
                </form>
              </div>

              {/* Assign Trainer to Class */}
              <div className="wls-card p-6 space-y-4">
                <h3 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-500" /> Assign Trainer to Class
                </h3>
                <form onSubmit={handleAssignTrainer} className="space-y-3.5">
                  <div>
                    <label className="text-xs font-semibold text-[var(--muted-text)]">Select Trainer</label>
                    <select
                      value={assignTrainerId}
                      onChange={(e) => setAssignTrainerId(e.target.value)}
                      className="wls-input w-full mt-1.5 text-xs cursor-pointer"
                      required
                    >
                      <option value="">-- Choose Trainer --</option>
                      {trainers.map((t: any) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[var(--muted-text)]">Select Academic Class</label>
                    <select
                      value={assignClassId}
                      onChange={(e) => setAssignClassId(e.target.value)}
                      className="wls-input w-full mt-1.5 text-xs cursor-pointer"
                      required
                    >
                      <option value="">-- Choose Class --</option>
                      {classes.map((c: any) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                      <option value="__NO_CLASS__">No Class</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={assigningTrainer}
                    className="wls-btn-primary w-full py-2.5 text-xs font-semibold shadow-md"
                  >
                    {assigningTrainer ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
                    Confirm Assignment
                  </button>
                </form>
              </div>
            </div>

            {/* Trainer Directory List with Delete Action */}
            <div className="wls-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[var(--foreground)]">Registered Faculty Directory</h3>
                  <p className="text-xs text-[var(--muted-text)]">Manage and remove trainer accounts from the academy</p>
                </div>
              </div>

              {trainers.length === 0 ? (
                <p className="text-xs text-[var(--muted-text)] py-8 text-center">No trainers registered yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--table-header)] text-[var(--muted-text)] uppercase font-semibold text-[10px]">
                      <tr>
                        <th className="py-3 px-4 rounded-l-lg">Trainer Name</th>
                        <th className="py-3 px-4">Email & Phone</th>
                        <th className="py-3 px-4">Assigned Classes</th>
                        <th className="py-3 px-4 text-right rounded-r-lg">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--card-border)]">
                      {trainers.map((t: any) => (
                        <tr key={t.id} className="hover:bg-[var(--table-row-hover)] transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[var(--foreground)]">{t.name}</td>
                          <td className="py-3.5 px-4 text-[var(--muted-text)]">
                            <div>{t.email}</div>
                            {t.phoneNumber && <div className="text-[10px] text-[var(--muted-text)]">{t.phoneNumber}</div>}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              {t.trainerClasses.length === 0 ? (
                                <span className="text-[11px] text-[var(--muted-text)]">No classes</span>
                              ) : (
                                t.trainerClasses.map((tc: any) => (
                                  <span
                                    key={tc.class.id}
                                    className="inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full bg-blue-600 dark:bg-blue-950/60 text-white dark:text-blue-400 border border-blue-600 dark:border-blue-900"
                                  >
                                    {tc.class.name}
                                    <button
                                      onClick={() => handleUnassignTrainer(tc.class.id, t.id)}
                                      className="hover:text-red-500 font-bold ml-1 cursor-pointer"
                                      title="Unassign from class"
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleDeleteTrainer(t.id, t.name)}
                              disabled={deletingTrainerId === t.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 text-xs font-semibold transition-colors cursor-pointer"
                              title="Delete Trainer Account"
                            >
                              {deletingTrainerId === t.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: CSV / EXCEL IMPORT */}
        {activeTab === 'CSV_IMPORT' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="wls-card p-6 sm:p-8 space-y-6 max-w-3xl mx-auto">
              <div>
                <h3 className="text-base font-bold text-[var(--foreground)] flex items-center gap-2">
                  <Upload className="w-5 h-5 text-emerald-500" /> Bulk Student Ingestion
                </h3>
                <p className="text-xs text-[var(--muted-text)] mt-1">
                  Import students via CSV or Excel file, or paste data directly. Uses atomic DB transactions.
                </p>
              </div>

              {/* Format Notice + Template Download */}
              <div className="p-4 rounded-xl bg-[var(--table-header)] border border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-[var(--foreground)]">Required Columns:</span>
                  <p className="text-xs font-mono text-blue-500 font-semibold">
                    registration_id, student_name, phone_number, password
                  </p>
                  <p className="text-[11px] text-[var(--muted-text)]">Supports .xlsx, .xls, and .csv files or paste raw CSV text</p>
                </div>
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="wls-btn-secondary py-2 px-3.5 text-xs font-semibold shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-blue-500" />
                  Sample CSV Template
                </button>
              </div>

              {/* Mode Toggle */}
              <div className="flex rounded-xl overflow-hidden border border-[var(--card-border)] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => { setImportMode('file'); setCsvContent(''); setCsvFileName(''); setExcelFile(null); }}
                  className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-colors ${
                    importMode === 'file'
                      ? 'bg-blue-600 text-white'
                      : 'bg-[var(--card-bg)] text-[var(--muted-text)] hover:bg-[var(--table-header)]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" /> Upload File (.xlsx / .csv)
                </button>
                <button
                  type="button"
                  onClick={() => { setImportMode('paste'); setCsvContent(''); setCsvFileName(''); setExcelFile(null); }}
                  className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 transition-colors border-l border-[var(--card-border)] ${
                    importMode === 'paste'
                      ? 'bg-blue-600 text-white'
                      : 'bg-[var(--card-bg)] text-[var(--muted-text)] hover:bg-[var(--table-header)]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> Paste CSV Data
                </button>
              </div>

              <form onSubmit={handleImportCsv} className="space-y-4">
                {/* Target Class */}
                <div>
                  <label className="text-xs font-semibold text-[var(--foreground)]">Target Class</label>
                  <select
                    value={targetClassId}
                    onChange={(e) => setTargetClassId(e.target.value)}
                    className="wls-input w-full mt-1.5 text-xs cursor-pointer"
                    required
                  >
                    <option value="">-- Select Class to Enroll Students Into --</option>
                    {classes.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* FILE MODE */}
                {importMode === 'file' && (
                  <div>
                    <label className="text-xs font-semibold text-[var(--foreground)]">
                      Select Excel or CSV File
                    </label>
                    <label className="mt-1.5 flex flex-col items-center justify-center border-2 border-dashed border-[var(--card-border)] hover:border-blue-500/60 rounded-2xl p-8 cursor-pointer transition-colors bg-[var(--table-row-hover)]">
                      <Upload className="w-9 h-9 text-[var(--muted-text)] mb-2" />
                      <span className="text-xs font-semibold text-[var(--foreground)]">
                        {csvFileName || 'Click to select file'}
                      </span>
                      <span className="text-[11px] text-[var(--muted-text)] mt-1">
                        Accepts .xlsx, .xls, .csv
                      </span>
                      <input
                        type="file"
                        accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                        onChange={handleCsvFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {/* PASTE MODE */}
                {importMode === 'paste' && (
                  <div>
                    <label className="text-xs font-semibold text-[var(--foreground)]">
                      Paste CSV Data
                    </label>
                    <textarea
                      value={csvContent}
                      onChange={(e) => setCsvContent(e.target.value)}
                      placeholder={`registration_id,student_name,phone_number,password\nREG-2026-001,Ali Hassan,+923001234567,default@123\nREG-2026-002,Fatima Zahra,+923007654321,default@123`}
                      rows={8}
                      className="wls-input w-full mt-1.5 font-mono text-[11px] resize-y leading-relaxed"
                      spellCheck={false}
                    />
                    <p className="text-[11px] text-[var(--muted-text)] mt-1">
                      First row must be the header. Each subsequent row is one student.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    importingCsv ||
                    !targetClassId ||
                    (importMode === 'paste' && !csvContent.trim()) ||
                    (importMode === 'file' && !csvFileName)
                  }
                  className="wls-btn-primary w-full py-3 text-xs font-semibold shadow-md"
                >
                  {importingCsv ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Processing Transaction...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Start Bulk Import (BEGIN/COMMIT)
                    </>
                  )}
                </button>
              </form>

              {/* Ingestion Results */}
              {importResult && (
                <div className="pt-4 border-t border-[var(--card-border)] space-y-3">
                  <h4 className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Import Completed Successfully
                  </h4>
                  <div className="grid grid-cols-2 gap-3.5 text-xs">
                    <div className="p-3.5 rounded-xl bg-[var(--table-header)]">
                      <span className="text-[var(--muted-text)]">Students Registered / Updated:</span>
                      <div className="text-xl font-bold text-[var(--foreground)] mt-0.5">{importResult.count}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[var(--table-header)]">
                      <span className="text-[var(--muted-text)]">Enrolled into Class:</span>
                      <div className="text-xl font-bold text-blue-500 mt-0.5 truncate">
                        {classes.find((c: any) => c.id === targetClassId)?.name || 'Class Batch'}
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--muted-text)]">{importResult.message}</p>
                </div>
              )}
            </div>
          </div>
        )}
        {activeTab === 'STUDENT_DIRECTORY' && (
          <StudentDirectory apiBase="/api/admin" classes={classes} onChanged={() => fetchData()} />
        )}
      </main>
    </div>
  );
}


