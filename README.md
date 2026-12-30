# 우리 반 스케치북

사진을 폴라로이드처럼 붙이고 글을 써서 페이지를 만들고, 스프링 스케치북처럼 위로 넘기며 보여 주는 웹앱입니다.

## 기능
- 사진 넣기(끌어다 놓기 포함), 글 넣기, 사진 안 확대·이동, 여러 개 선택·복사·붙여넣기
- 짧은 영상 넣기(60초·80MB 이하): 페이지에서 소리 없이 반복 재생, MP4 내보내기와 QR 공유에도 포함, QR 화면에서 누르면 소리와 함께 크게 재생
- 페이지 순서 끌어서 바꾸기, 페이지 사이에 추가, 휴지통으로 삭제
- `Ctrl+Z` 되돌리기 / `Ctrl+Y` 다시 하기
- 전체화면 넘기기, 자동 넘기기, MP4 영상 내려받기
- 백업 파일 내려받기·복구

## 데이터
사진과 페이지는 서버로 올라가지 않고 사용하는 브라우저(IndexedDB)에만 저장됩니다.
이 저장소에는 학생 사진이나 백업 파일을 올리지 마세요.

## 파일
- `index.html` — 앱 전체
- `oda.html` — KOICA ODA 단어 카드 30개 (단어 목록은 파일 안 `G` 배열)
- `toeic.html` — 토익 Part 5 유형별 연습 문장 카드 100개 (직접 지은 문장, 목록은 파일 안 `G` 배열)
- `toeic-daily.json` — 매일 더해지는 토익 문장 10개씩. 뒤에만 덧붙이고 `python3 tools/check_toeic.py`로 검사. `toeic.html?today`로 열면 최신 묶음이 나옴
- `bg.jpg`, `rings.png` — 스케치북 배경과 스프링 그림 (`oda.html`도 `rings.png`를 함께 사용)
- `api/share.js` — 잠긴 공유 데이터를 Vercel Blob에 저장·조회·삭제하는 함수
- `qrcode.js` — [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (MIT)
- `mp4-muxer.js` — [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) 5.2.2 (MIT)

## 참고
백업 파일 내려받기와 영상 내려받기는 claude.ai 아티팩트의 `downloads` 기능을 사용하므로, 다른 곳에 올리면 그 버튼은 나타나지 않습니다.

## QR 공유 (비밀번호 잠금)
- 각자의 스케치북은 그 사람 브라우저(IndexedDB)에만 저장돼서, 같은 사이트에 들어와도 서로 보이지 않습니다.
- **QR로 공유하기**를 누르면 스케치북 전체를 브라우저 안에서 비밀번호로 잠근 뒤(PBKDF2 + AES-GCM) 올립니다. 서버에는 잠긴 데이터만 저장되고, 비밀번호와 원본 사진은 서버로 가지 않습니다.
- QR을 찍으면 휴대폰용 보기 화면이 열리고, 비밀번호를 넣어야 볼 수 있습니다.
- Vercel에서 쓰려면 프로젝트에 **Vercel Blob** 저장소를 연결해야 합니다 (Storage → Create → Blob → 이 프로젝트에 Connect). 연결하면 `BLOB_STORE_ID`(OIDC 방식) 또는 `BLOB_READ_WRITE_TOKEN`이 자동으로 들어가고, `api/share.js`가 어느 쪽이든 사용합니다. 별도 비밀 환경변수는 필요 없습니다.
