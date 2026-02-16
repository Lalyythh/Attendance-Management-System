// Validation utility functions for the application

export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password) => {
  if (!password || password.trim().length === 0) {
    return { valid: false, error: 'Password is required' };
  }
  if (password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters' };
  }
  return { valid: true };
};

export const validateName = (name) => {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: 'Name is required' };
  }
  if (trimmed.length < 2) {
    return { valid: false, error: 'Name must be at least 2 characters' };
  }
  if (!/^[a-zA-Z\s'-]+$/.test(trimmed)) {
    return { valid: false, error: 'Name can only contain letters, spaces, hyphens, and apostrophes' };
  }
  return { valid: true };
};

export const validateStudentId = (studentId) => {
  const trimmed = studentId.trim();
  if (!trimmed) {
    return { valid: false, error: 'Student ID is required' };
  }
  if (trimmed.length < 2) {
    return { valid: false, error: 'Student ID must be at least 2 characters' };
  }
  return { valid: true };
};

export const validateYear = (year) => {
  const trimmed = year.trim();
  if (!trimmed) {
    return { valid: false, error: 'Year is required' };
  }
  if (!/^\d{1}$|^(1st|2nd|3rd|4th)$|^[A-D]$/i.test(trimmed)) {
    return { valid: false, error: 'Enter a valid year (1-4, 1st-4th, or A-D)' };
  }
  return { valid: true };
};

export const validateTitle = (title) => {
  const trimmed = title.trim();
  if (!trimmed) {
    return { valid: false, error: 'Title is required' };
  }
  if (trimmed.length < 2) {
    return { valid: false, error: 'Title must be at least 2 characters' };
  }
  return { valid: true };
};

export const validateLeaveForm = (leaveForm) => {
  if (!leaveForm.leaveType || leaveForm.leaveType.trim().length === 0) {
    return { valid: false, error: 'Please select a leave type' };
  }
  
  const reason = leaveForm.reason.trim();
  if (!reason) {
    return { valid: false, error: 'Please provide a reason for leave' };
  }
  if (reason.length < 5) {
    return { valid: false, error: 'Reason must be at least 5 characters' };
  }
  
  if (!leaveForm.from || !leaveForm.to) {
    return { valid: false, error: 'Both start and end dates are required' };
  }
  
  if (leaveForm.to < leaveForm.from) {
    return { valid: false, error: 'End date must be same as or after start date' };
  }
  
  const today = new Date().toISOString().slice(0, 10);
  if (leaveForm.from < today) {
    return { valid: false, error: 'Leave start date cannot be in the past' };
  }
  
  return { valid: true };
};

export const validateAttendanceTime = (checkInTime, checkOutTime) => {
  if (!checkInTime || !checkOutTime) {
    return { valid: false, error: 'Both check-in and check-out times are required' };
  }
  
  if (checkInTime >= checkOutTime) {
    return { valid: false, error: 'Check-out time must be after check-in time' };
  }
  
  return { valid: true };
};

export const validateDateRange = (from, to) => {
  if (!from || !to) {
    return { valid: false, error: 'Both dates are required' };
  }
  
  if (to < from) {
    return { valid: false, error: 'End date must be same as or after start date' };
  }
  
  return { valid: true };
};

export const sanitizeInput = (input) => {
  return input.trim().replace(/\s+/g, ' ');
};

export const getFieldError = (fieldName, value, context = null) => {
  switch (fieldName) {
    case 'email':
      if (!value) return 'Email is required';
      if (!validateEmail(value)) return 'Please enter a valid email address';
      return null;
    
    case 'password':
      const passwordCheck = validatePassword(value);
      return passwordCheck.valid ? null : passwordCheck.error;
    
    case 'name':
      const nameCheck = validateName(value);
      return nameCheck.valid ? null : nameCheck.error;
    
    case 'studentId':
      const studentIdCheck = validateStudentId(value);
      return studentIdCheck.valid ? null : studentIdCheck.error;
    
    case 'year':
      const yearCheck = validateYear(value);
      return yearCheck.valid ? null : yearCheck.error;
    
    case 'title':
      const titleCheck = validateTitle(value);
      return titleCheck.valid ? null : titleCheck.error;
    
    default:
      return null;
  }
};
