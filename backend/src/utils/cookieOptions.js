const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const getCookieOptions = (req) => {
    const isHttps = Boolean(
        req?.secure ||
        req?.headers?.['x-forwarded-proto'] === 'https' ||
        (process.env.NODE_ENV === 'production' && !String(req?.headers?.origin || '').includes('localhost'))
    );

    return {
        httpOnly: true,
        secure: isHttps,
        sameSite: isHttps ? 'none' : 'lax',
        path: '/',
        maxAge: SEVEN_DAYS_MS
    };
};

module.exports = getCookieOptions;
