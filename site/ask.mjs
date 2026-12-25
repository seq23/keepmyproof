// The one ask for the app, on every page wanted in search (her ask 25 Dec 2026): right after the page's direct
// answer and again at the end. One line that fits the page's subject, the store button, the price and the phones.
import { SITE, PAGES } from './config.mjs';
import { storeLine } from './lib/stores.mjs';

/** A template writes one of these where the ask belongs when the default place (after the answer, end of page) is not it. */
export const ASK_HERE = '<!--ask-->';
export const ASK_END = '<!--ask-end-->';

// No sales ask on these, by path. Legal, policy and contact pages; pages a person in danger reads.
const FIXED = ['terms', 'privacy', 'support', 'disclaimer', 'about'];
export const NO_ASK = [
  [(path) => PAGES.some((p) => FIXED.includes(p.id) && Object.values(p).includes(path)), 'legal, policy, contact or who-we-are page'],
  [(path) => /^\/(zh\/|ko\/)?divorce\/protective-orders\//.test(path) || path.startsWith('/es/divorcio/ordenes-de-proteccion-por-violencia-domestica/'), 'abuse help page'],
];
export const noAsk = (path) => NO_ASK.find(([is]) => is(path))?.[1] ?? null;

// Which subject each of our own pages is about, by its address. A page missing here gets the general line,
// and tests/ask.test.ts goes red for every page that is not an engine question page.
const BY_TOPIC = {
  papers: ['', 'checklists', 'listas', 'facts', 'datos', 'private-document-vault', 'boveda-privada-de-documentos', 'amazon', 'compare', 'alternatives', 'alternativas', 'tools', 'herramientas', 'guides', 'guias', 'questions', 'preguntas', 'timestamp-it', 'photos-to-dated-pdf', 'fotos-a-pdf-con-fecha'],
  divorce: ['divorce', 'divorcio', 'how-to-prepare-for-divorce', 'como-prepararse-para-el-divorcio', 'divorce-document-checklist', 'lista-documentos-divorcio',
    'can-you-get-a-consent-order-before-divorce', 'does-it-matter-who-asks-for-a-divorce-first', 'how-to-get-a-certified-copy-of-my-divorce-decree', 'how-to-prepare-divorce-documents-yourself',
    'how-to-prepare-for-divorce-in-florida', 'how-to-prepare-for-divorce-in-massachusetts', 'how-to-prepare-for-divorce-in-missouri', 'how-to-prepare-for-divorce-in-texas', 'how-to-prepare-for-divorce-in-virginia',
    'what-are-discovery-documents-in-a-divorce', 'what-documentation-is-needed-for-a-divorce', 'what-to-do-before-asking-for-a-divorce'],
  custody: ['custody-log', 'registro-de-custodia', 'co-parenting', 'crianza', 'keep-custody-screenshots-private', 'capturas-de-custodia-privadas', 'ourfamilywizard', 'ourfamilywizard-promo-code', 'appclose', 'talkingparents',
    'co-parenting-log-printable', 'registro-de-crianza-imprimible'],
  workplace: ['workplace', 'trabajo', 'workplace-evidence', 'pruebas-del-trabajo', 'discrimination-filing-deadline-calculator', 'workplace-incident-log-printable', 'calculadora-plazo-discriminacion', 'registro-de-incidentes-imprimible',
    'app-to-document-a-hostile-work-environment-for-hr', 'how-can-you-prove-a-hostile-work-environment', 'how-to-write-a-workplace-harassment-complaint-letter', 'do-screenshots-count-as-evidence', 'las-capturas-cuentan-como-prueba'],
  hours: ['can-a-16-year-old-work-night-shifts', 'georgia-labor-laws-for-minors', 'hour-restrictions-for-17-year-olds', 'how-late-can-a-minor-work-on-a-school-night', 'how-many-days-a-week-can-a-minor-work',
    'how-many-hours-can-a-minor-work-during-the-summer', 'how-many-hours-can-a-part-time-17-year-old-work', 'how-many-hours-is-a-teen-allowed-to-work-per-week', 'maximum-hours-allowed-to-work-in-a-week-under-18', 'salario-minimo-en-carolina-del-norte'],
  va: ['va', 'va-claim-papers', 'papeles-reclamo-va', 'va-intent-to-file-date-calculator', 'calculadora-intencion-de-reclamar-va', 'maryland-department-of-veterans-affairs', 'michigan-disabled-veteran-property-tax-exemption', 'nashville-va-regional-office', 'new-orleans-va-regional-office'],
  executor: ['executor', 'albacea', 'executor-checklist', 'lista-del-albacea', 'creditor-claim-period-calculator', 'executor-task-list-printable', 'calculadora-plazo-acreedores', 'lista-de-tareas-del-albacea-imprimible',
    'certified-copy-of-death-certificate', 'how-do-i-get-my-moms-death-certificate', 'how-much-does-a-death-certificate-cost', 'what-to-do-when-a-parent-dies', 'que-hacer-cuando-muere-un-padre'],
  iep: ['iep', 'iep-binder', 'carpeta-iep', 'iep-meeting-checklist', 'lista-para-la-reunion-del-iep', 'iep-evaluation-due-date-calculator', 'iep-meeting-notes-printable', 'calculadora-evaluacion-iep', 'notas-de-reunion-iep-imprimible',
    'parent-training-and-information-centers', 'what-is-an-iep', 'que-es-un-iep'],
  tenant: ['tenant', 'inquilinos', 'tenant-move-in-move-out-checklist', 'lista-inquilino-entrada-salida'],
  home: ['home-inventory', 'inventario-del-hogar'],
  photos: ['vault', 'boveda', 'private-photo-vault-app', 'app-boveda-privada-de-fotos', 'hide-photos-on-iphone', 'ocultar-fotos-en-iphone', 'hide-photos-on-android', 'ocultar-fotos-en-android', 'secret-photo-vault', 'boveda-secreta-de-fotos',
    'hide-pictures-from-camera-roll', 'ocultar-fotos-del-carrete', 'hide-screenshots-on-iphone', 'hide-documents-on-iphone', 'hide-screenshots-on-android', 'hide-documents-on-android', 'remove-screenshots-from-camera-roll', 'keep-screenshots-of-texts-private',
    'ocultar-capturas-en-iphone', 'ocultar-documentos-en-iphone', 'ocultar-capturas-en-android', 'ocultar-documentos-en-android', 'quitar-capturas-del-carrete', 'mantener-capturas-de-mensajes-privadas',
    'remove-photo-location', 'quitar-ubicacion-de-fotos', 'keepsafe', 'private-photo-vault', 'keepsafe-promo-code', 'vaultaire-promo-code', 'empty-hidden-folder-iphone-screenshot', 'how-to-hide-pictures-in-camera-roll'],
};
const TOPIC = new Map(Object.entries(BY_TOPIC).flatMap(([t, slugs]) => slugs.map((s) => [s, t])));
/** The page's own name decides first (a tool, a question, a comparison), then its section. Null: not listed. */
export function topicOf(path) {
  const segs = path.split('/').filter(Boolean);
  if (['es', 'zh', 'ko'].includes(segs[0])) segs.shift();
  if (!segs.length) return 'papers';
  const last = segs.at(-1);
  if (segs[0] === 'compare' && last.startsWith('keepmyproof-vs-')) return 'photos';
  return TOPIC.get(last) ?? TOPIC.get(segs[0]) ?? null;
}

export const ASK_LINE = {
  en: {
    papers: 'Keep the papers that matter dated, sorted into folders and locked on your own phone.',
    divorce: 'Keep divorce papers, screenshots and notes dated, in one folder locked on your own phone.',
    custody: 'Save each message, photo and note about the kids with its date, locked on your own phone.',
    workplace: 'Keep work screenshots and notes with their dates on your own phone, not on your employer’s computer.',
    hours: 'Snap each schedule and pay stub, and keep them dated in one folder on your phone.',
    va: 'Keep your VA claim papers dated in one folder, then hand your representative one PDF.',
    executor: 'Keep the will, certificates and estate papers dated in one folder, ready to send as one PDF.',
    iep: 'Keep evaluations, emails and IEP drafts dated, and bring them to the meeting as one PDF.',
    tenant: 'Photograph every scuff on move-in day. Each photo is saved with its date and stays on your phone.',
    home: 'Photograph what you own, room by room, and keep a dated list of it on your phone.',
    photos: 'Lock private photos and screenshots behind your passcode or fingerprint, in a copy that never shows in your camera roll.',
  },
  es: {
    papers: 'Guarde sus papeles importantes con fecha, en carpetas y bajo llave en su propio teléfono.',
    divorce: 'Guarde los papeles, capturas y notas del divorcio con fecha, en una carpeta bajo llave en su teléfono.',
    custody: 'Guarde cada mensaje, foto y nota sobre los niños con su fecha, bajo llave en su propio teléfono.',
    workplace: 'Guarde capturas y notas del trabajo con sus fechas en su propio teléfono, no en la computadora de la empresa.',
    hours: 'Fotografíe cada horario y talón de pago, y guárdelos con fecha en una carpeta en su teléfono.',
    va: 'Guarde los papeles de su reclamo de VA con fecha en una carpeta y entregue a su representante un solo PDF.',
    executor: 'Guarde el testamento, las actas y los papeles de la herencia con fecha en una carpeta, listos para enviar en un PDF.',
    iep: 'Guarde evaluaciones, correos y borradores del IEP con fecha, y llévelos a la reunión en un solo PDF.',
    tenant: 'Fotografíe cada raspón el día de la mudanza. Cada foto se guarda con su fecha y se queda en su teléfono.',
    home: 'Fotografíe sus pertenencias, cuarto por cuarto, y guarde en su teléfono una lista con fechas.',
    photos: 'Guarde sus fotos y capturas privadas bajo su código o huella, en una copia que nunca aparece en su carrete.',
  },
  zh: {
    papers: '重要文件按文件夹归类、标好日期，锁在你自己的手机里。',
    divorce: '离婚相关的文件、截图和笔记标好日期，锁在你手机的一个文件夹里。',
    custody: '关于孩子的每条消息、照片和笔记，连同日期一起锁在你自己的手机里。',
    workplace: '工作中的截图和笔记连同日期存在你自己的手机里，而不是公司的电脑上。',
    hours: '把每张排班表和工资单拍下来，标好日期存进手机的一个文件夹。',
    va: '把 VA 索赔文件标好日期放进一个文件夹，再交给代表一份 PDF。',
    executor: '遗嘱、证明和遗产文件标好日期放进一个文件夹，需要时发出一份 PDF。',
    iep: '评估报告、邮件和 IEP 草案都标好日期，开会时带上一份 PDF。',
    tenant: '入住当天把每一处划痕拍下来。每张照片都记下日期，并留在你的手机里。',
    home: '一个房间一个房间地拍下你的物品，在手机里留一份带日期的清单。',
    photos: '私密照片和截图用密码或指纹锁起来，这份副本不会出现在相册里。',
  },
  ko: {
    papers: '중요한 서류를 날짜와 함께 폴더별로 정리해 내 휴대폰에 잠가 두세요.',
    divorce: '이혼 서류, 캡처, 메모를 날짜와 함께 한 폴더에 담아 내 휴대폰에 잠가 두세요.',
    custody: '아이에 관한 메시지, 사진, 메모를 날짜와 함께 내 휴대폰에 잠가 두세요.',
    workplace: '직장 관련 캡처와 메모는 회사 컴퓨터가 아닌 내 휴대폰에 날짜와 함께 보관하세요.',
    hours: '근무표와 급여 명세서를 찍어 날짜와 함께 한 폴더에 모아 두세요.',
    va: 'VA 청구 서류를 날짜와 함께 한 폴더에 모아 대리인에게 PDF 하나로 전달하세요.',
    executor: '유언장, 증명서, 상속 서류를 날짜와 함께 한 폴더에 담아 두고 PDF 하나로 보내세요.',
    iep: '평가서, 이메일, IEP 초안을 날짜와 함께 모아 회의에 PDF 하나로 가져가세요.',
    tenant: '입주하는 날 흠집을 모두 찍어 두세요. 사진마다 날짜가 저장되고 내 휴대폰에 남습니다.',
    home: '방마다 가진 물건을 찍어 날짜가 있는 목록을 휴대폰에 남겨 두세요.',
    photos: '사적인 사진과 캡처를 비밀번호나 지문으로 잠가 두세요. 이 사본은 카메라 롤에 보이지 않습니다.',
  },
};

/** The Play link with the page and the place on it, so the store console tells top from end. */
export function playLink(path, pos) {
  const page = path.split('/').filter(Boolean).join('-') || 'home';
  return `${SITE.stores.googlePlay}&referrer=${encodeURIComponent(`utm_source=keepmyproof.com&utm_medium=web&utm_campaign=${page}-${pos}`)}`;
}

function askBlock({ lang, path, pos, c, esc }) {
  const main = pos === 'top' ? ' primary' : '';
  const links = [SITE.stores.googlePlay && `<a class="btn${main}" href="${esc(playLink(path, pos))}">${c.googlePlay}</a>`, SITE.stores.appStore && `<a class="btn" href="${esc(SITE.stores.appStore)}">${c.appStore}</a>`].filter(Boolean);
  return `<div class="ask" data-ask="${pos}"><p class="ask-line">${esc(ASK_LINE[lang][topicOf(path) ?? 'papers'])}</p><p>${links.join('')}</p><p class="sub">${esc(c.offer(SITE.freeItems, SITE.prices))} · ${esc(storeLine(lang))}</p></div>`;
}

// The direct answer, and the note that belongs to it (not legal advice, page dates): the first ask follows them.
const ANSWER = /<p class="(?:definition answer|definition|direct-answer)"[^>]*>/;
const NOTE = /^\s*<p class="(?:sub|page-dates)"[^>]*>[\s\S]*?<\/p>/;
function afterAnswer(body) {
  const h1 = body.indexOf('</h1>');
  if (h1 < 0) throw Error('NAMED STOP [ASK_NO_H1] a page with no headline has no place for the ask');
  const rest = body.slice(h1), found = rest.match(ANSWER) ?? rest.match(/<p[ >]/);
  if (!found) throw Error('NAMED STOP [ASK_NO_ANSWER] a page with no paragraph has no place for the ask');
  let at = body.indexOf('</p>', h1 + found.index) + 4;
  at += body.slice(at).match(NOTE)?.[0].length ?? 0;
  return at;
}

/** Puts the two asks into one page's body. `soon` is what stands at the end before any store is live. */
export function placeAsks(body, { lang, path, c, esc, soon }) {
  const clean = (s) => s.replace(ASK_HERE, '').replace(ASK_END, '');
  if (noAsk(path)) return clean(body);
  const end = (block) => (body.includes(ASK_END) ? body.replace(ASK_END, () => block) : `${body}\n${block}`);
  if (!SITE.stores.googlePlay && !SITE.stores.appStore) return clean(body.includes('class="soon"') ? body : end(soon));
  // The book companion pages carry their own tagged button first and last.
  if (body.includes('data-book-cta="top"')) return clean(body);
  body = end(askBlock({ lang, path, pos: 'end', c, esc }));
  if (!body.includes('data-ask="top"')) {
    const top = askBlock({ lang, path, pos: 'top', c, esc });
    if (body.includes(ASK_HERE)) body = body.replace(ASK_HERE, () => top);
    else { const at = afterAnswer(body); body = body.slice(0, at) + top + body.slice(at); }
  }
  return clean(body);
}
