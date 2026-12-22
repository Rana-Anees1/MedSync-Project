import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore, setUnauthorizedHandler } from '../services/api';

/** Real authentication: JWT stored in localStorage, current user loaded from /api/users/me. */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(tokenStore.get()));
  const [sessionMessage, setSessionMessage] = useState('');

  const logout = useCallback((message = '') => {
    tokenStore.clear();
    setUser(null);
    setSessionMessage(message);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => logout('Your session has expired. Please sign in again.'));
    if (!tokenStore.get()) return;
    api.get('/users/me').then((d) => setUser(d.user)).catch(() => logout()).finally(() => setChecking(false));
  }, [logout]);

  const signedIn = useCallback((d) => {
    if (d.token) { tokenStore.set(d.token); setSessionMessage(''); setUser(d.user); }
    return d;
  }, []);

  /** Step 1: e-mail or CNIC + password. Returns { otp } when a one-time code was sent, or { user }. */
  const login = useCallback(async (identifier, password) => {
    // 'email' is also sent so that older backends (before the CNIC/OTP update) still accept the request
    const d = await api.post('/auth/login', { identifier, email: identifier, password }, { auth: false });
    if (d.otpRequired) return { otp: d };
    return { user: signedIn(d).user };
  }, [signedIn]);

  /** Returns { otp } when a code was sent; otherwise the server reply ({ token, user } or { pending }). */
  const register = useCallback(async (payload) => {
    const d = await api.post('/auth/register', payload, { auth: false });
    if (d.otpRequired) return { otp: d };
    return signedIn(d);
  }, [signedIn]);

  /** Step 2: the 6-digit code. Resolves to { token, user } or { pending, message } for staff awaiting approval. */
  const verifyOtp = useCallback(async (challengeId, code) => signedIn(await api.post('/auth/verify-otp', { challengeId, code }, { auth: false })), [signedIn]);
  const resendOtp = useCallback((challengeId) => api.post('/auth/resend-otp', { challengeId }, { auth: false }), []);

  /** Save the signed-in user's own name, title, mobile number and photo. */
  const updateProfile = useCallback(async (data) => {
    const d = await api.patch('/users/me', data);
    setUser(d.user);
    return d.user;
  }, []);

  const value = useMemo(() => ({ user, checking, login, register, verifyOtp, resendOtp, updateProfile, logout: () => logout(), sessionMessage }), [user, checking, login, register, verifyOtp, resendOtp, updateProfile, logout, sessionMessage]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
