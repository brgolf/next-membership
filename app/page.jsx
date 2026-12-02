'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getSupabaseBrowserClient } from './supabase-browser';

const fields = [
  { name: 'username', label: '아이디', placeholder: '사용할 아이디', autoComplete: 'username' },
  { name: 'full_name', label: '이름', placeholder: '홍길동', autoComplete: 'name' },
  { name: 'phone', label: '연락처', placeholder: '010-1234-5678', type: 'tel', autoComplete: 'tel' },
  { name: 'email', label: '이메일', placeholder: 'name@example.com', type: 'email', autoComplete: 'email' },
  { name: 'address', label: '주소', placeholder: '도로명 주소와 상세 주소', autoComplete: 'street-address' },
];

async function saveProfile(client, user, profile) {
  const { data: existing, error: readError } = await client.from('members')
    .select('id').eq('id', user.id).maybeSingle();
  if (readError) throw readError;
  if (existing) return;

  const { error } = await client.from('members').insert({ ...profile, email: user.email });
  if (!error) return;
  if (error.code === '23505') {
    const { data } = await client.from('members').select('id').eq('id', user.id).maybeSingle();
    if (data) return;
    throw new Error('이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.');
  }
  throw new Error('회원 정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
}

export default function SignupPage() {
  const client = useRef(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({});
  const [phase, setPhase] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        client.current = getSupabaseBrowserClient();
        if (!client.current) {
          setPhase('disabled');
          setMessage('Supabase 환경 변수를 설정하면 회원가입을 사용할 수 있습니다.');
          return;
        }
        const callbackError = new URLSearchParams(window.location.hash.slice(1)).get('error');
        const { data, error } = await client.current.auth.getSession();
        if (!active) return;
        if (callbackError || error) {
          setMessage('이메일 확인 링크를 처리하지 못했습니다. 확인 메일에서 최신 링크를 열어 주세요.');
        }
        const account = data?.session?.user;
        if (!account?.user_metadata?.membership_profile) {
          setPhase('form');
          return;
        }
        const details = account.user_metadata.membership_profile;
        setUser(account);
        setProfile({ ...details, email: account.email });
        try {
          await saveProfile(client.current, account, details);
          if (active) setPhase('complete');
        } catch (saveError) {
          if (active) {
            setMessage(saveError.message);
            setPhase('form');
          }
        }
      } catch {
        if (active) {
          setPhase('disabled');
          setMessage('Supabase 연결 설정을 확인해 주세요.');
        }
      }
    }

    initialize();
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (phase !== 'form') return;
    const form = new FormData(event.currentTarget);
    const details = Object.fromEntries(fields.filter(({ name }) => name !== 'email')
      .map(({ name }) => [name, String(form.get(name)).trim()]));
    const email = user?.email ?? String(form.get('email')).trim();
    const password = String(form.get('password') ?? '');

    if (Object.values(details).some(value => !value)) {
      setMessage('모든 항목을 입력해 주세요.');
      return;
    }
    if (!user && password !== form.get('password_confirmation')) {
      setMessage('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setMessage('');
    setPhase('saving');

    try {
      let account = user;
      if (!account) {
        const { data, error } = await client.current.auth.signUp({
          email,
          password,
          options: {
            data: { membership_profile: details },
            emailRedirectTo: new URL('/', window.location.origin).href,
          },
        });
        if (error) {
          throw new Error('가입 요청을 처리하지 못했습니다. 이메일과 비밀번호를 확인하고 다시 시도해 주세요.');
        }
        if (!data.session) {
          setPhase('email');
          return;
        }
        account = data.session.user;
        setUser(account);
      }

      await saveProfile(client.current, account, details);
      setPhase('complete');
    } catch (error) {
      setMessage(error.message || '잠시 후 다시 시도해 주세요.');
      setPhase('form');
    }
  }

  return (
    <main className="page">
      <section className="card" aria-labelledby="title">
        <div className="brand">Next Membership</div>
        <h1 id="title">회원가입</h1>
        {phase === 'email' || phase === 'complete' ? (
          <div className="notice" role="status">
            <h2>{phase === 'email' ? '이메일을 확인해 주세요' : '회원가입이 완료됐어요'}</h2>
            <p>{phase === 'email' ? '받은 편지함에서 확인 링크를 열면 회원 정보가 저장됩니다.' : '회원 정보가 저장되었습니다.'}</p>
            {phase === 'email' && <button type="button" onClick={() => setPhase('form')}>가입 양식으로 돌아가기</button>}
            {phase === 'complete' && <Link className="action-link" href="/login">로그인 페이지로 이동</Link>}
          </div>
        ) : (
          <form onSubmit={submit} aria-busy={phase === 'saving'}>
            <p className="hint">{user ? '회원 정보를 확인하고 저장해 주세요.' : '계정을 만들려면 모든 항목을 입력해 주세요.'}</p>
            <fieldset disabled={phase !== 'form'}>
              {fields.map(({ name, label, placeholder, autoComplete, type = 'text' }) => (
                <label key={name}>
                  {label}
                  <input name={name} type={type} autoComplete={autoComplete} placeholder={placeholder}
                    value={profile[name] ?? ''} onChange={event => setProfile(previous => ({ ...previous, [name]: event.target.value }))}
                    readOnly={name === 'email' && Boolean(user)} maxLength={name === 'address' ? 300 : name === 'email' ? 254 : 80} required />
                </label>
              ))}
              {!user && ['password', 'password_confirmation'].map((name, index) => (
                <label key={name}>
                  {index ? '비밀번호 확인' : '비밀번호'}
                  <input name={name} type="password" autoComplete="new-password" minLength={8}
                    placeholder={index ? '비밀번호 다시 입력' : '8자 이상'} required />
                </label>
              ))}
              <button type="submit">{phase === 'saving' ? '처리 중…' : user ? '회원 정보 저장' : '가입하기'}</button>
            </fieldset>
            {message && <p className="error" role="alert">{message}</p>}
            <p className="account-link">이미 가입하셨나요? <Link href="/login">로그인</Link></p>
          </form>
        )}
      </section>
    </main>
  );
}
