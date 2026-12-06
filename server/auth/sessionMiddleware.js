import session from 'express-session';

export function createSessionMiddleware({ sessionSecret, nodeEnv }) {
  return session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: nodeEnv === 'production',
      maxAge: 1000 * 60 * 60 * 24,
    },
  });
}
