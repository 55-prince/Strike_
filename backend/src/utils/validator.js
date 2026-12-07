const validator = require('validator');

const validate = (data) => {
    const mandatoryField = ['firstName', 'emailId', 'password'];
    const isAllowed = mandatoryField.every((k) => Object.keys(data).includes(k));

    if (!isAllowed) {
        throw new Error('Some Field Missing');
    }

    if (!validator.isEmail(String(data.emailId || ''))) {
        throw new Error('Invalid Email');
    }

    if (!validator.isStrongPassword(String(data.password || ''))) {
        throw new Error('Weak Password: use at least 8 chars with uppercase, lowercase, number, and symbol');
    }
};

module.exports = validate;
