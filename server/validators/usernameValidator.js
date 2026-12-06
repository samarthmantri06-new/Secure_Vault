const USERNAME_RE = /^[a-zA-Z0-9_]{3,32}$/;

export function isValidUsername(username) {
  return typeof username === 'string' && USERNAME_RE.test(username.trim());
}
