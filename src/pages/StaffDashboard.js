import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiDelete, apiGet, apiPatch, apiPost } from '../services/api';
import { validateLeaveForm, validateAttendanceTime, validateName, validateStudentId, validateYear } from '../services/validation';

const initialStudentForm = {
  studentId: '',
  year: '',
  status: 'Active'
};

const initialLeaveForm = {
  from: new Date().toISOString().slice(0, 10),
  to: new Date().toISOString().slice(0, 10),
  reason: '',
  leaveType: 'OD'
};

const StaffDashboard = () => {
  const { currentUser, profile, refreshProfile, updateAccount } = useAuth();
  const [activeSection, setActiveSection] = useState('profile');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [leaves, setLeaves] = useState([]);
  const [leaveForm, setLeaveForm] = useState(initialLeaveForm);
  const [editingLeaveId, setEditingLeaveId] = useState(null);
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [staffAttendance, setStaffAttendance] = useState([]);
  const [error, setError] = useState('');
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    password: '',
    title: ''
  });
  const [studentForm, setStudentForm] = useState(initialStudentForm);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [newStudentPassword, setNewStudentPassword] = useState('');
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [editStudentData, setEditStudentData] = useState(initialStudentForm);
  const [todayStaffAttendance, setTodayStaffAttendance] = useState(null);
  const [reportRange, setReportRange] = useState('monthly');

  const sections = [
    { id: 'profile', label: 'Profile' },
    { id: 'my-attendance', label: 'Log attendance' },
    { id: 'my-leave', label: 'My leave' },
    { id: 'staff-attendance', label: 'Staff attendance' },
    { id: 'students', label: 'Students' },
    { id: 'staff', label: 'Staff' },
    { id: 'attendance', label: 'Student attendance' },
    { id: 'leaves', label: 'Leave requests' },
    { id: 'reports', label: 'Reports' }
  ];

  const studentMap = useMemo(() => {
    return students.reduce((acc, student) => {
      const account = accounts.find((item) => item.id === student.accountId);
      acc[student.id] = { name: account?.name || 'Student', ...student };
      return acc;
    }, {});
  }, [students, accounts]);

  const staffMap = useMemo(() => {
    return staff.reduce((acc, member) => {
      const account = accounts.find((item) => item.id === member.accountId);
      acc[member.id] = { name: account?.name || 'Staff', ...member };
      return acc;
    }, {});
  }, [staff, accounts]);

  const accountMap = useMemo(() => {
    return accounts.reduce((acc, account) => {
      acc[account.id] = account;
      return acc;
    }, {});
  }, [accounts]);

  const staffNameMap = useMemo(() => {
    return staff.reduce((acc, member) => {
      acc[member.id] = accountMap[member.accountId]?.name || 'Staff';
      return acc;
    }, {});
  }, [staff, accountMap]);

  const studentAttendance = useMemo(() => {
    return attendance.reduce((acc, record) => {
      if (!acc[record.studentId]) {
        acc[record.studentId] = [];
      }
      acc[record.studentId].push(record);
      return acc;
    }, {});
  }, [attendance]);

  const attendanceByDateAndStudent = useMemo(() => {
    const grouped = {};
    attendance.forEach((record) => {
      if (!grouped[record.date]) {
        grouped[record.date] = [];
      }
      grouped[record.date].push(record);
    });
    return Object.keys(grouped)
      .sort()
      .reverse()
      .reduce((acc, date) => {
        acc[date] = grouped[date].sort((a, b) => {
          const nameA = accountMap[students.find(s => s.id === a.studentId)?.accountId]?.name || '';
          const nameB = accountMap[students.find(s => s.id === b.studentId)?.accountId]?.name || '';
          return nameA.localeCompare(nameB);
        });
        return acc;
      }, {});
  }, [attendance, students, accountMap]);

  const staffAttendanceByDate = useMemo(() => {
    const grouped = {};
    staffAttendance.forEach((record) => {
      if (!grouped[record.date]) {
        grouped[record.date] = [];
      }
      grouped[record.date].push(record);
    });
    return Object.keys(grouped)
      .sort()
      .reverse()
      .reduce((acc, date) => {
        acc[date] = grouped[date].sort((a, b) => {
          const nameA = staffNameMap[a.staffId] || '';
          const nameB = staffNameMap[b.staffId] || '';
          return nameA.localeCompare(nameB);
        });
        return acc;
      }, {});
  }, [staffAttendance, staffNameMap]);

  const myStaffAttendance = useMemo(() => {
    if (!profile) return [];
    return staffAttendance.filter((record) => record.staffId === profile.id);
  }, [staffAttendance, profile]);

  const myLeaveRequests = useMemo(() => {
    if (!profile) return [];
    return leaves.filter((leave) => leave.staffId === profile.id);
  }, [leaves, profile]);

  const studentLeaveRequests = useMemo(() => {
    return leaves.filter((leave) => leave.studentId);
  }, [leaves]);

  const myStaffAttendanceSorted = useMemo(() => {
    return [...myStaffAttendance].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [myStaffAttendance]);

  const myLeaveRequestsSorted = useMemo(() => {
    return [...myLeaveRequests].sort((a, b) => {
      const fromCompare = (b.from || '').localeCompare(a.from || '');
      if (fromCompare !== 0) return fromCompare;
      return (b.to || '').localeCompare(a.to || '');
    });
  }, [myLeaveRequests]);

  const studentLeaveRequestsSorted = useMemo(() => {
    return [...studentLeaveRequests].sort((a, b) => {
      const fromCompare = (b.from || '').localeCompare(a.from || '');
      if (fromCompare !== 0) return fromCompare;
      return (b.to || '').localeCompare(a.to || '');
    });
  }, [studentLeaveRequests]);

  const getTodayDate = () => new Date().toISOString().slice(0, 10);

  const getMonthYear = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const stats = useMemo(() => {
    return {
      totalStudents: students.length,
      totalStaff: staff.length,
      pendingLeaves: leaves.filter((l) => l.status === 'Pending').length,
      totalAttendance: attendance.length,
      totalStaffAttendance: staffAttendance.length
    };
  }, [students, staff, leaves, attendance, staffAttendance]);

  const loadData = async () => {
    try {
      setError('');
      const [leaveData, studentData, staffData, accountData, attendanceData, staffAttendanceData] =
        await Promise.all([
          apiGet('/leaves'),
          apiGet('/students'),
          apiGet('/staff'),
          apiGet('/accounts'),
          apiGet('/attendance'),
          apiGet('/staffAttendance')
        ]);
      setLeaves(leaveData);
      setStudents(studentData);
      setStaff(staffData);
      setAccounts(accountData);
      setAttendance(attendanceData);
      setStaffAttendance(staffAttendanceData);
    } catch (err) {
      setError('Unable to load staff data.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!profile) {
      setTodayStaffAttendance(null);
      return;
    }
    const today = getTodayDate();
    const todayRecord = staffAttendance.find(
      (record) => record.staffId === profile.id && record.date === today
    );
    setTodayStaffAttendance(todayRecord || null);
  }, [profile, staffAttendance]);

  useEffect(() => {
    if (!currentUser || !profile) return;
    setProfileForm({
      name: currentUser.name || '',
      email: currentUser.email || '',
      password: '',
      title: profile.title || ''
    });
  }, [currentUser, profile]);

  const handleStaffCheckIn = async () => {
    if (!profile) {
      setError('Unable to check in.');
      return;
    }
    try {
      setError('');
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
      await apiPost('/staffAttendance', {
        date: getTodayDate(),
        staffId: profile.id,
        checkIn: currentTime,
        checkOut: null,
        status: 'Present',
        notes: ''
      });
      loadData();
    } catch (err) {
      setError('Unable to check in.');
    }
  };

  const handleStaffCheckOut = async () => {
    if (!profile || !todayStaffAttendance) {
      setError('Unable to check out.');
      return;
    }
    try {
      setError('');
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
      await apiPatch(`/staffAttendance/${todayStaffAttendance.id}`, {
        checkOut: currentTime
      });
      loadData();
    } catch (err) {
      setError('Unable to check out.');
    }
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (!currentUser || !profile) return;
    if (!profileForm.name || !profileForm.email || !profileForm.title) {
      setError('Please fill in all required profile fields.');
      return;
    }
    try {
      setError('');
      const accountChanges = {
        name: profileForm.name,
        email: profileForm.email
      };
      if (profileForm.password) {
        accountChanges.password = profileForm.password;
      }
      const updatedAccount = await updateAccount(accountChanges);
      await apiPatch(`/staff/${profile.id}`, {
        title: profileForm.title
      });
      await refreshProfile(updatedAccount || currentUser);
      setProfileForm((prev) => ({ ...prev, password: '' }));
      setIsEditingProfile(false);
    } catch (err) {
      setError('Unable to update profile.');
    }
  };

  const handleEditProfile = () => {
    setActiveSection('profile');
    setIsEditingProfile(true);
  };

  const handleCancelProfileEdit = () => {
    if (!currentUser || !profile) return;
    setProfileForm({
      name: currentUser.name || '',
      email: currentUser.email || '',
      password: '',
      title: profile.title || ''
    });
    setIsEditingProfile(false);
  };

  const handleLeaveSubmit = async (event) => {
    event.preventDefault();
    if (!profile) return;

    // Validate leave form
    const leaveValidation = validateLeaveForm(leaveForm);
    if (!leaveValidation.valid) {
      setError(leaveValidation.error);
      return;
    }

    try {
      setError('');
      if (editingLeaveId) {
        // Verify leave is still pending before updating
        const leaveData = await apiGet(`/leaves/${editingLeaveId}`);
        if (leaveData.status !== 'Pending') {
          setError('This leave request has already been reviewed and cannot be modified.');
          setEditingLeaveId(null);
          setLeaveForm(initialLeaveForm);
          loadData();
          return;
        }
        await apiPatch(`/leaves/${editingLeaveId}`, {
          ...leaveForm
        });
      } else {
        await apiPost('/leaves', {
          ...leaveForm,
          staffId: profile.id,
          status: 'Pending',
          reviewedBy: null
        });
      }
      setEditingLeaveId(null);
      setLeaveForm(initialLeaveForm);
      loadData();
    } catch (err) {
      setError('Unable to submit leave request.');
    }
  };

  const handleEditLeave = (leave) => {
    if (leave.status !== 'Pending') {
      setError('You can only modify pending leave requests.');
      return;
    }
    setEditingLeaveId(leave.id);
    setLeaveForm({
      from: leave.from,
      to: leave.to,
      reason: leave.reason,
      leaveType: leave.leaveType || 'OD'
    });
  };

  const handleDeleteLeave = async (leave) => {
    if (leave.status !== 'Pending') {
      setError('You can only delete pending leave requests.');
      return;
    }
    if (!window.confirm('Delete this leave request?')) return;
    try {
      setError('');
      await apiDelete(`/leaves/${leave.id}`);
      if (editingLeaveId === leave.id) {
        setEditingLeaveId(null);
        setLeaveForm(initialLeaveForm);
      }
      loadData();
    } catch (err) {
      setError('Unable to delete leave request.');
    }
  };

  const handleCancelLeaveEdit = () => {
    setEditingLeaveId(null);
    setLeaveForm(initialLeaveForm);
  };

  const handleAddStudent = async (event) => {
    event.preventDefault();

    // Validate inputs
    const nameValidation = validateName(newStudentName);
    if (!nameValidation.valid) {
      setError(nameValidation.error);
      return;
    }

    if (!newStudentEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newStudentEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    if (!newStudentPassword || newStudentPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    const studentIdValidation = validateStudentId(studentForm.studentId);
    if (!studentIdValidation.valid) {
      setError(studentIdValidation.error);
      return;
    }

    if (!studentForm.year || studentForm.year.trim().length === 0) {
      setError('Year is required');
      return;
    }

    try {
      setError('');
      
      // Check if email already exists
      const existingAccounts = await apiGet(`/accounts?email=${encodeURIComponent(newStudentEmail)}`);
      if (existingAccounts.length > 0) {
        setError('This email is already registered');
        return;
      }

      const account = await apiPost('/accounts', {
        name: newStudentName.trim(),
        email: newStudentEmail.trim().toLowerCase(),
        password: newStudentPassword,
        role: 'student'
      });
      await apiPost('/students', {
        accountId: account.id,
        studentId: studentForm.studentId.trim(),
        year: studentForm.year.trim(),
        status: studentForm.status
      });
      setNewStudentName('');
      setNewStudentEmail('');
      setNewStudentPassword('');
      setStudentForm(initialStudentForm);
      loadData();
    } catch (err) {
      if (err.message.includes('409') || err.message.includes('duplicate')) {
        setError('This email is already registered');
      } else {
        setError('Unable to add student. Please try again.');
      }
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Delete student ${accountMap[student.accountId]?.name}?`)) return;
    try {
      setError('');
      await apiDelete(`/students/${student.id}`);
      await apiDelete(`/accounts/${student.accountId}`);
      loadData();
    } catch (err) {
      setError('Unable to delete student.');
    }
  };

  const handleLeaveStatus = async (leaveId, status) => {
    try {
      setError('');
      await apiPatch(`/leaves/${leaveId}`, {
        status,
        reviewedBy: currentUser?.id || null
      });
      loadData();
    } catch (err) {
      setError('Unable to update leave.');
    }
  };

  const handleEditStudent = (student) => {
    setEditingStudentId(student.id);
    setEditStudentData({
      studentId: student.studentId,
      year: student.year,
      status: student.status
    });
  };

  const handleUpdateStudent = async () => {
    // Validate inputs
    const studentIdValidation = validateStudentId(editStudentData.studentId);
    if (!studentIdValidation.valid) {
      setError(studentIdValidation.error);
      return;
    }

    if (!editStudentData.year || editStudentData.year.trim().length === 0) {
      setError('Year is required');
      return;
    }

    try {
      setError('');
      await apiPatch(`/students/${editingStudentId}`, {
        studentId: editStudentData.studentId.trim(),
        year: editStudentData.year.trim(),
        status: editStudentData.status
      });
      setEditingStudentId(null);
      setEditStudentData(initialStudentForm);
      loadData();
    } catch (err) {
      setError('Unable to update student.');
    }
  };

  const handleCancelEditStudent = () => {
    setEditingStudentId(null);
    setEditStudentData(initialStudentForm);
  };

  const getRangeStart = (range) => {
    if (range === 'all') return null;
    const now = new Date();
    const start = new Date(now);
    if (range === 'weekly') {
      start.setDate(now.getDate() - 7);
    } else {
      start.setDate(now.getDate() - 30);
    }
    start.setHours(0, 0, 0, 0);
    return start;
  };

  const isInRange = (dateString, range) => {
    if (range === 'all') return true;
    const start = getRangeStart(range);
    if (!start) return true;
    const date = new Date(`${dateString}T00:00:00`);
    return date >= start;
  };

  const attendanceInRange = useMemo(() => {
    return attendance.filter((record) => isInRange(record.date, reportRange));
  }, [attendance, reportRange]);

  const staffAttendanceInRange = useMemo(() => {
    return staffAttendance.filter((record) => isInRange(record.date, reportRange));
  }, [staffAttendance, reportRange]);

  const leavesInRange = useMemo(() => {
    return leaves.filter((leave) => isInRange(leave.from, reportRange));
  }, [leaves, reportRange]);

  const studentLeavesInRange = useMemo(() => {
    return leavesInRange.filter((leave) => leave.studentId);
  }, [leavesInRange]);

  const staffLeavesInRange = useMemo(() => {
    return leavesInRange.filter((leave) => leave.staffId);
  }, [leavesInRange]);

  const summarizeAttendance = (records) => {
    return records.reduce(
      (acc, record) => {
        const status = (record.status || '').toLowerCase();
        if (status === 'present') acc.present += 1;
        if (status === 'absent') acc.absent += 1;
        if (status === 'late') acc.late += 1;
        acc.total += 1;
        return acc;
      },
      { total: 0, present: 0, absent: 0, late: 0 }
    );
  };

  const summarizeLeaves = (records) => {
    return records.reduce(
      (acc, record) => {
        const status = record.status || 'Pending';
        acc.statusCounts[status] = (acc.statusCounts[status] || 0) + 1;
        const type = record.leaveType || 'Unknown';
        acc.typeCounts[type] = (acc.typeCounts[type] || 0) + 1;
        acc.total += 1;
        return acc;
      },
      { total: 0, statusCounts: { Pending: 0, Approved: 0, Rejected: 0 }, typeCounts: {} }
    );
  };

  const studentAttendanceSummary = useMemo(() => {
    return summarizeAttendance(attendanceInRange);
  }, [attendanceInRange]);

  const staffAttendanceSummary = useMemo(() => {
    return summarizeAttendance(staffAttendanceInRange);
  }, [staffAttendanceInRange]);

  const studentLeaveSummary = useMemo(() => {
    return summarizeLeaves(studentLeavesInRange);
  }, [studentLeavesInRange]);

  const staffLeaveSummary = useMemo(() => {
    return summarizeLeaves(staffLeavesInRange);
  }, [staffLeavesInRange]);

  const csvValue = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

  const downloadCsv = (filename, rows) => {
    const content = rows.map((row) => row.map(csvValue).join(',')).join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadStudentAttendance = () => {
    const rows = [['Date', 'Student', 'Status', 'Check in', 'Check out']];
    attendanceInRange.forEach((record) => {
      rows.push([
        record.date,
        studentMap[record.studentId]?.name || 'Student',
        record.status || '',
        record.checkIn || '',
        record.checkOut || ''
      ]);
    });
    downloadCsv(`student-attendance-${reportRange}.csv`, rows);
  };

  const handleDownloadStaffAttendance = () => {
    const rows = [['Date', 'Staff', 'Status', 'Check in', 'Check out']];
    staffAttendanceInRange.forEach((record) => {
      rows.push([
        record.date,
        staffNameMap[record.staffId] || 'Staff',
        record.status || '',
        record.checkIn || '',
        record.checkOut || ''
      ]);
    });
    downloadCsv(`staff-attendance-${reportRange}.csv`, rows);
  };

  const handleDownloadStudentLeaves = () => {
    const rows = [['Student', 'From', 'To', 'Type', 'Reason', 'Status']];
    studentLeavesInRange.forEach((leave) => {
      rows.push([
        studentMap[leave.studentId]?.name || 'Student',
        leave.from,
        leave.to,
        leave.leaveType || '',
        leave.reason || '',
        leave.status || ''
      ]);
    });
    downloadCsv(`student-leaves-${reportRange}.csv`, rows);
  };

  const handleDownloadStaffLeaves = () => {
    const rows = [['Staff', 'From', 'To', 'Type', 'Reason', 'Status']];
    staffLeavesInRange.forEach((leave) => {
      rows.push([
        staffNameMap[leave.staffId] || 'Staff',
        leave.from,
        leave.to,
        leave.leaveType || '',
        leave.reason || '',
        leave.status || ''
      ]);
    });
    downloadCsv(`staff-leaves-${reportRange}.csv`, rows);
  };

  return (
    <AppLayout 
      title="Staff control" 
      subtitle="Manage students, staff & approvals" 
      sections={sections}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      onEditProfile={handleEditProfile}
    >
      {error && <div className="banner error">{error}</div>}

      <div className="card-grid">
        <div className="stat-card">
          <p>Total students</p>
          <h2>{stats.totalStudents}</h2>
        </div>
        <div className="stat-card">
          <p>Total staff</p>
          <h2>{stats.totalStaff}</h2>
        </div>
        <div className="stat-card">
          <p>Pending leaves</p>
          <h2>{stats.pendingLeaves}</h2>
        </div>
      </div>

      <div>
          {activeSection === 'profile' && (
        <section className="panel">
          <div className="panel-header">
            <h3>Profile</h3>
            <p>Update your contact and staff details.</p>
          </div>
          {!profile ? (
            <div className="banner error">
              Unable to load your staff profile. Please logout and login again.
            </div>
          ) : (
            <form className="form-grid" onSubmit={handleProfileSave}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '600', color: '#7a6d61', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Full Name</label>
                <input
                  type="text"
                  placeholder="Full name"
                  value={profileForm.name}
                  onChange={(event) =>
                    setProfileForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                  required
                  disabled={!isEditingProfile}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '600', color: '#7a6d61', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email Address</label>
                <input
                  type="email"
                  placeholder="Email"
                  value={profileForm.email}
                  onChange={(event) =>
                    setProfileForm((prev) => ({ ...prev, email: event.target.value }))
                  }
                  required
                  disabled={!isEditingProfile}
                />
              </div>
              {isEditingProfile && (
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '600', color: '#7a6d61', textTransform: 'uppercase', letterSpacing: '0.5px' }}>New Password (Optional)</label>
                  <input
                    type="password"
                    placeholder="New password (optional)"
                    value={profileForm.password}
                    onChange={(event) =>
                      setProfileForm((prev) => ({ ...prev, password: event.target.value }))
                    }
                  />
                </div>
              )}
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '600', color: '#7a6d61', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Staff Title</label>
                <input
                  type="text"
                  placeholder="Title"
                  value={profileForm.title}
                  onChange={(event) =>
                    setProfileForm((prev) => ({ ...prev, title: event.target.value }))
                  }
                  required
                  disabled={!isEditingProfile}
                />
              </div>
              {isEditingProfile && (
                <>
                  <button type="submit" className="primary">
                    Save profile
                  </button>
                  <button type="button" className="ghost" onClick={handleCancelProfileEdit}>
                    Cancel
                  </button>
                </>
              )}
            </form>
          )}
        </section>
      )}

          {activeSection === 'my-attendance' && (
        <section className="panel">
          <div className="panel-header">
            <h3>My attendance</h3>
            <p>Check in, check out, and track your entries.</p>
          </div>
          {!profile ? (
            <div className="banner error">
              Unable to load your staff profile. Please logout and login again.
            </div>
          ) : (
            <>
              <div
                style={{
                  padding: '20px',
                  background: '#fff8f0',
                  borderRadius: '12px',
                  marginBottom: '20px'
                }}
              >
                <p style={{ marginTop: 0, color: '#666', fontSize: '14px' }}>
                  Today's date: <strong>{getTodayDate()}</strong>
                </p>

                {!todayStaffAttendance ? (
                  <div>
                    <p style={{ color: '#333', marginBottom: '12px' }}>
                      Click the button below to log your check-in with current time.
                    </p>
                    <button
                      type="button"
                      className="primary"
                      onClick={handleStaffCheckIn}
                      style={{ padding: '10px 20px' }}
                    >
                      ✓ Check In Now
                    </button>
                  </div>
                ) : !todayStaffAttendance.checkOut ? (
                  <div>
                    <p style={{ color: '#333', marginBottom: '12px' }}>
                      <strong>Check in time:</strong> {todayStaffAttendance.checkIn}
                    </p>
                    <p style={{ color: '#333', marginBottom: '12px' }}>
                      Click the button below to log your check-out with current time.
                    </p>
                    <button
                      type="button"
                      className="primary"
                      onClick={handleStaffCheckOut}
                      style={{ padding: '10px 20px' }}
                    >
                      ✓ Check Out Now
                    </button>
                  </div>
                ) : (
                  <div>
                    <p style={{ color: '#27ae60', marginBottom: '8px' }}>
                      ✓ <strong>Attendance completed for today</strong>
                    </p>
                    <p style={{ color: '#333', marginBottom: '4px' }}>
                      <strong>Check in:</strong> {todayStaffAttendance.checkIn}
                    </p>
                    <p style={{ color: '#333', marginBottom: '0' }}>
                      <strong>Check out:</strong> {todayStaffAttendance.checkOut}
                    </p>
                  </div>
                )}
              </div>

              <div className="table">
                <div className="table-row header">
                  <span>Date</span>
                  <span>Status</span>
                  <span>Check in</span>
                  <span>Check out</span>
                </div>
                {myStaffAttendanceSorted.map((record) => (
                  <div className="table-row" key={record.id}>
                    <span>{record.date}</span>
                    <span className={`pill ${record.status.toLowerCase()}`}>
                      {record.status}
                    </span>
                    <span>{record.checkIn || '--'}</span>
                    <span>{record.checkOut || '--'}</span>
                  </div>
                ))}
                {!myStaffAttendance.length && (
                  <div className="empty">No attendance submitted yet.</div>
                )}
              </div>
            </>
          )}
        </section>
      )}

          {activeSection === 'my-leave' && (
            <section className="panel">
              <div className="panel-header">
                <h3>My leave</h3>
                <p>Submit a leave request and track its status.</p>
              </div>
              {!profile ? (
                <div className="banner error">
                  Unable to load your staff profile. Please logout and login again.
                </div>
              ) : (
                <>
                  <form className="form-grid" onSubmit={handleLeaveSubmit}>
                    <input
                      type="date"
                      value={leaveForm.from}
                      onChange={(event) =>
                        setLeaveForm((prev) => {
                          const nextFrom = event.target.value;
                          const nextTo = prev.to < nextFrom ? nextFrom : prev.to;
                          return { ...prev, from: nextFrom, to: nextTo };
                        })
                      }
                    />
                    <input
                      type="date"
                      value={leaveForm.to}
                      min={leaveForm.from}
                      onChange={(event) =>
                        setLeaveForm((prev) => ({ ...prev, to: event.target.value }))
                      }
                    />
                    {leaveForm.to < leaveForm.from && (
                      <p className="form-hint">
                        End date must be the same as or after the start date.
                      </p>
                    )}
                    <select
                      value={leaveForm.leaveType}
                      onChange={(event) =>
                        setLeaveForm((prev) => ({ ...prev, leaveType: event.target.value }))
                      }
                    >
                      <option value="OD">OD</option>
                      <option value="Sick Leave">Sick Leave</option>
                      <option value="Casual Leave">Casual Leave</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Reason"
                      value={leaveForm.reason}
                      onChange={(event) =>
                        setLeaveForm((prev) => ({ ...prev, reason: event.target.value }))
                      }
                    />
                    <button type="submit" className="primary">
                      {editingLeaveId ? 'Save changes' : 'Send request'}
                    </button>
                    {editingLeaveId && (
                      <button
                        type="button"
                        className="ghost"
                        onClick={handleCancelLeaveEdit}
                      >
                        Cancel
                      </button>
                    )}
                  </form>

                  <div className="table">
                    <div className="table-row header">
                      <span>From</span>
                      <span>To</span>
                      <span>Type</span>
                      <span>Reason</span>
                      <span>Status</span>
                      <span>Actions</span>
                    </div>
                    {myLeaveRequestsSorted.map((leave) => (
                      <div className="table-row" key={leave.id}>
                        <span>{leave.from}</span>
                        <span>{leave.to}</span>
                        <span>{leave.leaveType || '--'}</span>
                        <span>{leave.reason}</span>
                        <span className={`pill ${leave.status.toLowerCase()}`}>
                          {leave.status}
                        </span>
                        <span className="actions">
                          <button
                            type="button"
                            className="ghost"
                            onClick={() => handleEditLeave(leave)}
                            disabled={leave.status !== 'Pending'}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="ghost"
                            onClick={() => handleDeleteLeave(leave)}
                            disabled={leave.status !== 'Pending'}
                          >
                            Delete
                          </button>
                        </span>
                      </div>
                    ))}
                    {!myLeaveRequests.length && (
                      <div className="empty">No leave requests yet.</div>
                    )}
                  </div>
                </>
              )}
            </section>
          )}

          {activeSection === 'staff-attendance' && (
        <section className="panel">
          <div className="panel-header">
            <h3>Staff attendance</h3>
            <p>Review staff check-ins and check-outs.</p>
          </div>
          {Object.keys(staffAttendanceByDate).length === 0 ? (
            <div className="empty">No staff attendance records found.</div>
          ) : (
            Object.entries(staffAttendanceByDate).map(([date, records]) => (
              <div key={date} style={{ marginBottom: '32px' }}>
                <h4
                  style={{
                    marginTop: 0,
                    marginBottom: '16px',
                    color: '#1f1b16',
                    paddingBottom: '12px',
                    borderBottom: '2px solid #d8d0c7'
                  }}
                >
                  {getMonthYear(date)}
                </h4>
                <div className="table">
                  <div className="table-row header">
                    <span>Staff member</span>
                    <span>Status</span>
                    <span>Check in</span>
                    <span>Check out</span>
                  </div>
                  {records.map((record) => (
                    <div className="table-row" key={record.id}>
                      <span>{staffNameMap[record.staffId] || 'Staff'}</span>
                      <span className={`pill ${record.status.toLowerCase()}`}>
                        {record.status}
                      </span>
                      <span>{record.checkIn || '--'}</span>
                      <span>{record.checkOut || '--'}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}

          {activeSection === 'students' && (
        <section className="panel">
          <div className="panel-header">
            <h3>Manage students</h3>
            <p>Create, view, and manage student accounts.</p>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <h4 style={{ marginTop: 0, marginBottom: '12px' }}>Add new student</h4>
            <form className="form-grid" onSubmit={handleAddStudent}>
              <input
                type="text"
                placeholder="Full name"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                required
              />
              <input
                type="email"
                placeholder="Email"
                value={newStudentEmail}
                onChange={(e) => setNewStudentEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={newStudentPassword}
                onChange={(e) => setNewStudentPassword(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Student ID"
                value={studentForm.studentId}
                onChange={(e) => setStudentForm((prev) => ({ ...prev, studentId: e.target.value }))}
                required
              />
              <input
                type="text"
                placeholder="Year"
                value={studentForm.year}
                onChange={(e) => setStudentForm((prev) => ({ ...prev, year: e.target.value }))}
                required
              />
              <select
                value={studentForm.status}
                onChange={(e) => setStudentForm((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <button type="submit" className="primary">
                Add student
              </button>
            </form>
          </div>

          <div>
            <h4 style={{ marginTop: 0, marginBottom: '12px' }}>All students</h4>
            
            {editingStudentId && (
              <div style={{ marginBottom: '24px', padding: '16px', background: '#fff8f0', borderRadius: '12px', border: '1px solid #d8d0c7' }}>
                <h5 style={{ marginTop: 0, marginBottom: '12px' }}>Edit student</h5>
                <div className="form-grid">
                  <input
                    type="text"
                    placeholder="Student ID"
                    value={editStudentData.studentId}
                    onChange={(e) => setEditStudentData((prev) => ({ ...prev, studentId: e.target.value }))}
                  />
                  <input
                    type="text"
                    placeholder="Year"
                    value={editStudentData.year}
                    onChange={(e) => setEditStudentData((prev) => ({ ...prev, year: e.target.value }))}
                  />
                  <select
                    value={editStudentData.status}
                    onChange={(e) => setEditStudentData((prev) => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                  <button type="button" className="primary" onClick={handleUpdateStudent}>
                    Save
                  </button>
                  <button type="button" className="ghost" onClick={handleCancelEditStudent}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            
            <div className="table">
              <div className="table-row header">
                <span>Name</span>
                <span>Student ID</span>
                <span>Year</span>
                <span>Status</span>
                <span></span>
              </div>
              {students.map((student) => (
                <div className="table-row" key={student.id}>
                  <span>{accountMap[student.accountId]?.name || 'Student'}</span>
                  <span>{student.studentId}</span>
                  <span>{student.year}</span>
                  <span className="pill neutral">{student.status}</span>
                  <span>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => handleEditStudent(student)}
                      disabled={editingStudentId !== null}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => handleDeleteStudent(student)}
                      disabled={editingStudentId !== null}
                    >
                      Delete
                    </button>
                  </span>
                </div>
              ))}
              {!students.length && <div className="empty">No students found.</div>}
            </div>
          </div>
        </section>
      )}

          {activeSection === 'staff' && (
        <section className="panel">
          <div className="panel-header">
            <h3>All staff/teachers</h3>
            <p>View staff information. Manage staff in admin panel.</p>
          </div>

          <div className="table">
            <div className="table-row header">
              <span>Name</span>
              <span>Title</span>
              <span>Status</span>
            </div>
            {staff.map((member) => (
              <div className="table-row" key={member.id}>
                <span>{accountMap[member.accountId]?.name || 'Staff'}</span>
                <span>{member.title}</span>
                <span className="pill neutral">{member.status}</span>
              </div>
            ))}
            {!staff.length && <div className="empty">No staff found.</div>}
          </div>
        </section>
      )}

          {activeSection === 'attendance' && (
        <section className="panel">
          <div className="panel-header">
            <h3>Student attendance</h3>
            <p>View attendance records grouped by date and student.</p>
          </div>
          {Object.keys(attendanceByDateAndStudent).length === 0 ? (
            <div className="empty">No attendance records found.</div>
          ) : (
            Object.entries(attendanceByDateAndStudent).map(([date, records]) => (
              <div key={date} style={{ marginBottom: '32px' }}>
                <h4 style={{ marginTop: 0, marginBottom: '16px', color: '#1f1b16', paddingBottom: '12px', borderBottom: '2px solid #d8d0c7' }}>
                  {getMonthYear(date)}
                </h4>
                <div className="table">
                  <div className="table-row header">
                    <span>Student</span>
                    <span>Student ID</span>
                    <span>Status</span>
                    <span>Check in</span>
                    <span>Check out</span>
                  </div>
                  {records.map((record) => {
                    const student = students.find(s => s.id === record.studentId);
                    return (
                      <div className="table-row" key={record.id}>
                        <span>{accountMap[student?.accountId]?.name || 'Student'}</span>
                        <span>{student?.studentId || '--'}</span>
                        <span className={`pill ${record.status.toLowerCase()}`}>{record.status}</span>
                        <span>{record.checkIn || '--'}</span>
                        <span>{record.checkOut || '--'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>
      )}

          {activeSection === 'leaves' && (
        <section className="panel">
          <div className="panel-header">
            <h3>Leave requests</h3>
            <p>Approve or decline student leave requests.</p>
          </div>
          <div className="table">
            <div className="table-row header">
              <span>Student</span>
              <span>Dates</span>
              <span>Type</span>
              <span>Reason</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {studentLeaveRequestsSorted.map((leave) => (
              <div className="table-row" key={leave.id}>
                <span>{studentMap[leave.studentId]?.name || 'Student'}</span>
                <span>
                  {leave.from} to {leave.to}
                </span>
                <span>{leave.leaveType || '--'}</span>
                <span>{leave.reason}</span>
                <span className={`pill ${leave.status.toLowerCase()}`}>{leave.status}</span>
                <span className="actions">
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => handleLeaveStatus(leave.id, 'Approved')}
                    disabled={leave.status === 'Approved'}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => handleLeaveStatus(leave.id, 'Rejected')}
                    disabled={leave.status === 'Rejected'}
                  >
                    Decline
                  </button>
                </span>
              </div>
            ))}
            {!leaves.length && <div className="empty">No leave requests.</div>}
          </div>
        </section>
          )}

          {activeSection === 'reports' && (
        <section className="panel">
          <div className="panel-header">
            <h3>Reports</h3>
            <p>Download attendance exports and review weekly or monthly stats.</p>
          </div>
          <div className="form-grid">
            <label>
              Range
              <select
                value={reportRange}
                onChange={(event) => setReportRange(event.target.value)}
              >
                <option value="weekly">Last 7 days</option>
                <option value="monthly">Last 30 days</option>
                <option value="all">All time</option>
              </select>
            </label>
          </div>

          <div className="card-grid">
            <div className="stat-card">
              <p>Student attendance</p>
              <h2>{studentAttendanceSummary.total}</h2>
            </div>
            <div className="stat-card">
              <p>Student present</p>
              <h2>{studentAttendanceSummary.present}</h2>
            </div>
            <div className="stat-card">
              <p>Staff attendance</p>
              <h2>{staffAttendanceSummary.total}</h2>
            </div>
            <div className="stat-card">
              <p>Staff present</p>
              <h2>{staffAttendanceSummary.present}</h2>
            </div>
          </div>

          <div className="actions">
            <button type="button" className="primary" onClick={handleDownloadStudentAttendance}>
              Download student attendance CSV
            </button>
            <button type="button" className="primary" onClick={handleDownloadStaffAttendance}>
              Download staff attendance CSV
            </button>
          </div>

          <h4 style={{ marginTop: '28px', marginBottom: '12px', color: '#1f1b16' }}>
            Student leave summary
          </h4>
          <div className="table">
            <div className="table-row header">
              <span>Status</span>
              <span>Count</span>
            </div>
            {Object.entries(studentLeaveSummary.statusCounts).map(([status, count]) => (
              <div className="table-row" key={`student-status-${status}`}>
                <span>{status}</span>
                <span>{count}</span>
              </div>
            ))}
            {!studentLeaveSummary.total && (
              <div className="empty">No student leave records.</div>
            )}
          </div>
          <div className="table">
            <div className="table-row header">
              <span>Type</span>
              <span>Count</span>
            </div>
            {Object.entries(studentLeaveSummary.typeCounts).map(([type, count]) => (
              <div className="table-row" key={`student-type-${type}`}>
                <span>{type}</span>
                <span>{count}</span>
              </div>
            ))}
            {!studentLeaveSummary.total && (
              <div className="empty">No student leave records.</div>
            )}
          </div>
          <div className="actions">
            <button type="button" className="ghost" onClick={handleDownloadStudentLeaves}>
              Download student leave CSV
            </button>
          </div>

          <h4 style={{ marginTop: '28px', marginBottom: '12px', color: '#1f1b16' }}>
            Staff leave summary
          </h4>
          <div className="table">
            <div className="table-row header">
              <span>Status</span>
              <span>Count</span>
            </div>
            {Object.entries(staffLeaveSummary.statusCounts).map(([status, count]) => (
              <div className="table-row" key={`staff-status-${status}`}>
                <span>{status}</span>
                <span>{count}</span>
              </div>
            ))}
            {!staffLeaveSummary.total && (
              <div className="empty">No staff leave records.</div>
            )}
          </div>
          <div className="table">
            <div className="table-row header">
              <span>Type</span>
              <span>Count</span>
            </div>
            {Object.entries(staffLeaveSummary.typeCounts).map(([type, count]) => (
              <div className="table-row" key={`staff-type-${type}`}>
                <span>{type}</span>
                <span>{count}</span>
              </div>
            ))}
            {!staffLeaveSummary.total && (
              <div className="empty">No staff leave records.</div>
            )}
          </div>
          <div className="actions">
            <button type="button" className="ghost" onClick={handleDownloadStaffLeaves}>
              Download staff leave CSV
            </button>
          </div>
        </section>
      )}
      </div>
    </AppLayout>
  );
};

export default StaffDashboard;
