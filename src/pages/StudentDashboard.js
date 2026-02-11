import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiGet, apiPost, apiPatch } from '../services/api';

const initialLeave = {
  from: new Date().toISOString().slice(0, 10),
  to: new Date().toISOString().slice(0, 10),
  reason: ''
};

const StudentDashboard = () => {
  const { profile } = useAuth();
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [leaveForm, setLeaveForm] = useState(initialLeave);
  const [error, setError] = useState('');
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [manualCheckInTime, setManualCheckInTime] = useState('09:00');
  const [manualCheckOutTime, setManualCheckOutTime] = useState('15:30');

  const navItems = [{ label: 'Student home', path: '/student' }];

  const getTodayDate = () => new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const present = attendance.filter((record) => record.status === 'Present').length;
    return { total: attendance.length, present };
  }, [attendance]);

  const loadData = async () => {
    if (!profile) return;
    try {
      setError('');
      const [attendanceData, leaveData] = await Promise.all([
        apiGet(`/attendance?studentId=${profile.id}`),
        apiGet(`/leaves?studentId=${profile.id}`)
      ]);
      setAttendance(attendanceData);
      setLeaves(leaveData);

      // Find today's attendance record
      const today = getTodayDate();
      const todayRecord = attendanceData.find((record) => record.date === today);
      setTodayAttendance(todayRecord || null);
    } catch (err) {
      setError('Unable to load student data.');
    }
  };

  useEffect(() => {
    loadData();
  }, [profile]);

  const handleCheckIn = async () => {
    if (!profile || !manualCheckInTime) {
      setError('Please set check-in time.');
      return;
    }
    try {
      setError('');
      await apiPost('/attendance', {
        date: getTodayDate(),
        studentId: profile.id,
        checkIn: manualCheckInTime,
        checkOut: null,
        status: 'Present',
        notes: ''
      });
      loadData();
    } catch (err) {
      setError('Unable to check in.');
    }
  };

  const handleCheckOut = async () => {
    if (!profile || !todayAttendance || !manualCheckOutTime) {
      setError('Please set check-out time.');
      return;
    }
    try {
      setError('');
      await apiPatch(`/attendance/${todayAttendance.id}`, {
        checkOut: manualCheckOutTime
      });
      loadData();
    } catch (err) {
      setError('Unable to check out.');
    }
  };

  const handleLeaveSubmit = async (event) => {
    event.preventDefault();
    if (!profile) return;
    try {
      setError('');
      await apiPost('/leaves', {
        ...leaveForm,
        studentId: profile.id,
        status: 'Pending',
        reviewedBy: null
      });
      setLeaveForm(initialLeave);
      loadData();
    } catch (err) {
      setError('Unable to submit leave request.');
    }
  };

  if (!profile) {
    return (
      <AppLayout title="Student control" subtitle="Attendance and leave" navItems={navItems}>
        <div className="banner error">
          Unable to load your profile. Please logout and login again.
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Student control" subtitle="Attendance and leave" navItems={navItems}>
      {error && <div className="banner error">{error}</div>}
      <div className="card-grid">
        <div className="stat-card">
          <p>Total records</p>
          <h2>{stats.total}</h2>
        </div>
        <div className="stat-card">
          <p>Present days</p>
          <h2>{stats.present}</h2>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h3>Daily attendance</h3>
          <p>Check in and check out for today.</p>
        </div>
        
        <div style={{ padding: '20px', background: '#fff8f0', borderRadius: '12px', marginBottom: '20px' }}>
          <p style={{ marginTop: 0, color: '#666', fontSize: '14px' }}>Today's date: <strong>{getTodayDate()}</strong></p>
          
          {!todayAttendance ? (
            <div>
              <p style={{ color: '#333', marginBottom: '12px' }}>
                Set your check-in time and click below to log it.
              </p>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', alignItems: 'flex-end' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: '#666' }}>Check-in time</label>
                  <input
                    type="time"
                    value={manualCheckInTime}
                    onChange={(e) => setManualCheckInTime(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #d8d0c7', fontSize: '14px' }}
                  />
                </div>
                <button 
                  type="button" 
                  className="primary" 
                  onClick={handleCheckIn}
                  style={{ padding: '8px 16px' }}
                >
                  ✓ Check In
                </button>
              </div>
            </div>
          ) : !todayAttendance.checkOut ? (
            <div>
              <p style={{ color: '#333', marginBottom: '12px' }}>
                <strong>Check in time:</strong> {todayAttendance.checkIn}
              </p>
              <p style={{ color: '#333', marginBottom: '12px' }}>
                Set your check-out time and click below to log it.
              </p>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', alignItems: 'flex-end' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px', color: '#666' }}>Check-out time</label>
                  <input
                    type="time"
                    value={manualCheckOutTime}
                    onChange={(e) => setManualCheckOutTime(e.target.value)}
                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #d8d0c7', fontSize: '14px' }}
                  />
                </div>
                <button 
                  type="button" 
                  className="primary" 
                  onClick={handleCheckOut}
                  style={{ padding: '8px 16px' }}
                >
                  ✓ Check Out
                </button>
              </div>
            </div>
          ) : (
            <div>
              <p style={{ color: '#27ae60', marginBottom: '8px' }}>✓ <strong>Attendance completed for today</strong></p>
              <p style={{ color: '#333', marginBottom: '4px' }}>
                <strong>Check in:</strong> {todayAttendance.checkIn}
              </p>
              <p style={{ color: '#333', marginBottom: '0' }}>
                <strong>Check out:</strong> {todayAttendance.checkOut}
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>Request leave</h3>
          <p>Send leave request to staff.</p>
        </div>
        <form className="form-grid" onSubmit={handleLeaveSubmit}>
          <input
            type="date"
            value={leaveForm.from}
            onChange={(event) => setLeaveForm((prev) => ({ ...prev, from: event.target.value }))}
          />
          <input
            type="date"
            value={leaveForm.to}
            onChange={(event) => setLeaveForm((prev) => ({ ...prev, to: event.target.value }))}
          />
          <input
            type="text"
            placeholder="Reason"
            value={leaveForm.reason}
            onChange={(event) => setLeaveForm((prev) => ({ ...prev, reason: event.target.value }))}
          />
          <button type="submit" className="primary">
            Send request
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>Attendance history</h3>
          <p>Track all submitted attendance.</p>
        </div>
        <div className="table">
          <div className="table-row header">
            <span>Date</span>
            <span>Status</span>
            <span>Check in</span>
            <span>Check out</span>
            <span>Notes</span>
          </div>
          {attendance.map((record) => (
            <div className="table-row" key={record.id}>
              <span>{record.date}</span>
              <span className={`pill ${record.status.toLowerCase()}`}>{record.status}</span>
              <span>{record.checkIn || '--'}</span>
              <span>{record.checkOut || '--'}</span>
              <span>{record.notes || '--'}</span>
            </div>
          ))}
          {!attendance.length && <div className="empty">No attendance submitted yet.</div>}
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h3>Leave requests</h3>
          <p>View status updates from staff.</p>
        </div>
        <div className="table">
          <div className="table-row header">
            <span>From</span>
            <span>To</span>
            <span>Reason</span>
            <span>Status</span>
          </div>
          {leaves.map((leave) => (
            <div className="table-row" key={leave.id}>
              <span>{leave.from}</span>
              <span>{leave.to}</span>
              <span>{leave.reason}</span>
              <span className={`pill ${leave.status.toLowerCase()}`}>{leave.status}</span>
            </div>
          ))}
          {!leaves.length && <div className="empty">No leave requests yet.</div>}
        </div>
      </section>
    </AppLayout>
  );
};

export default StudentDashboard;
