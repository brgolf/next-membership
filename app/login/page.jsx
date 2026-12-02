import LoginForm from './login-form';

export const metadata = {
  title: '로그인 | Next Membership',
  description: '가입한 이메일과 비밀번호로 로그인하세요.',
};

export default function LoginPage() {
  return (
    <main className="page">
      <section className="card" aria-labelledby="login-title">
        <div className="brand">Next Membership</div>
        <h1 id="login-title">로그인</h1>
        <LoginForm />
      </section>
    </main>
  );
}
