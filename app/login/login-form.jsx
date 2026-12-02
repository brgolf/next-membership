'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getSupabaseBrowserClient } from '../supabase-browser';

export default function LoginForm() {
  const client = useRef(null);
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    try {
      client.current = getSupabaseBrowserClient();
      if (!client.current) {
        setMessage('Supabase 환경 변수를 설정하면 로그인할 수 있습니다.');
        return;
      }
      const { data: { subscription } } = client.current.auth.onAuthStateChange((event, nextSession) => {
        setSession(nextSession);
        if (event === 'INITIAL_SESSION') setReady(true);
      });
      return () => subscription.unsubscribe();
    } catch {
      setMessage('Supabase 연결 설정을 확인해 주세요.');
    }
  }, []);

  async function signIn(event) {
    event.preventDefault();
    if (!ready || busy) return;
    const form = new FormData(event.currentTarget);
    setMessage('');
    setBusy(true);
    try {
      const { error } = await client.current.auth.signInWithPassword({
        email: String(form.get('email')).trim(),
        password: String(form.get('password')),
      });
      if (error) {
        setMessage(error.code === 'invalid_credentials'
          ? '이메일 또는 비밀번호가 올바르지 않습니다.'
          : '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      }
    } catch {
      setMessage('로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (busy) return;
    setMessage('');
    setBusy(true);
    try {
      const { error } = await client.current.auth.signOut({ scope: 'local' });
      if (error) setMessage('로그아웃 처리 중 문제가 발생했습니다.');
    } catch {
      setMessage('로그아웃 처리 중 문제가 발생했습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {session ? (
        <div className="notice">
          <h2 role="status">로그인 상태입니다</h2>
          <p className="login-email">{session.user.email}</p>
          <button type="button" onClick={signOut} disabled={busy}>로그아웃</button>
        </div>
      ) : (
        <>
          <p className="hint">가입한 이메일과 비밀번호를 입력해 주세요.</p>
          <form onSubmit={signIn} aria-busy={busy}>
            <fieldset disabled={!ready || busy}>
              <label>
                이메일
                <input name="email" type="email" autoComplete="username" placeholder="name@example.com" required />
              </label>
              <label>
                비밀번호
                <input name="password" type="password" autoComplete="current-password" required />
              </label>
              <button type="submit">{busy ? '로그인 중…' : '로그인'}</button>
            </fieldset>
          </form>
          <p className="account-link">계정이 없으신가요? <Link href="/">회원가입</Link></p>
        </>
      )}
      {message && <p className="error" role="alert">{message}</p>}
    </>
  );
}
