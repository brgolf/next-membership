# next-membership

Next.js와 Supabase Auth를 사용하는 한국어 회원가입 폼입니다.

1. Supabase SQL Editor에서 앞서 작성한 `public.members` 테이블 및 RLS 쿼리를 실행합니다.
2. `.env.example`을 `.env.local`로 복사한 뒤 Supabase 프로젝트 URL과 Publishable key를 입력합니다.
3. Supabase의 Authentication → URL Configuration → Redirect URLs에 `http://localhost:3000/`과 배포 주소의 루트 URL을 추가합니다.
4. 프로젝트 폴더에서 `npm install`과 `npm run dev`를 차례로 실행하고 http://localhost:3000/ 을 엽니다.

가입과 로그인은 이메일을 기준으로 동작합니다. 확인 메일을 사용하는 경우 기본 확인 템플릿의 확인 링크로 앱에 돌아왔을 때 프로필을 저장합니다. 아이디가 중복되면 확인 후 다른 아이디를 입력해 저장할 수 있습니다.

로그인 페이지는 `/login`입니다. 가입한 이메일과 비밀번호로 로그인할 수 있으며, 로그인 상태에서 현재 브라우저 세션을 로그아웃할 수 있습니다.
