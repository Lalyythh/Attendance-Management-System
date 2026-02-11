import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import { apiDelete, apiGet, apiPatch } from '../services/api';

const AdminDashboard = () => {
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [error, setError] = useState('');

  const navItems = [{ label: 'Admin center', path: '/admin' }];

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

  const getMonthYear = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const loadData = async () => {
    try {
      setError('');
      const [studentData, staffData, accountData, attendanceData, leaveData] = await Promise.all([
        apiGet('/students'),
        apiGet('/staff'),
        apiGet('/accounts'),
        apiGet('/attendance'),
        apiGet('/leaves')
      ]);
      setStudents(studentData);
      setStaff(staffData);
      setAccounts(accountData);
      setAttendance(attendanceData);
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

  const deleteStaff = async (member) => {
    try {
      await apiDelete(`/staff/${member.id}`);
      await apiDelete(`/accounts/${member.accountId}`);
      loadData();
    } catch (err) {
      setError('Unable to delete staff.');
    }
  };

  const updateLeaveStatus = async (leaveId, status) => {
    try {
      await apiPatch(`/leaves/${leaveId}`, { status });
      loadData();
    } catch (err) {
      setError('Unable to update leave.');
    }
  };

  return (
    <AppLayout title="Admin control center" subtitle="Manage all data" navItems={navItems}>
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
          <p>Attendance logs</p>
          <h2>{attendance.length}</h2>
        </div>
        <div className="stat-card">
          <p>Leave requests</p>
          <h2>{leaves.length}</h2>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>Students</h3>
          <p>Manage registered students.</p>
        </div>
        <div className="table">
          <div className="table-row header">
            <span>Name</span>
            <span>Student ID</span>
            <span>Department</span>
            <span>Status</span>
            <span></span>
          </div>
          {students.map((student) => (
            <div className="table-row" key={student.id}>
              <span>{accountMap[student.accountId]?.name || 'Student'}</span>
              <span>{student.studentId}</span>
              <span>{student.department}</span>
              <span className="pill neutral">{student.status}</span>
              <span>
                <button type="button" className="ghost" onClick={() => deleteStudent(student)}>
                  Remove
                </button>
              </span>
            </div>
          ))}
          {!students.length && <div className="empty">No students registered.</div>}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>Staff</h3>
          <p>Manage teacher and staff accounts.</p>
        </div>
        <div className="table">
          <div className="table-row header">
            <span>Name</span>
            <span>Title</span>
            <span>Department</span>
            <span>Status</span>
            <span></span>
          </div>
          {staff.map((member) => (
            <div className="table-row" key={member.id}>
              <span>{accountMap[member.accountId]?.name || 'Staff'}</span>
              <span>{member.title}</span>
              <span>{member.department}</span>
              <span className="pill neutral">{member.status}</span>
              <span>
                <button type="button" className="ghost" onClick={() => deleteStaff(member)}>
                  Remove
                </button>
              </span>
            </div>
          ))}
          {!staff.length && <div className="empty">No staff registered.</div>}
        </div>
      </section>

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
              <h4 style={{ marginTop: 0, marginBottom: '16px', color: '#1f1b16', paddingBottom: '12px', borderBottom: '2px solid #d8d0c7' }}>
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
                    <span className={`pill ${record.status.toLowerCase()}`}>{record.status}</span>
                    <span>{record.checkIn || '--'}</span>
                    <span>{record.checkOut || '--'}</span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>Leave requests</h3>
          <p>Track and override leave status.</p>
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
              <span>{studentNameMap[leave.studentId] || 'Student'}</span>
              <span>
                {leave.from} - {leave.to}
              </span>
              <span>{leave.reason}</span>
              <span className={`pill ${leave.status.toLowerCase()}`}>{leave.status}</span>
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
          {!leaves.length && <div className="empty">No leave requests.</div>}
        </div>
      </section>
    </AppLayout>
  );
};

export default AdminDashboard;
