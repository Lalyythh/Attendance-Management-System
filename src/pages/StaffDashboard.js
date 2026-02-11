import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiDelete, apiGet, apiPatch, apiPost } from '../services/api';

const initialStudentForm = {
  studentId: '',
  department: '',
  year: '',
  status: 'Active'
};

const StaffDashboard = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('students');
  const [leaves, setLeaves] = useState([]);
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [error, setError] = useState('');
  const [studentForm, setStudentForm] = useState(initialStudentForm);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [newStudentPassword, setNewStudentPassword] = useState('');
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [editStudentData, setEditStudentData] = useState(initialStudentForm);

  const navItems = [{ label: 'Staff home', path: '/staff' }];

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

  const getMonthYear = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const stats = useMemo(() => {
    return {
      totalStudents: students.length,
      totalStaff: staff.length,
      pendingLeaves: leaves.filter((l) => l.status === 'Pending').length,
      totalAttendance: attendance.length
    };
  }, [students, staff, leaves, attendance]);

  const loadData = async () => {
    try {
      setError('');
      const [leaveData, studentData, staffData, accountData, attendanceData] = await Promise.all([
        apiGet('/leaves'),
        apiGet('/students'),
        apiGet('/staff'),
        apiGet('/accounts'),
        apiGet('/attendance')
      ]);
      setLeaves(leaveData);
      setStudents(studentData);
      setStaff(staffData);
      setAccounts(accountData);
      setAttendance(attendanceData);
    } catch (err) {
      setError('Unable to load staff data.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddStudent = async (event) => {
    event.preventDefault();
    if (!newStudentName || !newStudentEmail || !studentForm.studentId) {
      setError('Please fill in all required fields.');
      return;
    }
    try {
      setError('');
      const account = await apiPost('/accounts', {
        name: newStudentName,
        email: newStudentEmail,
        password: newStudentPassword,
        role: 'student'
      });
      await apiPost('/students', {
        accountId: account.id,
        ...studentForm
      });
      setNewStudentName('');
      setNewStudentEmail('');
      setNewStudentPassword('');
      setStudentForm(initialStudentForm);
      loadData();
    } catch (err) {
      setError('Unable to add student.');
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
      department: student.department,
      year: student.year,
      status: student.status
    });
  };

  const handleUpdateStudent = async () => {
    if (!editStudentData.studentId || !editStudentData.department) {
      setError('Please fill in all required fields.');
      return;
    }
    try {
      setError('');
      await apiPatch(`/students/${editingStudentId}`, editStudentData);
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

  return (
    <AppLayout title="Staff control" subtitle="Manage students, staff & approvals" navItems={navItems}>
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
        <div className="stat-card">
          <p>Attendance records</p>
          <h2>{stats.totalAttendance}</h2>
        </div>
      </div>

      <div className="tab-nav" style={{ marginBottom: '20px' }}>
        {['students', 'staff', 'attendance', 'leaves'].map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-button ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '10px 16px',
              marginRight: '8px',
              border: activeTab === tab ? '2px solid #1f1b16' : '1px solid #d8d0c7',
              background: activeTab === tab ? '#1f1b16' : '#fffaf4',
              color: activeTab === tab ? '#fff' : '#1f1b16',
              borderRadius: '12px',
              cursor: 'pointer',
              fontWeight: activeTab === tab ? '600' : '500'
            }}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'students' && (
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
                placeholder="Department"
                value={studentForm.department}
                onChange={(e) => setStudentForm((prev) => ({ ...prev, department: e.target.value }))}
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
                    placeholder="Department"
                    value={editStudentData.department}
                    onChange={(e) => setEditStudentData((prev) => ({ ...prev, department: e.target.value }))}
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
                <span>Department</span>
                <span>Year</span>
                <span>Status</span>
                <span></span>
              </div>
              {students.map((student) => (
                <div className="table-row" key={student.id}>
                  <span>{accountMap[student.accountId]?.name || 'Student'}</span>
                  <span>{student.studentId}</span>
                  <span>{student.department}</span>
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

      {activeTab === 'staff' && (
        <section className="panel">
          <div className="panel-header">
            <h3>All staff/teachers</h3>
            <p>View staff information. Manage staff in admin panel.</p>
          </div>

          <div className="table">
            <div className="table-row header">
              <span>Name</span>
              <span>Title</span>
              <span>Department</span>
              <span>Status</span>
            </div>
            {staff.map((member) => (
              <div className="table-row" key={member.id}>
                <span>{accountMap[member.accountId]?.name || 'Staff'}</span>
                <span>{member.title}</span>
                <span>{member.department}</span>
                <span className="pill neutral">{member.status}</span>
              </div>
            ))}
            {!staff.length && <div className="empty">No staff found.</div>}
          </div>
        </section>
      )}

      {activeTab === 'attendance' && (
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

      {activeTab === 'leaves' && (
        <section className="panel">
          <div className="panel-header">
            <h3>Leave requests</h3>
            <p>Approve or decline student leave requests.</p>
          </div>
          <div className="table">
            <div className="table-row header">
              <span>Student</span>
              <span>Dates</span>
              <span>Reason</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {leaves.map((leave) => (
              <div className="table-row" key={leave.id}>
                <span>{studentMap[leave.studentId]?.name || 'Student'}</span>
                <span>
                  {leave.from} to {leave.to}
                </span>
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
    </AppLayout>
  );
};

export default StaffDashboard;
