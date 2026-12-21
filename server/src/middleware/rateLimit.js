import rateLimit from 'express-rate-limit';

const make = (opts) => rateLimit({
  standardHeaders: 'draft-7',   // sends RateLimit-* and Retry-After headers
  legacyHeaders: false,
  skip: () => process.env.RATE_LIMIT_OFF === 'true',
  handler: (req, res) => res.status(429).json({ error: opts.message }),
  ...opts,
});

// Everything under /api, per IP. Generous: normal use never gets near it.
export const apiLimiter = make({ windowMs: 15 * 60 * 1000, limit: 600, message: 'Too many requests. Please wait a few minutes and try again.' });

// Password / OTP guessing: only FAILED attempts count, so real users who log in fine are never blocked.
export const loginLimiter = make({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, message: 'Too many failed attempts. Please wait 15 minutes and try again.' });

// Sending OTP emails costs money and can be abused to spam someone's inbox.
export const otpLimiter = make({ windowMs: 60 * 60 * 1000, limit: 10, message: 'Too many code requests. Please try again in an hour.' });
