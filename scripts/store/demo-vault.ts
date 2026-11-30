// THE STORE SCREENSHOT VAULT (scripts/store/shots.ts, .github/workflows/store-shots.yml): a full, believable vault in
// one language, made with the app's own core code (src/core: Vault, createLock), exactly as the device gate's fixtures
// are (scripts/device-gate/vault-fixture.ts). Every title, note and paper is invented (AGENTS.md; the repo is public);
// the photos are CC0 pictures (scripts/store/demo/SOURCES.md). Plus is shown as owned through the gate build's seam
// (src/gate.ts `plus`), a checked backup is recorded so no backup reminder shows, and Face ID is on for the lock screen.
//   tsx scripts/store/demo-vault.ts <out dir> <en|es|zh|ko>
// Writes <out>/vault/vault.sqlite, <out>/keychain.json and <out>/manifest.json (passcode, search word, item count).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { join, resolve } from 'node:path';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { SCHEMA, KEYCHAIN } from '../device-gate/vault-fixture';

type Lang = 'en' | 'es' | 'zh' | 'ko';
type L = Record<Lang, string>;
const DEMO = resolve(__dirname, 'demo');
export const CODE = '135790';
/** Saved-on time of every item and the backup check (fixed, so every language's shots say the same day). */
export const SAVED = '2026-11-27T19:42:00.000Z';
/** The word typed into Home's search in each language: it finds the three receipts. */
export const SEARCH: L = { en: 'receipt', es: 'recibo', zh: '收据', ko: '영수증' };

interface Row { folder: string; line: string | null; kind: 'photo' | 'file' | 'note'; title: L; note?: L; on: string; file?: string }
// Newest first inside each folder is what the app shows. The tenant folder's newest item is the ceiling photo (the
// detail shot opens it); the Private folder holds the photo-vault pictures.
const ROWS: Row[] = [
  // Private: the photo vault
  { folder: 'private', line: null, kind: 'photo', file: 'puppies.jpg', on: '2026-11-22T16:05',
    title: { en: 'Puppies, first week home', es: 'Cachorros, primera semana en casa', zh: '小狗到家第一周', ko: '강아지들, 집에 온 첫 주' } },
  { folder: 'private', line: null, kind: 'photo', file: 'sunset.jpg', on: '2026-10-18T18:32',
    title: { en: 'Sunset from the pier', es: 'Atardecer desde el muelle', zh: '码头上的日落', ko: '부두에서 본 노을' } },
  { folder: 'private', line: null, kind: 'photo', file: 'fern.jpg', on: '2026-09-27T10:14',
    title: { en: 'Fern on our trail walk', es: 'Helecho en la caminata', zh: '步道上的蕨类', ko: '산책길의 고사리' } },
  { folder: 'private', line: null, kind: 'photo', file: 'rent-receipt.jpg', on: '2026-11-01T08:03',
    title: { en: 'Screenshot: rent receipt, November', es: 'Captura: recibo de renta, noviembre', zh: '截图：11月房租收据', ko: '캡처: 11월 월세 영수증' } },
  { folder: 'private', line: null, kind: 'note', on: '2026-08-30',
    title: { en: 'Spare key and door code', es: 'Llave de repuesto y código de la puerta', zh: '备用钥匙和门禁密码', ko: '보조 열쇠와 현관 비밀번호' },
    note: { en: 'Key is with the neighbor in 2A.', es: 'La llave la tiene la vecina del 2A.', zh: '钥匙在2A邻居那里。', ko: '열쇠는 2A호 이웃에게 있음.' } },
  // Divorce, custody or co-parenting log
  { folder: 'divorce-prep', line: 'parenting-log', kind: 'note', on: '2026-11-20T17:40',
    title: { en: 'Handoff at school, 5:40 pm', es: 'Entrega en la escuela, 5:40 pm', zh: '学校交接，下午5:40', ko: '학교에서 아이 인계, 오후 5:40' },
    note: { en: 'Kids picked up on time. Backpacks and meds handed over.', es: 'Recogí a los niños a tiempo. Entregué mochilas y medicinas.', zh: '按时接到孩子，书包和药已交接。', ko: '제시간에 아이들을 데려옴. 가방과 약 전달함.' } },
  { folder: 'divorce-prep', line: 'messages-received', kind: 'photo', file: 'texts.jpg', on: '2026-11-12T18:41',
    title: { en: 'Text: swap weekends this month', es: 'Mensaje: cambiar fines de semana', zh: '短信：本月交换周末', ko: '문자: 이번 달 주말 바꾸기' } },
  { folder: 'divorce-prep', line: 'household-expenses', kind: 'photo', file: 'bill-electric.jpg', on: '2026-11-05',
    title: { en: 'Electric bill, November', es: 'Factura de luz, noviembre', zh: '11月电费账单', ko: '11월 전기 요금 고지서' } },
  { folder: 'divorce-prep', line: 'financial-statements', kind: 'file', on: '2026-10-31',
    title: { en: 'Joint checking statement, October', es: 'Estado de cuenta conjunta, octubre', zh: '10月联名支票账户对账单', ko: '10월 공동 계좌 명세서' } },
  { folder: 'divorce-prep', line: 'income-papers', kind: 'file', on: '2026-04-15',
    title: { en: '2025 tax return', es: 'Declaración de impuestos 2025', zh: '2025年报税表', ko: '2025년 세금 신고서' } },
  { folder: 'divorce-prep', line: 'property-papers', kind: 'file', on: '2026-03-02',
    title: { en: 'Car title and loan papers', es: 'Título y préstamo del carro', zh: '车辆所有权和贷款文件', ko: '자동차 소유권과 대출 서류' } },
  // Tenant: move-in / move-out
  { folder: 'tenant-repairs-deposit', line: 'bedrooms', kind: 'photo', file: 'ceiling-stain.jpg', on: '2026-11-21T09:12',
    title: { en: 'Bedroom ceiling leak', es: 'Gotera en el techo del cuarto', zh: '卧室天花板漏水', ko: '침실 천장 누수' },
    note: { en: 'Stain is bigger than last week. Sent photo to the landlord.', es: 'La mancha creció desde la semana pasada. Envié la foto al dueño.', zh: '水渍比上周更大，已把照片发给房东。', ko: '지난주보다 얼룩이 커짐. 집주인에게 사진 보냄.' } },
  { folder: 'tenant-repairs-deposit', line: 'repairs', kind: 'note', on: '2026-11-14',
    title: { en: 'Repair request #1 sent', es: 'Primera solicitud de reparación enviada', zh: '已发送第1次维修请求', ko: '1차 수리 요청 보냄' },
    note: { en: 'Emailed the office about the leak.', es: 'Escribí a la oficina sobre la gotera.', zh: '已发邮件告知物业漏水问题。', ko: '관리사무소에 누수 관련 이메일 보냄.' } },
  { folder: 'tenant-repairs-deposit', line: 'deposit-rent', kind: 'photo', file: 'receipt-deposit.jpg', on: '2026-06-01',
    title: { en: 'Deposit receipt', es: 'Recibo del depósito', zh: '押金收据', ko: '보증금 영수증' } },
  { folder: 'tenant-repairs-deposit', line: 'lease', kind: 'file', on: '2026-05-28',
    title: { en: 'Signed lease and move-in checklist', es: 'Contrato firmado y lista de entrada', zh: '已签租约和入住清单', ko: '서명한 임대차 계약서와 입주 체크리스트' } },
  // Home inventory
  { folder: 'home-inventory', line: 'electronics', kind: 'photo', file: 'receipt-tv.jpg', on: '2026-07-04T14:22',
    title: { en: 'TV receipt with serial number', es: 'Recibo de la TV con número de serie', zh: '电视收据（含序列号）', ko: 'TV 영수증과 일련번호' } },
  { folder: 'home-inventory', line: 'living', kind: 'photo', file: 'sofa.jpg', on: '2026-06-20',
    title: { en: 'Living room sofa', es: 'Sofá de la sala', zh: '客厅沙发', ko: '거실 소파' } },
  { folder: 'home-inventory', line: 'policy', kind: 'file', on: '2026-01-10',
    title: { en: 'Renters insurance policy', es: 'Póliza de seguro de inquilino', zh: '租客保险保单', ko: '세입자 보험 증권' } },
  // Workplace evidence
  { folder: 'workplace-evidence', line: 'incident-notes', kind: 'note', on: '2026-10-21T15:10',
    title: { en: 'Shift changed with no notice', es: 'Cambiaron mi turno sin aviso', zh: '未经通知更改班次', ko: '예고 없이 근무 시간 변경' },
    note: { en: 'Told at 3 pm I was moved to nights starting tomorrow.', es: 'A las 3 pm me dijeron que pasaba al turno de noche desde mañana.', zh: '下午3点被告知明天起改上夜班。', ko: '오후 3시에 내일부터 야간 근무라고 통보받음.' } },
  { folder: 'workplace-evidence', line: 'pay-records', kind: 'photo', file: 'paystub.jpg', on: '2026-10-15',
    title: { en: 'Pay stub, Oct 15', es: 'Talón de pago, 15 de octubre', zh: '10月15日工资单', ko: '10월 15일 급여 명세서' } },
  // VA disability claim papers
  { folder: 'va-disability-papers', line: 'service-papers', kind: 'file', on: '2026-02-11',
    title: { en: 'DD-214 copy', es: 'Copia del DD-214', zh: 'DD-214 副本', ko: 'DD-214 사본' } },
  { folder: 'va-disability-papers', line: 'appointment-notes', kind: 'note', on: '2026-09-09',
    title: { en: 'Notes from the knee exam', es: 'Notas del examen de rodilla', zh: '膝盖检查笔记', ko: '무릎 검사 메모' },
    note: { en: 'Exam took 20 minutes. Asked about stairs and standing.', es: 'El examen duró 20 minutos. Preguntaron por escaleras y estar de pie.', zh: '检查20分钟，问了上下楼梯和站立情况。', ko: '검사 20분. 계단과 서 있기에 대해 질문받음.' } },
  // IEP
  { folder: 'iep-binder', line: 'current-iep', kind: 'file', on: '2026-09-03',
    title: { en: 'Current IEP, 2026–27', es: 'IEP actual, 2026–27', zh: '当前IEP（2026–27）', ko: '현재 IEP, 2026–27' } },
  { folder: 'iep-binder', line: 'meeting-notes', kind: 'note', on: '2026-10-08',
    title: { en: 'IEP meeting notes', es: 'Notas de la reunión del IEP', zh: 'IEP会议记录', ko: 'IEP 회의 메모' },
    note: { en: 'Reading support moved to 4 days a week.', es: 'El apoyo de lectura pasa a 4 días por semana.', zh: '阅读辅导改为每周4天。', ko: '읽기 지원이 주 4일로 늘어남.' } },
  // After a parent dies
  { folder: 'executor-papers', line: 'will-trust', kind: 'file', on: '2026-08-14',
    title: { en: 'Copy of the will', es: 'Copia del testamento', zh: '遗嘱副本', ko: '유언장 사본' } },
];

async function pdf(title: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create(), page = doc.addPage([612, 792]), font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('Sample paper (invented for store screenshots)', { x: 56, y: 720, size: 14, font });
  page.drawText(title.replace(/[^\x20-\x7E]/g, ''), { x: 56, y: 690, size: 12, font });
  return doc.save();
}

export async function makeDemo(out: string, lang: Lang) {
  const core = resolve(__dirname, '../../src/core');
  const { Vault } = await import(join(core, 'vault.ts')), { createLock } = await import(join(core, 'lock.ts'));
  const { b64, phrase, recoveryKey } = await import(join(core, 'crypto.ts'));
  const random = (n: number) => new Uint8Array(randomBytes(n));
  const words: string = phrase(random), key = random(32);
  let cipher: string | null = null;
  const vault = new Vault({ read: async () => cipher, write: async (c: string) => { cipher = c; } }, key, random, () => SAVED);
  await vault.load();
  const drafts = [];
  for (const r of ROWS) {
    const title = r.title[lang];
    let filename: string | null = null, mime: string | null = null, bytes: string | null = null;
    if (r.kind === 'photo') { filename = r.file!; mime = 'image/jpeg'; bytes = b64(new Uint8Array(readFileSync(join(DEMO, r.file!)))); }
    if (r.kind === 'file') { filename = `${r.line ?? 'paper'}.pdf`; mime = 'application/pdf'; bytes = b64(await pdf(r.title.en)); }
    drafts.push({ folder: r.folder, checklist: r.line, kind: r.kind, title, note: r.note?.[lang] ?? '', happenedOn: r.on, filename, mime, bytes, tags: [] });
  }
  await vault.addMany(drafts, true);
  // One line ticked by hand, so the checklist shows both ways a line gets its tick.
  await vault.tick('divorce-prep', 'agreements-orders', true);
  // A checked backup of exactly this vault: no "back up now" reminder, and Backup shows the green "last checked" line.
  const backupKey = recoveryKey(words);
  await vault.checkBackup(vault.backup(backupKey), backupKey);
  if (!cipher) throw Error('NAMED STOP [DEMO_NOT_WRITTEN] the core saved nothing');
  const lock = await createLock(CODE, words, true, random);
  rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, 'vault'), { recursive: true });
  const db = new DatabaseSync(join(out, 'vault', 'vault.sqlite'));
  db.exec(SCHEMA); db.prepare('INSERT INTO vault(id,ciphertext) VALUES(1,?)').run(cipher);
  db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode = DELETE;'); db.close();
  writeFileSync(join(out, 'keychain.json'), JSON.stringify({ [KEYCHAIN.key]: b64(key), [KEYCHAIN.lock]: JSON.stringify(lock), 'kmp-lang-v1': lang }, null, 2) + '\n');
  const manifest = { lang, code: CODE, search: SEARCH[lang], items: ROWS.length };
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

if (process.argv[1]?.endsWith('demo-vault.ts')) {
  const [out, lang] = process.argv.slice(2);
  if (!out || !['en', 'es', 'zh', 'ko'].includes(lang ?? '')) throw Error('usage: demo-vault.ts <out dir> <en|es|zh|ko>');
  void makeDemo(resolve(out), lang as Lang).then(m => console.log(`demo vault: ${m.items} items in ${m.lang}, ${out}`));
}
