const sanitizeInput = (value) => {
    if (typeof value !== 'string') return '';
    return value.trim().toLowerCase();
};

// for names, titles and comments we only trim (we keep capital letters)
const cleanText = (value) => {
    if (typeof value !== 'string') return '';
    return value.trim();
};

const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email);
};

const isStrongPassword = (password) => {
    if (typeof password !== 'string') return false;

    const passRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    return passRegex.test(password);
};

const validateRequired = (fields, requiredKeys) => {
    for (const key of requiredKeys) {
        if (typeof fields[key] !== 'string' ||
            !fields[key].trim()) {
            return `${key} is required`;
        }
    }
    return null;
};

const validateEmail = (email) => {
    if (!email) return 'Email is required';
    if (!isValidEmail(email)) return 'Invalid email format';
    return null;
};

const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (!isStrongPassword(password)) {
        return 'Password must have 8+ chars, upper, lower, number, and special char';
    }
    return null;
};

// check that an id is a whole number bigger than 0
const isValidId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0;
};

// check that a date looks like 2026-12-31
const isValidDate = (value) => {
    if (typeof value !== 'string') return false;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(value)) return false;
    return !isNaN(new Date(value).getTime());
};

module.exports = {
    sanitizeInput,
    cleanText,
    isValidEmail,
    isStrongPassword,
    validateRequired,
    validateEmail,
    validatePassword,
    isValidId,
    isValidDate
};
