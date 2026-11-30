# 모두의 하이킹 (Modu Hiking)

GPX 경로와 사진을 올려 지도에서 다시 따라가고, 짧은 스토리 MP4로 내보내는 Expo 앱입니다.

## 실행

```bash
cd pathframe
npm install
npm run web      # 브라우저
npm run android  # Android (Expo Go / 에뮬레이터)
```

## 흐름

1. 랜딩 → **코스 만들기** 또는 **코스 둘러보기**
2. GPX + 사진(또는 샘플) 가져오기
3. 지도 미리보기 / 재생
4. **MP4 내보내기** (웹: Canvas+VideoEncoder, Android: WebView 인코더 브리지)

## 검증

```bash
node scripts/smoke-core.mjs
npx tsc --noEmit
npx expo export --platform web --output-dir dist-web
```
