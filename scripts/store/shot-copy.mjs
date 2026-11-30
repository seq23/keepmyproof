// THE STORE SCREENSHOT STORYBOARD (docs/store-screenshots.md): one benefit headline and one short line per shot, in every
// listed language (a "|" in a headline marks where a line may break: Chinese has no spaces), and which Simulator screen (scripts/store/shots.ts) each shot shows. Every claim is true of the
// built app (store/en.md) and kept inside the risk brain: no competitor named, no "best" or "most secure", no
// "bank-level" or "military-grade", no legal outcome. The price is written "US$39.99" because other storefronts set
// their own price.
//   App Store: all 10 shots, iPhone 6.9" and iPad 13".   Google Play: the 8 in PLAY (no Face ID lock screen, no iOS
//   camera-roll line).
export const LANGS = ['en', 'es', 'zh', 'ko'];
export const SHOTS = [
  { n: '01', screen: 'home', head: {
      en: 'Your private vault for photos and papers.', es: 'Tu bóveda privada para fotos y papeles.',
      zh: '照片和文件的|私人保险库。', ko: '사진과 서류를 위한 나만의 비밀 금고.' },
    sub: { en: 'Locked, encrypted and kept on your phone.', es: 'Bajo llave, cifrada y guardada en tu teléfono.',
      zh: '上锁、加密，只存在你的手机上。', ko: '잠금, 암호화, 그리고 내 휴대폰에만 보관.' } },
  { n: '02', screen: 'private', head: {
      en: 'Hide private photos and screenshots.', es: 'Esconde fotos y capturas privadas.',
      zh: '隐藏私密照片和截图。', ko: '개인 사진과 캡처를 숨기세요.' },
    sub: { en: 'Move them out of your camera roll.', es: 'Sácalas de tu carrete de fotos.',
      zh: '把它们移出系统相册。', ko: '사진 앱에서 꺼내 따로 보관하세요.' },
    playSub: { en: 'Locked behind your own passcode.', es: 'Protegidas con tu propio código.',
      zh: '用你自己的密码锁住。', ko: '나만의 비밀번호로 잠급니다.' } },
  { n: '03', screen: 'divorce', head: {
      en: 'Every paper in its place.', es: 'Cada papel en su lugar.', zh: '每份文件，各归其位。', ko: '모든 서류를 제자리에.' },
    sub: { en: 'Folders and checklists for custody, renting, VA claims, IEPs and more.',
      es: 'Carpetas con listas para custodia, renta, reclamos del VA, IEP y más.',
      zh: '监护、租房、VA 索赔、IEP 等现成文件夹和清单。', ko: '양육권, 임대, VA 청구, IEP 등을 위한 폴더와 체크리스트.' } },
  { n: '04', screen: 'detail', head: {
      en: 'The day it happened, next to the day you saved it.', es: 'El día en que pasó, junto al día en que lo guardaste.',
      zh: '发生日期与保存日期，|并排记录。', ko: '일이 있었던 날과 저장한 날을 나란히.' },
    sub: { en: 'Your dates and notes, with every change kept.', es: 'Tus fechas y notas, con cada cambio guardado.',
      zh: '你的日期和备注，每次修改都留有记录。', ko: '내 날짜와 메모, 모든 변경 기록까지.' } },
  { n: '05', screen: 'add', head: {
      en: 'Snap it straight into the vault.', es: 'De la cámara directo a la bóveda.', zh: '拍下来，|直接存进保险库。', ko: '찍자마자 바로 금고로.' },
    sub: { en: 'Take a photo, pick a file or write a note.', es: 'Toma una foto, elige un archivo o escribe una nota.',
      zh: '拍照、选文件或写备注。', ko: '사진 촬영, 파일 선택, 메모 작성까지.' } },
  { n: '06', screen: 'search', head: {
      en: 'Find any paper in seconds.', es: 'Encuentra cualquier papel en segundos.', zh: '几秒钟找到任何文件。', ko: '어떤 서류든 몇 초 만에.' },
    sub: { en: 'Search every folder at once.', es: 'Busca en todas tus carpetas a la vez.', zh: '一次搜索所有文件夹。', ko: '모든 폴더를 한 번에 검색하세요.' } },
  { n: '07', screen: 'pdf', head: {
      en: 'One dated PDF, ready to share.', es: 'Un PDF con fechas, listo para compartir.', zh: '一份带日期的 PDF，|随时分享。', ko: '날짜가 담긴 PDF, 바로 공유.' },
    sub: { en: 'Choose what goes in. Send it to whoever needs it.', es: 'Elige qué incluir y envíalo a quien lo necesite.',
      zh: '选好内容，发给需要的人。', ko: '넣을 항목을 고르고 필요한 사람에게 보내세요.' } },
  { n: '08', screen: 'lock', head: {
      en: 'Locked with Face ID and your own passcode.', es: 'Protegida con Face ID y tu propio código.',
      zh: '用 Face ID |和你自己的密码上锁。', ko: 'Face ID와 나만의 비밀번호로 잠금.' },
    sub: { en: 'A 6-digit passcode only you know.', es: 'Un código de 6 dígitos que solo tú sabes.',
      zh: '只有你知道的6位密码。', ko: '나만 아는 6자리 비밀번호.' } },
  { n: '09', screen: 'backup', head: {
      en: 'Back up on your own terms.', es: 'Respaldos a tu manera.', zh: '备份，由你做主。', ko: '백업은 내 방식대로.' },
    sub: { en: 'An encrypted copy to your own drive, restored with your 12 words.',
      es: 'Una copia cifrada en tu propia nube, que recuperas con tus 12 palabras.',
      zh: '加密副本存到你自己的云盘，用 12 个单词恢复。', ko: '암호화된 사본을 내 드라이브에, 12개 단어로 복원.' } },
  { n: '10', screen: 'settings', why: true, head: {
      en: 'Pay once. No subscription.', es: 'Pagas una vez. Sin suscripción.', zh: '一次付费，没有订阅。', ko: '한 번 결제, 구독 없음.' },
    bullets: {
      en: ['Free for your first 25 items', 'Plus is US$39.99, once', 'No account, no sign-up', 'No ads, no analytics', 'Works offline', 'English · Español · 中文 · 한국어'],
      es: ['Gratis para tus primeros 25 elementos', 'Plus cuesta US$39.99, una sola vez', 'Sin cuenta ni registro', 'Sin anuncios ni analíticas', 'Funciona sin internet', 'English · Español · 中文 · 한국어'],
      zh: ['前 25 项免费', 'Plus 一次性 US$39.99', '无需账号，无需注册', '无广告，无数据分析', '离线也能用', 'English · Español · 中文 · 한국어'],
      ko: ['처음 25개 항목은 무료', 'Plus는 US$39.99, 한 번만 결제', '계정도 가입도 필요 없음', '광고 없음, 분석 없음', '오프라인에서도 작동', 'English · Español · 中文 · 한국어'] } },
];
/** Google Play's 8: the App Store set without the Face ID lock screen and the camera shot. */
export const PLAY = ['01', '02', '03', '04', '06', '07', '09', '10'];
