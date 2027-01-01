// THE STORE SCREENSHOT STORYBOARD (docs/store-screenshots.md): one benefit headline and one short line per shot, in every
// listed language (a "|" in a headline or line marks where a line may break: Chinese has no spaces), and which Simulator screen (scripts/store/shots.ts) each shot shows. Every claim is true of the
// built app (store/en.md) and kept inside the risk brain: no competitor named, no "best" or "most secure", no
// "bank-level" or "military-grade", no legal outcome. No picture states a price or says anything is free (Apple guideline 2.3.7;
// scripts/store/price-words.mjs is the list): the price is in the description, and each store shows its own.
//   App Store: all 10 shots, iPhone 6.9" and iPad 13".   Google Play: the 8 in PLAY (no Face ID lock screen, no iOS
//   camera-roll line).
export const LANGS = ['en', 'es', 'zh', 'ko'];
export const SHOTS = [
  { n: '01', screen: 'home', head: {
      en: 'Your private vault for photos and papers.', es: 'Tu bóveda privada para fotos y papeles.',
      zh: '照片和文件的|私人保险库。', ko: '사진과 서류를 위한 나만의 비밀 금고.' },
    // Adding a photo makes a copy and backup to your own drive is optional: never "hidden camera roll", "only on your phone" or "no cloud".
    playHead: { en: 'A locked photo vault & a dated log.', es: 'Bóveda de fotos y registro con fechas.' },
    sub: { en: 'Locked, encrypted and kept on your phone.', es: 'Bajo llave, cifrada y guardada en tu teléfono.',
      zh: '上锁、加密，保存在你的手机上。', ko: '잠금, 암호화, 그리고 내 휴대폰에 보관.' },
    padSub: { en: 'Locked, encrypted and kept on your iPad.', es: 'Bajo llave, cifrada y guardada en tu iPad.',
      zh: '上锁、加密，保存在你的 iPad 上。', ko: '잠금, 암호화, 그리고 내 iPad에 보관.' },
    playSub: { en: 'Locked, encrypted offline. 12-word recovery phrase.', es: 'Bajo llave, cifrada. Frase de 12 palabras.',
      zh: '上锁、加密，保存在你的手机上。', ko: '잠금, 암호화, 그리고 내 휴대폰에 보관.' } },
  { n: '02', screen: 'private', head: {
      en: 'Your phone becomes the vault.', es: 'Tu teléfono se convierte en tu bóveda.',
      zh: '让你的手机|变成保险库。', ko: '내 휴대폰이 금고가 됩니다.' },
    padHead: { en: 'Your iPad becomes the vault.', es: 'Tu iPad se convierte en tu bóveda privada.',
      zh: '让你的 iPad|变成保险库。', ko: '내 iPad가 금고가 됩니다.' },
    // iPhone/iPad only: after a photo is saved the app offers "Remove from Photos" (src/strings.ts removeAsk/removeWhy);
    // only if that option is on, then Remove plus the device's own confirm, so the line says "choose", never "one tap". Android keeps the original (photoCopyAndroid): Play gets playSub.
    sub: { en: 'Save a photo, then choose to delete the original.', es: 'Guarda la foto y elige si borras el original.',
      zh: '保存照片后，可选择删除原图。', ko: '사진을 저장한 뒤, 원본을 삭제할지 선택하세요.' },
    playSub: { en: 'Kept on your phone, locked behind your own passcode.', es: 'Guardado en tu teléfono, con tu propio código.',
      zh: '存在你的手机上，用你自己的密码锁住。', ko: '내 휴대폰에 보관하고, 나만의 비밀번호로 잠급니다.' } },
  { n: '03', screen: 'divorce', head: {
      en: 'Every paper in its place.', es: 'Cada papel en su lugar.', zh: '每份文件，各归其位。', ko: '모든 서류를 제자리에.' },
    sub: { en: 'Folders and checklists for custody, renting, VA claims, IEPs and more.',
      es: 'Carpetas con listas para custodia, renta, reclamos del VA, IEP y más.',
      zh: '监护、租房、VA 索赔、IEP 等现成文件夹和清单。', ko: '양육권, 임대, VA 청구, IEP 등을 위한 폴더와 체크리스트.' } },
  // playDrop: Play's frames come from iPhone screens; the card sits this many px lower so the iPhone-only line stays off the picture.
  { n: '04', screen: 'detail', playDrop: 290, head: {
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
      en: 'Your passcode locks it. Face ID is optional.', es: 'Tu código la protege. Face ID es opcional.',
      zh: '用你的密码上锁，|Face ID 可选开启。', ko: '내 비밀번호로 잠금. |Face ID는 선택 사항.' },
    sub: { en: 'A 6-digit passcode only you know.', es: 'Un código de 6 dígitos que solo tú sabes.',
      zh: '只有你知道的6位密码。', ko: '나만 아는 6자리 비밀번호.' } },
  { n: '09', screen: 'backup', head: {
      en: 'Back up with 12 words.', es: 'Respalda con 12 palabras.', zh: '用 12 个单词|备份。', ko: '12개 단어로 백업하세요.' },
    // The recovery phrase is a 12-word BIP39 English phrase (src/core/crypto.ts, @scure/bip39): the wallet standard. No coin or brand named.
    sub: { en: 'The same recovery-phrase standard crypto wallets use. Encrypted, to your own drive.',
      es: 'El mismo estándar de frase de recuperación que usan las billeteras cripto. Cifrado, en tu propia nube.',
      zh: '与加密货币钱包相同的|助记词标准。|加密后存到你自己的云盘。', ko: '암호화폐 지갑과 같은 복구 문구 표준. 암호화해서 내 드라이브에 보관.' } },
  { n: '10', screen: 'settings', why: true, playDrop: 200, head: {
      en: 'No account. No sign-up.', es: 'Sin cuenta. Sin registro.', zh: '不用账号，|不用注册。', ko: '계정 없이, 가입 없이.' },
    bullets: {
      en: ['Your own passcode locks it', 'Backup to your own drive', 'Works offline', 'No ads, no analytics', 'One dated PDF when you need it', 'English · Español · 中文 · 한국어'],
      es: ['La cierra tu propio código', 'Copia de seguridad en tu propio Drive', 'Funciona sin internet', 'Sin anuncios ni analíticas', 'Un PDF con fechas cuando lo necesites', 'English · Español · 中文 · 한국어'],
      zh: ['用你自己的密码锁住', '备份到你自己的云盘', '离线也能用', '无广告，无数据分析', '需要时导出带日期的 PDF', 'English · Español · 中文 · 한국어'],
      ko: ['나만의 비밀번호로 잠금', '내 드라이브에 백업', '오프라인에서도 작동', '광고 없음, 분석 없음', '필요할 때 날짜가 담긴 PDF', 'English · Español · 中文 · 한국어'] } },
];
/** Google Play's 8: the App Store set without the Face ID lock screen and the camera shot. */
export const PLAY = ['01', '02', '03', '04', '06', '07', '09', '10'];
/** What one picture says and where its card sits: Play may differ from the App Store, never the reverse.
 *  An iPad picture (`pad`) never calls the device a phone. */
export const frame = (s, lang, play, pad) => ({
  head: (play && s.playHead?.[lang]) || (pad && s.padHead?.[lang]) || s.head[lang],
  sub: (play && s.playSub ? s.playSub : (pad && s.padSub) || s.sub)?.[lang],
  drop: (play && s.playDrop) || 0,
});
