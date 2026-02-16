import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import { apiDelete, apiGet, apiPatch, apiPost } from '../services/api';
import { validateName, validateStudentId, validateYear } from '../services/validation';

const AdminDashboard = () => {
  const [activeSection, setActiveSection] = useState('students');
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [staffAttendance, setStaffAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [reportRange, setReportRange] = useState('monthly');
  const [error, setError] = useState('');
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [isAddingStaff, setIsAddingStaff] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [newStudentPassword, setNewStudentPassword] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [studentForm, setStudentForm] = useState({
    studentId: '',
    year: '',
    status: 'Active'
  });
  const [staffForm, setStaffForm] = useState({
    title: '',
    status: 'Active'
  });
  const [editStudentData, setEditStudentData] = useState({
    name: '',
    email: '',
    password: '',
    studentId: '',
    year: '',
    status: 'Active'
  });
  const [editStaffData, setEditStaffData] = useState({
    name: '',
    email: '',
    password: '',
    title: '',
    status: 'Active'
  });

  const sections = [
    { id: 'students', label: 'Students' },
    { id: 'staff', label: 'Staff' },
    { id: 'student-attendance', label: 'Student attendance' },
    { id: 'staff-attendance', label: 'Staff attendance' },
    { id: 'leaves', label: 'Leave requests' },
    { id: 'reports', label: 'Reports' }
  ];

  const accountMap = useMemo(() => {
    return accounts.reduce((acc, account) => {
      acc[account.id] = account;
      return acc;
    }, {});
  }, [accounts]);

  const studentNameMap = useMemo(() => {
    return students.reduce((acc, student) => {
      acc[student.id] = accountMap[student.accountId]?.name || 'Student';
      return acc;
    }, {});
  }, [students, accountMap]);

  const staffNameMap = useMemo(() => {
    return staff.reduce((acc, member) => {
      acc[member.id] = accountMap[member.accountId]?.name || 'Staff';
      return acc;
    }, {});
  }, [staff, accountMap]);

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
          const nameA = studentNameMap[a.studentId] || '';
          const nameB = studentNameMap[b.studentId] || '';
          return nameA.localeCompare(nameB);
        });
        return acc;
      }, {});
  }, [attendance, studentNameMap]);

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

  const getMonthYear = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const loadData = async () => {
    try {
      setError('');
      const [studentData, staffData, accountData, attendanceData, staffAttendanceData, leaveData] =
        await Promise.all([
          apiGet('/students'),
          apiGet('/staff'),
          apiGet('/accounts'),
          apiGet('/attendance'),
          apiGet('/staffAttendance'),
          apiGet('/leaves')
        ]);
      setStudents(studentData);
      setStaff(staffData);
      setAccounts(accountData);
      setAttendance(attendanceData);
      setStaffAttendance(staffAttendanceData);
      setLeaves(leaveData);
    } catch (err) {
      setError('Unable to load admin data.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const deleteStudent = async (student) => {
    try {
      await apiDelete(`/students/${student.id}`);
      await apiDelete(`/accounts/${student.accountId}`);
      loadData();
    } catch (err) {
      setError('Unable to delete student.');
    }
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

    const yearValidation = validateYear(studentForm.year);
    if (!yearValidation.valid) {
      setError(yearValidation.error);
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
      
      setIsAddingStudent(false);
      setNewStudentName('');
      setNewStudentEmail('');
      setNewStudentPassword('');
      setStudentForm({ studentId: '', year: '', status: 'Active' });
      loadData();
    } catch (err) {
      if (err.message.includes('409') || err.message.includes('duplicate')) {
        setError('This email is already registered');
      } else {
        setError('Unable to add student. Please try again.');
      }
    }
  };

  const handleAddStaff = async (event) => {
    event.preventDefault();

    // Validate inputs
    const nameValidation = validateName(newStaffName);
    if (!nameValidation.valid) {
      setError(nameValidation.error);
      return;
    }

    if (!newStaffEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newStaffEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    if (!newStaffPassword || newStaffPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (!staffForm.title || staffForm.title.trim().length === 0) {
      setError('Staff title is required');
      return;
    }

    try {
      setError('');
      
      // Check if email already exists
      const existingAccounts = await apiGet(`/accounts?email=${encodeURIComponent(newStaffEmail)}`);
      if (existingAccounts.length > 0) {
        setError('This email is already registered');
        return;
      }

      const account = await apiPost('/accounts', {
        name: newStaffName.trim(),
        email: newStaffEmail.trim().toLowerCase(),
        password: newStaffPassword,
        role: 'staff'
      });
      
      await apiPost('/staff', {
        accountId: account.id,
        title: staffForm.title.trim(),
        status: staffForm.status
      });
      
      setIsAddingStaff(false);
      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffPassword('');
      setStaffForm({ title: '', status: 'Active' });
      loadData();
    } catch (err) {
      if (err.message.includes('409') || err.message.includes('duplicate')) {
        setError('This email is already registered');
      } else {
        setError('Unable to add staff. Please try again.');
      }
    }
  };

  const handleEditStudent = (student) => {
    const account = accountMap[student.accountId] || {};
    setEditingStaffId(null);
    setEditingStudentId(student.id);
    setEditStudentData({
      name: account.name || '',
      email: account.email || '',
      password: '',
      studentId: student.studentId || '',
      year: student.year || '',
      status: student.status || 'Active'
    });
  };

  const handleUpdateStudent = async () => {
    if (
      !editStudentData.name ||
      !editStudentData.email ||
      !editStudentData.studentId ||
      !editStudentData.year
    ) {
      setError('Please fill in all required student fields.');
      return;
    }
    try {
      setError('');
      const student = students.find((item) => item.id === editingStudentId);
      if (!student) return;
      const accountChanges = {
        name: editStudentData.name,
        email: editStudentData.email
      };
      if (editStudentData.password) {
        accountChanges.password = editStudentData.password;
      }
      await apiPatch(`/accounts/${student.accountId}`, accountChanges);
      await apiPatch(`/students/${student.id}`, {
        studentId: editStudentData.studentId,
        year: editStudentData.year,
        status: editStudentData.status
      });
      setEditingStudentId(null);
      setEditStudentData({
        name: '',
        email: '',
        password: '',
        studentId: '',
        year: '',
        status: 'Active'
      });
      loadData();
    } catch (err) {
      setError('Unable to update student profile.');
    }
  };

  const handleCancelStudentEdit = () => {
    setEditingStudentId(null);
    setEditStudentData({
      name: '',
      email: '',
      password: '',
      studentId: '',
      year: '',
      status: 'Active'
    });
  };

  const deleteStaff = async (member) => {
    try {
      await apiDelete(`/staff/${member.id}`);
      await apiDelete(`/accounts/${member.accountId}`);
      loadData();
    } catch (err) {
      setError('Unable to delete staff.');
    }
  };

  const handleEditStaff = (member) => {
    const account = accountMap[member.accountId] || {};
    setEditingStudentId(null);
    setEditingStaffId(member.id);
    setEditStaffData({
      name: account.name || '',
      email: account.email || '',
      password: '',
      title: member.title || '',
      status: member.status || 'Active'
    });
  };

  const handleUpdateStaff = async () => {
    if (!editStaffData.name || !editStaffData.email || !editStaffData.title) {
      setError('Please fill in all required staff fields.');
      return;
    }
    try {
      setError('');
      const member = staff.find((item) => item.id === editingStaffId);
      if (!member) return;
      const accountChanges = {
        name: editStaffData.name,
        email: editStaffData.email
      };
      if (editStaffData.password) {
        accountChanges.password = editStaffData.password;
      }
      await apiPatch(`/accounts/${member.accountId}`, accountChanges);
      await apiPatch(`/staff/${member.id}`, {
        title: editStaffData.title,
        status: editStaffData.status
      });
      setEditingStaffId(null);
      setEditStaffData({
        name: '',
        email: '',
        password: '',
        title: '',
        status: 'Active'
      });
      loadData();
    } catch (err) {
      setError('Unable to update staff profile.');
    }
  };

  const handleCancelStaffEdit = () => {
    setEditingStaffId(null);
    setEditStaffData({
      name: '',
      email: '',
      password: '',
      title: '',
      status: 'Active'
    });
  };

  const updateLeaveStatus = async (leaveId, status) => {
    try {
      await apiPatch(`/leaves/${leaveId}`, { status });
      loadData();
    } catch (err) {
      setError('Unable to update leave.');
    }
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

  const studentLeavesSorted = useMemo(() => {
    return [...leaves.filter((leave) => leave.studentId)].sort((a, b) => {
      const fromCompare = (b.from || '').localeCompare(a.from || '');
      if (fromCompare !== 0) return fromCompare;
      return (b.to || '').localeCompare(a.to || '');
    });
  }, [leaves]);

  const staffLeavesSorted = useMemo(() => {
    return [...leaves.filter((leave) => leave.staffId)].sort((a, b) => {
      const fromCompare = (b.from || '').localeCompare(a.from || '');
      if (fromCompare !== 0) return fromCompare;
      return (b.to || '').localeCompare(a.to || '');
    });
  }, [leaves]);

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
        studentNameMap[record.studentId] || 'Student',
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
        studentNameMap[leave.studentId] || 'Student',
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
      title="Admin control center" 
      subtitle="Manage all data" 
      sections={sections}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
    >
      {error && <div className="banner error">{error}</div>}
      <div className="card-grid">
        <div className="stat-card">
          <p>Students</p>
          <h2>{students.length}</h2>
        </div>
        <div className="stat-card">
          <p>Staff</p>
          <h2>{staff.length}</h2>
        </div>
        <div className="stat-card">
          <p>Leave requests</p>
          <h2>{leaves.length}</h2>
        </div>
      </div>

      <div>
    {activeSection === 'students' && (
      <section className="panel">
        <div className="panel-header">
          <h3>Students</h3>
          <p>Manage registered students.</p>
        </div>
        
        {isAddingStudent && (
          <div
            style={{
              marginTop: '16px',
              padding: '16px',
              background: '#f0f8ff',
              borderRadius: '12px',
              border: '1px solid #d8d0c7'
            }}
          >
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
                Create student
              </button>
              <button 
                type="button" 
                className="ghost" 
                onClick={() => {
                  setIsAddingStudent(false);
                  setNewStudentName('');
                  setNewStudentEmail('');
                  setNewStudentPassword('');
                  setStudentForm({ studentId: '', year: '', status: 'Active' });
                }}
              >
                Cancel
              </button>
            </form>
          </div>
        )}

        {editingStudentId && (
          <div
            style={{
              marginTop: '16px',
              padding: '16px',
              background: '#fff8f0',
              borderRadius: '12px',
              border: '1px solid #d8d0c7'
            }}
          >
            <h4 style={{ marginTop: 0, marginBottom: '12px' }}>Edit student</h4>
            <div className="form-grid">
              <input
                type="text"
                placeholder="Full name"
                value={editStudentData.name}
                onChange={(event) => setEditStudentData((prev) => ({ ...prev, name: event.target.value }))}
                required />
              <input
                type="email"
                placeholder="Email"
                value={editStudentData.email}
                onChange={(event) => setEditStudentData((prev) => ({ ...prev, email: event.target.value }))}
                required />
              <input
                type="password"
                placeholder="New password (optional)"
                value={editStudentData.password}
                onChange={(event) => setEditStudentData((prev) => ({ ...prev, password: event.target.value }))} />
              <input
                type="text"
                placeholder="Student ID"
                value={editStudentData.studentId}
                onChange={(event) => setEditStudentData((prev) => ({ ...prev, studentId: event.target.value }))}
                required />
              <input
                type="text"
                placeholder="Year"
                value={editStudentData.year}
                onChange={(event) => setEditStudentData((prev) => ({ ...prev, year: event.target.value }))}
                required />
              <select
                value={editStudentData.status}
                onChange={(event) => setEditStudentData((prev) => ({ ...prev, status: event.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <button type="button" className="primary" onClick={handleUpdateStudent}>
                Save changes
              </button>
              <button type="button" className="ghost" onClick={handleCancelStudentEdit}>
                Cancel
              </button>
            </div>
          </div>
        )}
        {!isAddingStudent && !editingStudentId && (
          <button 
            type="button" 
            className="primary" 
            onClick={() => setIsAddingStudent(true)}
            style={{ marginBottom: '16px' }}
          >
            + Add new student
          </button>
        )}
        <div className="table">
          <div className="table-row header">
            <span>Name</span>
            <span>Student ID</span>
            <span>Status</span>
            <span></span>
          </div>
          {students.map((student) => (
            <div className="table-row" key={student.id}>
              <span>{accountMap[student.accountId]?.name || 'Student'}</span>
              <span>{student.studentId}</span>
              <span className="pill neutral">{student.status}</span>
              <span>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => handleEditStudent(student)}
                  disabled={editingStudentId !== null || editingStaffId !== null}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => deleteStudent(student)}
                  disabled={editingStudentId !== null || editingStaffId !== null}
                >
                  Remove
                </button>
              </span>
            </div>
          ))}
          {!students.length && <div className="empty">No students registered.</div>}
        </div>
      </section>
    )}

    {activeSection === 'staff' && (
      <section className="panel">
        <div className="panel-header">
          <h3>Staff</h3>
          <p>Manage teacher and staff accounts.</p>
        </div>
        
        {isAddingStaff && (
          <div
            style={{
              marginTop: '16px',
              padding: '16px',
              background: '#f0f8ff',
              borderRadius: '12px',
              border: '1px solid #d8d0c7'
            }}
          >
            <h4 style={{ marginTop: 0, marginBottom: '12px' }}>Add new staff member</h4>
            <form className="form-grid" onSubmit={handleAddStaff}>
              <input
                type="text"
                placeholder="Full name"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                required
              />
              <input
                type="email"
                placeholder="Email"
                value={newStaffEmail}
                onChange={(e) => setNewStaffEmail(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={newStaffPassword}
                onChange={(e) => setNewStaffPassword(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Title"
                value={staffForm.title}
                onChange={(e) => setStaffForm((prev) => ({ ...prev, title: e.target.value }))}
                required
              />
              <select
                value={staffForm.status}
                onChange={(e) => setStaffForm((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <button type="submit" className="primary">
                Create staff member
              </button>
              <button 
                type="button" 
                className="ghost" 
                onClick={() => {
                  setIsAddingStaff(false);
                  setNewStaffName('');
                  setNewStaffEmail('');
                  setNewStaffPassword('');
                  setStaffForm({ title: '', status: 'Active' });
                }}
              >
                Cancel
              </button>
            </form>
          </div>
        )}

        {editingStaffId && (
          <div
            style={{
              marginTop: '16px',
              padding: '16px',
              background: '#fff8f0',
              borderRadius: '12px',
              border: '1px solid #d8d0c7'
            }}
          >
            <h4 style={{ marginTop: 0, marginBottom: '12px' }}>Edit staff member</h4>
            <div className="form-grid">
              <input
                type="text"
                placeholder="Full name"
                value={editStaffData.name}
                onChange={(event) => setEditStaffData((prev) => ({ ...prev, name: event.target.value }))}
                required />
              <input
                type="email"
                placeholder="Email"
                value={editStaffData.email}
                onChange={(event) => setEditStaffData((prev) => ({ ...prev, email: event.target.value }))}
                required />
              <input
                type="password"
                placeholder="New password (optional)"
                value={editStaffData.password}
                onChange={(event) => setEditStaffData((prev) => ({ ...prev, password: event.target.value }))} />
              <input
                type="text"
                placeholder="Title"
                value={editStaffData.title}
                onChange={(event) => setEditStaffData((prev) => ({ ...prev, title: event.target.value }))}
                required />
              <select
                value={editStaffData.status}
                onChange={(event) => setEditStaffData((prev) => ({ ...prev, status: event.target.value }))}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <button type="button" className="primary" onClick={handleUpdateStaff}>
                Save changes
              </button>
              <button type="button" className="ghost" onClick={handleCancelStaffEdit}>
                Cancel
              </button>
            </div>
          </div>
        )}
        {!isAddingStaff && !editingStaffId && (
          <button 
            type="button" 
            className="primary" 
            onClick={() => setIsAddingStaff(true)}
            style={{ marginBottom: '16px' }}
          >
            + Add new staff member
          </button>
        )}
        <div className="table">
          <div className="table-row header">
            <span>Name</span>
            <span>Title</span>
            <span>Status</span>
            <span></span>
          </div>
          {staff.map((member) => (
            <div className="table-row" key={member.id}>
              <span>{accountMap[member.accountId]?.name || 'Staff'}</span>
              <span>{member.title}</span>
              <span className="pill neutral">{member.status}</span>
              <span>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => handleEditStaff(member)}
                  disabled={editingStudentId !== null || editingStaffId !== null}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => deleteStaff(member)}
                  disabled={editingStudentId !== null || editingStaffId !== null}
                >
                  Remove
                </button>
              </span>
            </div>
          ))}
          {!staff.length && <div className="empty">No staff registered.</div>}
        </div>
      </section>
    )}

    {activeSection === 'student-attendance' && (
      <section className="panel">
        <div className="panel-header">
          <h3>Attendance logs</h3>
          <p>Audit attendance across all students, grouped by date.</p>
        </div>
        {Object.keys(attendanceByDateAndStudent).length === 0 ? (
          <div className="empty">No attendance records found.</div>
        ) : (
          Object.entries(attendanceByDateAndStudent).map(([date, records]) => (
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
                  <span>Student</span>
                  <span>Status</span>
                  <span>Check in</span>
                  <span>Check out</span>
                </div>
                {records.map((record) => (
                  <div className="table-row" key={record.id}>
                    <span>{studentNameMap[record.studentId] || 'Student'}</span>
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

    {activeSection === 'staff-attendance' && (
      <section className="panel">
        <div className="panel-header">
          <h3>Staff attendance logs</h3>
          <p>Audit attendance across all staff, grouped by date.</p>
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

    {activeSection === 'leaves' && (
      <section className="panel">
        <div className="panel-header">
          <h3>Leave requests</h3>
          <p>Track and override leave status.</p>
        </div>
        
        <h4 style={{ marginTop: '24px', marginBottom: '16px', color: '#1f1b16' }}>Student Leave Requests</h4>
        <div className="table">
          <div className="table-row header">
            <span>Student</span>
            <span>Dates</span>
            <span>Type</span>
            <span>Reason</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          {studentLeavesSorted.map((leave) => (
            <div className="table-row" key={leave.id}>
              <span>{studentNameMap[leave.studentId] || 'Student'}</span>
              <span>
                {leave.from} - {leave.to}
              </span>
              <span>{leave.leaveType || '--'}</span>
              <span>{leave.reason}</span>
              <span className={`pill ${leave.status.toLowerCase()}`}>
                {leave.status}
              </span>
              <span className="actions">
                <button
                  type="button"
                  className="ghost"
                  onClick={() => updateLeaveStatus(leave.id, 'Approved')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => updateLeaveStatus(leave.id, 'Rejected')}
                >
                  Reject
                </button>
              </span>
            </div>
          ))}
          {!studentLeavesSorted.length && <div className="empty">No student leave requests.</div>}
        </div>

        <h4 style={{ marginTop: '32px', marginBottom: '16px', color: '#1f1b16' }}>Staff Leave Requests</h4>
        <div className="table">
          <div className="table-row header">
            <span>Staff</span>
            <span>Dates</span>
            <span>Type</span>
            <span>Reason</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          {staffLeavesSorted.map((leave) => (
            <div className="table-row" key={leave.id}>
              <span>{staffNameMap[leave.staffId] || 'Staff'}</span>
              <span>
                {leave.from} - {leave.to}
              </span>
              <span>{leave.leaveType || '--'}</span>
              <span>{leave.reason}</span>
              <span className={`pill ${leave.status.toLowerCase()}`}>
                {leave.status}
              </span>
              <span className="actions">
                <button
                  type="button"
                  className="ghost"
                  onClick={() => updateLeaveStatus(leave.id, 'Approved')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => updateLeaveStatus(leave.id, 'Rejected')}
                >
                  Reject
                </button>
              </span>
            </div>
          ))}
          {!staffLeavesSorted.length && <div className="empty">No staff leave requests.</div>}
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

export default AdminDashboard;
