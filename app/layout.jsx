import './styles.css';

export const metadata = {
  title: '회원가입 | Next Membership',
  description: 'Next Membership 계정을 만드세요.',
};

export default function Layout({ children }) {
  return <html lang="ko"><body>{children}</body></html>;
}
