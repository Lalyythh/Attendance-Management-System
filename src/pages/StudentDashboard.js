import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiDelete, apiGet, apiPatch, apiPost } from '../services/api';
import { validateLeaveForm, validateAttendanceTime } from '../services/validation';

const initialLeave = {
  from: new Date().toISOString().slice(0, 10),
  to: new Date().toISOString().slice(0, 10),
  reason: '',
  leaveType: 'OD'
};

const StudentDashboard = () => {
  const { currentUser, profile, refreshProfile, updateAccount } = useAuth();
  const [activeSection, setActiveSection] = useState('profile');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [leaveForm, setLeaveForm] = useState(initialLeave);
  const [editingLeaveId, setEditingLeaveId] = useState(null);
  const [error, setError] = useState('');
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    password: '',
    studentId: '',
    year: ''
  });
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [manualCheckInTime, setManualCheckInTime] = useState('09:00');
  const [manualCheckOutTime, setManualCheckOutTime] = useState('15:30');

  const sections = [
    { id: 'profile', label: 'Profile' },
    { id: 'log-attendance', label: 'Log attendance' },
    { id: 'attendance-history', label: 'Attendance history' },
    { id: 'leave-request', label: 'Request leave' },
    { id: 'leave-status', label: 'Leave status' }
  ];

  const getTodayDate = () => new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const present = attendance.filter((record) => record.status === 'Present').length;
    return { total: attendance.length, present };
  }, [attendance]);

  const attendanceSorted = useMemo(() => {
    return [...attendance].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [attendance]);

  const leavesSorted = useMemo(() => {
    return [...leaves].sort((a, b) => {
      const fromCompare = (b.from || '').localeCompare(a.from || '');
      if (fromCompare !== 0) return fromCompare;
      return (b.to || '').localeCompare(a.to || '');
    });
  }, [leaves]);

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

  useEffect(() => {
    if (!currentUser || !profile) return;
    setProfileForm({
      name: currentUser.name || '',
      email: currentUser.email || '',
      password: '',
      studentId: profile.studentId || '',
      year: profile.year || ''
    });
  }, [currentUser, profile]);

  const handleCheckIn = async () => {
    if (!profile) {
      setError('Unable to check in.');
      return;
    }
    try {
      setError('');
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
      await apiPost('/attendance', {
        date: getTodayDate(),
        studentId: profile.id,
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

  const handleCheckOut = async () => {
    if (!profile || !todayAttendance) {
      setError('Unable to check out.');
      return;
    }
    try {
      setError('');
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
      await apiPatch(`/attendance/${todayAttendance.id}`, {
        checkOut: currentTime
      });
      loadData();
    } catch (err) {
      setError('Unable to check out.');
    }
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
          setLeaveForm(initialLeave);
          loadData();
          return;
        }
        await apiPatch(`/leaves/${editingLeaveId}`, {
          ...leaveForm
        });
      } else {
        await apiPost('/leaves', {
          ...leaveForm,
          studentId: profile.id,
          status: 'Pending',
          reviewedBy: null
        });
      }
      setEditingLeaveId(null);
      setLeaveForm(initialLeave);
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
    setActiveSection('leave-request');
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
        setLeaveForm(initialLeave);
      }
      loadData();
    } catch (err) {
      setError('Unable to delete leave request.');
    }
  };

  const handleCancelLeaveEdit = () => {
    setEditingLeaveId(null);
    setLeaveForm(initialLeave);
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (!currentUser || !profile) return;
    if (
      !profileForm.name ||
      !profileForm.email ||
      !profileForm.studentId ||
      !profileForm.year
    ) {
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
      await apiPatch(`/students/${profile.id}`, {
        studentId: profileForm.studentId,
        year: profileForm.year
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
      studentId: profile.studentId || '',
      year: profile.year || ''
    });
    setIsEditingProfile(false);
  };

  if (!profile) {
    return (
      <AppLayout title="Student control" subtitle="Attendance and leave">
        <div className="banner error">
          Unable to load your profile. Please logout and login again.
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout 
      title="Student control" 
      subtitle="Attendance and leave" 
      sections={sections}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      onEditProfile={handleEditProfile}
    >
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

      <div>
          {activeSection === 'profile' && (
            <section className="panel">
              <div className="panel-header">
                <h3>Profile</h3>
                <p>Update your contact and student details.</p>
              </div>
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
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '600', color: '#7a6d61', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Student ID</label>
                  <input
                    type="text"
                    placeholder="Student ID"
                    value={profileForm.studentId}
                    onChange={(event) =>
                      setProfileForm((prev) => ({ ...prev, studentId: event.target.value }))
                    }
                    required
                    disabled={!isEditingProfile}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '600', color: '#7a6d61', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Year of Study</label>
                  <input
                    type="text"
                    placeholder="Year"
                    value={profileForm.year}
                    onChange={(event) =>
                      setProfileForm((prev) => ({ ...prev, year: event.target.value }))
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
            </section>
          )}

          {activeSection === 'log-attendance' && (
            <section className="panel">
              <div className="panel-header">
                <h3>Daily attendance</h3>
                <p>Check in and check out for today.</p>
              </div>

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

                {!todayAttendance ? (
                  <div>
                    <p style={{ color: '#333', marginBottom: '12px' }}>
                      Click the button below to log your check-in with current time.
                    </p>
                    <button
                      type="button"
                      className="primary"
                      onClick={handleCheckIn}
                      style={{ padding: '10px 20px' }}
                    >
                      ✓ Check In Now
                    </button>
                  </div>
                ) : !todayAttendance.checkOut ? (
                  <div>
                    <p style={{ color: '#333', marginBottom: '12px' }}>
                      <strong>Check in time:</strong> {todayAttendance.checkIn}
                    </p>
                    <p style={{ color: '#333', marginBottom: '12px' }}>
                      Click the button below to log your check-out with current time.
                    </p>
                    <button
                      type="button"
                      className="primary"
                      onClick={handleCheckOut}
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
                      <strong>Check in:</strong> {todayAttendance.checkIn}
                    </p>
                    <p style={{ color: '#333', marginBottom: '0' }}>
                      <strong>Check out:</strong> {todayAttendance.checkOut}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}

          {activeSection === 'attendance-history' && (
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
                </div>
                {attendanceSorted.map((record) => (
                  <div className="table-row" key={record.id}>
                    <span>{record.date}</span>
                    <span className={`pill ${record.status.toLowerCase()}`}>{record.status}</span>
                    <span>{record.checkIn || '--'}</span>
                    <span>{record.checkOut || '--'}</span>
                  </div>
                ))}
                {!attendance.length && <div className="empty">No attendance submitted yet.</div>}
              </div>
            </section>
          )}

          {activeSection === 'leave-request' && (
            <section className="panel">
              <div className="panel-header">
                <h3>Request leave</h3>
                <p>Send leave request to staff.</p>
              </div>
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
                  <button type="button" className="ghost" onClick={handleCancelLeaveEdit}>
                    Cancel
                  </button>
                )}
              </form>
            </section>
          )}

          {activeSection === 'leave-status' && (
            <section className="panel">
              <div className="panel-header">
                <h3>Leave requests</h3>
                <p>View status updates from staff.</p>
              </div>
              <div className="table">
                <div className="table-row header">
                  <span>From</span>
                  <span>To</span>
                  <span>Type</span>
                  <span>Reason</span>
                  <span>Status</span>
                  <span>Actions</span>
                </div>
                {leavesSorted.map((leave) => (
                  <div className="table-row" key={leave.id}>
                    <span>{leave.from}</span>
                    <span>{leave.to}</span>
                    <span>{leave.leaveType || '--'}</span>
                    <span>{leave.reason}</span>
                    <span className={`pill ${leave.status.toLowerCase()}`}>{leave.status}</span>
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
                {!leaves.length && <div className="empty">No leave requests yet.</div>}
              </div>
            </section>
          )}
      </div>
    </AppLayout>
  );
};

export default StudentDashboard;
