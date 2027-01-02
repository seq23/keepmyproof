// Wording for the folder hubs, state pages, checklists, facts and alternative pages (EN and US
// Spanish, usted). Facts themselves come from site/data/facts; checklists from ../topics.json.
// Never "best", "court-ready", "admissible", "proves" or "win your case" (site/lib/gate.mjs).
import { folderCount, folderList, privateName } from './lib/folders.mjs';
import { storeLine } from './lib/stores.mjs';

// Where each research folder lives on the site, and which topics.json folder it is.
/** published: the day each folder's hub first went live (written once, never recomputed). */
export const FOLDERS = {
  divorce: { published: '2026-11-02', topic: 'divorce-prep', path: { en: '/divorce/', es: '/es/divorcio/' }, pdf: { en: '/checklists/divorce-checklist.pdf', es: '/checklists/lista-divorcio.pdf' } },
  workplace: { published: '2026-11-02', topic: 'workplace-evidence', path: { en: '/workplace/', es: '/es/trabajo/' }, pdf: { en: '/checklists/workplace-evidence-checklist.pdf', es: '/checklists/lista-pruebas-del-trabajo.pdf' } },
  va: { published: '2026-11-02', topic: 'va-disability-papers', path: { en: '/va/', es: '/es/va/' }, pdf: { en: '/checklists/va-claim-papers-checklist.pdf', es: '/checklists/lista-papeles-reclamo-va.pdf' } },
  executor: { published: '2026-11-02', topic: 'executor-papers', path: { en: '/executor/', es: '/es/albacea/' }, pdf: { en: '/checklists/executor-checklist.pdf', es: '/checklists/lista-del-albacea.pdf' } },
  iep: { published: '2026-11-02', topic: 'iep-binder', path: { en: '/iep/', es: '/es/iep/' }, pdf: { en: '/checklists/iep-binder-checklist.pdf', es: '/checklists/lista-carpeta-iep.pdf' } },
  tenant: { published: '2026-11-21', topic: 'tenant-repairs-deposit', path: { en: '/tenant/', es: '/es/inquilinos/' }, pdf: { en: '/checklists/tenant-move-in-move-out-checklist.pdf', es: '/checklists/lista-inquilino-entrada-salida.pdf' } },
  inventory: { published: '2026-11-21', topic: 'home-inventory', path: { en: '/home-inventory/', es: '/es/inventario-del-hogar/' }, pdf: { en: '/checklists/home-inventory-checklist.pdf', es: '/checklists/lista-inventario-del-hogar.pdf' } },
};

export const CC = {
  en: {
    home: 'KeepMyProof',
    byState: (folder) => `${folder}: rules by state`,
    byStateDesc: (folder, n, dc) => `${folder}: facts from official sources for ${n} states${dc ? ' and DC' : ''}, with links to each source. Educational only, not legal advice.`,
    statesIntro: 'Each page lists facts taken from official sources, with the link to each one and the date we checked it. Pick your state.',
    allStates: 'All states',
    stateLabel: (folder, state) => `${folder} · ${state}`,
    sourcesH: 'What do the official sources say?',
    checked: (d) => `Checked ${d}`,
    sourcesChecked: (d) => `Sources checked ${d}.`,
    sourcesCheckedRange: (a, b) => `Sources checked ${a} to ${b}.`,
    linksH: 'Where are the official links?', sourcesList: 'Sources:',
    keepH: 'How do I keep these papers?',
    keepBody: 'Keep dated copies of the papers you already have in one place, and write the day something happened on the same day. KeepMyProof is a private phone app for that: folders with checklists, the day it happened next to the day you saved it, and one PDF of a folder when someone asks.',
    checklistCta: 'Download the free printable checklist (PDF)',
    checklistNote: 'One page, no email needed.',
    hubLink: (h) => `${h}: the full guide`,
    moreHere: (state) => `More for ${state}`,
    nearby: 'Neighbouring states',
    otherStates: 'Other states',
    subtopicIntro: (label, n, dc) => `${label}: facts from official sources for ${n} states${dc ? ' and DC' : ''}. Each state page links to every source and shows the date we checked it.`,
    faqH: 'What else do people ask?',
    notAdvice: 'Educational only. Not legal advice.',
    tails: (state) => [
      'Keep dated copies of your own papers in one place.',
      'Open the official links below to check the current rules before you act.',
      `Rules change, so check each official source below, and ask a lawyer licensed in ${state} about your situation.`,
    ],
    vaTail: 'VA.gov lists free accredited representatives who can help with a claim.',
    // A state page's questions are only the ones its own state answers. The folder's papers and the app
    // are the hub's and the subtopic page's to explain (the same two answers on 2,501 state pages made
    // every pair of them more than half identical: the q1 template-filler test).
    faq: ({ state, names, date, from = date, to = date, va }) => [
      [`Where do these ${state} facts come from?`, `Each fact on this page comes from an official source: ${names}. We checked that each source still says it ${date ? `on ${date}` : `between ${from} and ${to}`}. Rules and forms change, so open the official link and read the current version before you rely on it.`],
      ['Is this legal advice?', `No. This page is educational only and is not legal advice. KeepMyProof is not a law firm${va ? ', is not affiliated with the VA, and does not prepare, file or judge a claim' : ''}. For advice about your situation, ask ${va ? 'a free VA-accredited representative; VA.gov lists them by state' : `a lawyer licensed in ${state} or your court's self-help center`}.`],
    ],
    storeLine: () => storeLine('en'),
    checklistsTitle: 'Free printable checklists: divorce, work, VA, executor, IEP, tenant, home inventory | KeepMyProof',
    checklistsH1: 'Free printable checklists',
    checklistsDesc: `${folderCount('en', true)} free one-page checklists to print: divorce papers, workplace evidence, VA claim papers, executor papers, an IEP binder, a tenant move-in and move-out list and a home inventory. English, Spanish, Chinese and Korean, no email needed.`,
    checklistsAnswer: `These ${folderCount('en')} one-page checklists list the papers people usually gather for a divorce, a problem at work, a VA disability claim, a parent's estate, a child's IEP, a rental home and a home inventory. Print one, tick what you already have, and write the date you got each paper. They are free.`,
    pdfLink: 'Printable checklist (PDF)',
    pdfIntro: 'Tick what you already have and write the date you got it. Keep copies only of papers you are allowed to have.',
    pdfDate: 'Date I got it',
    factsTitle: 'KeepMyProof facts: what the app does, price, privacy | KeepMyProof',
    factsH1: 'KeepMyProof facts',
    factsDesc: 'One page of plain facts about KeepMyProof: what the private papers app does and does not do, its folders, price, privacy, languages and who makes it.',
    altIndexTitle: 'Alternatives: photo vaults, co-parenting apps and evidence apps | KeepMyProof',
    altIndexLbl: 'KeepMyProof as an alternative',
    altIndexH1: 'Pay once instead of every month: how KeepMyProof compares',
    altIndexDesc: 'How KeepMyProof compares with apps people use to keep papers, photos and logs, based on complaints we counted in their recent App Store reviews, dated and sourced.',
  },
  es: {
    home: 'KeepMyProof',
    byState: (folder) => `${folder}: reglas por estado en Estados Unidos`,
    byStateDesc: (folder, n, dc) => `${folder}: datos de fuentes oficiales para ${n} estados${dc ? ' y DC' : ''} en Estados Unidos, con el enlace a cada fuente. Solo informativo, no es asesoría legal.`,
    statesIntro: 'Cada página muestra datos tomados de fuentes oficiales, con el enlace a cada una y la fecha en que los revisamos. Elija su estado.',
    allStates: 'Todos los estados',
    stateLabel: (folder, state) => `${folder} · ${state}, Estados Unidos`,
    sourcesH: '¿Qué dicen las fuentes oficiales?',
    checked: (d) => `Revisado el ${d}`,
    sourcesChecked: (d) => `Fuentes revisadas el ${d}.`,
    sourcesCheckedRange: (a, b) => `Fuentes revisadas entre el ${a} y el ${b}.`,
    linksH: '¿Dónde están los enlaces oficiales?', sourcesList: 'Fuentes:',
    keepH: '¿Cómo guardar estos papeles?',
    keepBody: 'Guarde copias con fecha de los papeles que ya tiene en un solo lugar, y anote el día en que pasó algo ese mismo día. KeepMyProof es una app privada para el teléfono que sirve para eso: carpetas con listas, el día en que pasó junto al día en que lo guardó, y un solo PDF de una carpeta cuando alguien se lo pide.',
    checklistCta: 'Descargue la lista gratis para imprimir (PDF)',
    checklistNote: 'Una página, sin pedir su correo.',
    hubLink: (h) => `${h}: la guía completa`,
    moreHere: (state) => `Más sobre ${state}`,
    nearby: 'Estados vecinos',
    otherStates: 'Otros estados',
    subtopicIntro: (label, n, dc) => `${label}: datos de fuentes oficiales para ${n} estados${dc ? ' y DC' : ''} en Estados Unidos. Cada página estatal enlaza a todas sus fuentes y muestra la fecha en que las revisamos.`,
    faqH: '¿Qué más pregunta la gente?',
    notAdvice: 'Solo informativo. No es asesoría legal.',
    tails: (state) => [
      'Guarde copias con fecha de sus propios papeles en un solo lugar.',
      'Abra los enlaces oficiales de abajo para ver las reglas vigentes antes de actuar.',
      `Las reglas cambian: revise cada fuente oficial de abajo y consulte con un abogado con licencia en ${state} sobre su caso.`,
    ],
    vaTail: 'VA.gov tiene una lista de representantes acreditados gratis que pueden ayudar con un reclamo.',
    faq: ({ state, names, date, from = date, to = date, va }) => [
      [`¿De dónde salen estos datos de ${state}?`, `Cada dato de esta página sale de una fuente oficial: ${names}. ${date ? `El ${date}` : `Entre el ${from} y el ${to}`} revisamos que cada fuente todavía lo dice. Las reglas y los formularios cambian, así que abra el enlace oficial y lea la versión vigente antes de basarse en él.`],
      ['¿Esto es asesoría legal?', `No. Esta página es solo informativa y no es asesoría legal. KeepMyProof no es un bufete de abogados${va ? ', no está afiliado al VA y no prepara, presenta ni evalúa reclamos' : ''}. Para un consejo sobre su caso, consulte ${va ? 'a un representante acreditado por el VA, que es gratis; VA.gov los muestra por estado' : `a un abogado con licencia en ${state} o al centro de ayuda de su corte`}.`],
    ],
    storeLine: () => storeLine('es'),
    checklistsTitle: 'Listas gratis para imprimir: divorcio, trabajo, VA, albacea, IEP, inquilinos, inventario | KeepMyProof',
    checklistsH1: 'Listas gratis para imprimir',
    checklistsDesc: `${folderCount('es', true)} listas gratis de una página para imprimir en Estados Unidos: divorcio, pruebas del trabajo, reclamo del VA, albacea, carpeta del IEP, inquilinos e inventario del hogar. Sin pedir su correo.`,
    checklistsAnswer: `Estas ${folderCount('es')} listas de una página muestran los papeles que se suelen reunir en Estados Unidos para un divorcio, el trabajo, un reclamo del VA, la herencia de un padre o madre, el IEP de un hijo, una vivienda rentada y el inventario del hogar. Imprima una, marque lo que tiene y anote la fecha. Son gratis.`,
    pdfLink: 'Lista para imprimir (PDF)',
    pdfIntro: 'Marque lo que ya tiene y anote la fecha en que lo recibió. Guarde copias solo de papeles que tiene derecho a tener.',
    pdfDate: 'Fecha en que lo recibí',
    factsTitle: 'Datos de KeepMyProof: qué hace la app, precio, privacidad | KeepMyProof',
    factsH1: 'Datos de KeepMyProof',
    factsDesc: 'Una página de datos claros sobre KeepMyProof en Estados Unidos: qué hace y qué no hace la app, sus carpetas, precio, privacidad, idiomas y quién la hace.',
    altIndexTitle: 'Alternativas: bóvedas de fotos, apps de crianza y de pruebas | KeepMyProof',
    altIndexLbl: 'KeepMyProof como alternativa',
    altIndexH1: 'Pague una vez en vez de cada mes: cómo se compara KeepMyProof',
    altIndexDesc: 'Cómo se compara KeepMyProof con apps que se usan para guardar papeles, fotos y registros en Estados Unidos, según quejas contadas en sus reseñas recientes, con fecha y fuente.',
  },
};

// The KeepMyProof facts page (AEO/GEO: one clear source an answer engine can cite).
export const FACTS_PAGE = {
  en: (n, p, live) => [
    ['What it is', [`KeepMyProof is a private vault app that hides your photos and documents on your phone, and keeps your papers in folders with suggested checklists.`, 'Made by Spry Labs.']],
    ['Folders', [...folderList('en'), privateName('en'), 'With Plus: your own folders']],
    ['What it does', ['Saves photos, files and notes into folders on your phone.', 'Keeps two dates on every item: the day it happened (yours to fill in) and the day you saved it on this phone.', 'Turns a folder into one PDF you can send to a lawyer, mediator, school or VA representative.', 'Makes an encrypted backup file you save to your own Google Drive (or iCloud Drive on iPhone), opened with a 12-word recovery phrase.']],
    ['What it does not do', ['It does not give legal, tax or medical advice, and it is not a law firm.', 'It does not prepare, file or judge a VA claim, and it is not affiliated with the VA.', 'It does not send your papers to us, to analytics or to AI.', 'The saved date shows when you saved something on this phone. It does not show when an event happened.']],
    ['Price', [`Free for your first ${n} items. Viewing, full-folder PDFs, export, backup and restore never lock.`, `KeepMyProof Plus: US $${p.lifetimeUSD} once for life, with no subscription.`]],
    ['Privacy', ['No account, no ads, no analytics.', 'Papers are encrypted on the phone with an app passcode and optional Face ID.']],
    ['Languages', ['App and folder checklists: English, Spanish, Simplified Chinese and Korean.', 'Website: English and Spanish (US), with folder guides in Chinese and Korean.']],
    ['Status', [storeLine('en')]],
  ],
  es: (n, p, live) => [
    ['¿Qué es?', ['KeepMyProof es una app privada para el teléfono que guarda copias de papeles, fotos y notas que usted ya tiene, en carpetas con listas sugeridas.', 'Hecha por Spry Labs.']],
    ['Carpetas', [...folderList('es'), privateName('es'), 'Con Plus: sus propias carpetas']],
    ['¿Qué hace?', ['Guarda fotos, archivos y notas en carpetas en su teléfono.', 'Guarda dos fechas en cada documento: el día en que pasó (usted la escribe) y el día en que lo guardó en este teléfono.', 'Convierte una carpeta en un solo PDF para enviar a un abogado, un mediador, la escuela o un representante del VA.', 'Hace un archivo de copia cifrada que usted guarda en su propio Google Drive (o iCloud Drive en iPhone), y que se abre con una frase de recuperación de 12 palabras.']],
    ['¿Qué no hace?', ['No da asesoría legal, de impuestos ni médica, y no es un bufete de abogados.', 'No prepara, presenta ni evalúa reclamos del VA, y no está afiliada al VA.', 'No nos envía sus papeles, ni a analíticas ni a IA.', 'La fecha de guardado muestra cuándo guardó algo en este teléfono. No muestra cuándo pasó un hecho.']],
    ['¿Cuánto cuesta?', [`Gratis para sus primeros ${n} documentos. Ver, los PDF de carpetas completas, exportar, la copia y la restauración nunca se bloquean.`, `KeepMyProof Plus: US $${p.lifetimeUSD} una sola vez, de por vida, sin suscripción.`]],
    ['Privacidad', ['Sin cuenta, sin anuncios, sin analíticas.', 'Los papeles quedan cifrados en el teléfono, con un código de la app y Face ID si quiere.']],
    ['Idiomas', ['App y listas de cada carpeta: inglés, español, chino simplificado y coreano.', 'Sitio web: inglés y español (Estados Unidos), con guías de cada carpeta en chino y coreano.']],
    ['Estado', [storeLine('es')]],
  ],
};

// "Alternative to" pages: counts come from site/data/alternatives.json (scripts/measure-complaints.mjs).
// `counted`: the title, H1 and first lines of a rival whose price was read (data/alternative-plans.json), one payment against theirs.
const usd = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const ALT = {
  en: {
    title: (a) => `${a.name} alternative for keeping papers and dated notes | KeepMyProof`,
    h1: (a) => `An alternative to ${a.name} for keeping papers private`,
    link: (a) => `Alternative to ${a.name}`,
    kind: { 'photo vault': 'a photo vault', 'timestamp camera': 'a timestamp camera', 'co-parenting app': 'a co-parenting app' },
    answer: (a, kind, n) => `${a.name} is ${kind}. KeepMyProof is a private vault app that hides your photos and documents on your phone, encrypted, with no account and no ads, and keeps papers and dated notes in folders with checklists. It backs up to your own cloud drive, and it is free for ${n} items.`,
    desc: (a) => `Looking for a ${a.name} alternative? What recent App Store reviews of ${a.name} raise, counted and dated, and how KeepMyProof handles backups and price.`,
    reviewsH: 'What recent reviews raise',
    reviews: (a, d) => `In the ${a.sample} most recent US App Store reviews of ${a.app} that we read on ${d}, ${a.counts.lost_files} ${a.counts.lost_files === 1 ? 'describes' : 'describe'} photos, videos or files lost or deleted, ${a.counts.lost_messages} ${a.counts.lost_messages === 1 ? 'describes' : 'describe'} messages or records lost or deleted, and ${a.counts.price} ${a.counts.price === 1 ? 'mentions' : 'mention'} a subscription, a charge or the price.`,
    method: 'How we counted',
    handlesH: 'How KeepMyProof handles it',
    handles: (n, p) => [`An encrypted backup file you save to your own Google Drive (or iCloud Drive on iPhone), opened with a 12-word recovery phrase, so a new phone does not mean losing your papers. Every file is checked before it is restored.`, `Free for ${n} items, with viewing, PDFs, export, backup and restore never locked. Plus is $${p.lifetimeUSD} once for life.`, 'Folders with checklists for divorce, work, VA claim, executor and IEP papers, and two dates on every item.'],
    suitsH: (a) => `When ${a.name} may suit you better`,
    suits: { 'photo vault': 'If you mainly want to hide photos, a photo vault does that. KeepMyProof is built for papers, with checklists and dates.', 'timestamp camera': 'If you need the date printed on the photo itself, a timestamp camera does that. KeepMyProof keeps the day you saved an item next to the day you say it happened.', 'co-parenting app': 'If you need to message the other parent through a shared app, or a court order names a specific app, use that app. KeepMyProof is a private log and papers folder that only you hold.' },
    tm: (a) => `${a.name} is a trademark of its owner. KeepMyProof is not affiliated with or endorsed by ${a.name}.`,
    source: 'App Store page',
    planH: (a) => `What ${a.name} costs`, planChecked: (a, d) => `From ${a.name}'s own pricing page, read on ${d}. Prices change; check the page.`, planSource: 'Pricing page',
    storeChecked: (a, d) => `From ${a.name}'s App Store listing, read on ${d}. Prices change; check the listing.`, storeSource: 'App Store listing',
    counted: {
      // `code` = the page also answers the promo code question (promo.<slug>.section), so its title may ask it.
      title: (a, x, price, code) => (code ? [`${a.name} promo code or alternative? $${price} once`, `${a.name} promo code, or $${price} once`]
        : [...(x.per === 'year' ? [`${a.name} alternative: $${price} once vs ${usd(x.usd)} a year`] : [`${a.name} alternative: $${price} once vs ${usd(x.usd)} a month`]), `${a.name} alternative: $${price} once`]),
      h1: (a, x, price) => (x.per === 'month'
        ? `KeepMyProof: $${price} once vs ${usd(x.usd)} every month for ${a.name}${x.plan ? ` ${x.plan}` : ''}`
        : `${/^[AEIOU]/.test(a.name) ? 'An' : 'A'} ${a.name} alternative: $${price} once, not ${usd(x.usd)}${x.from ? ' or more' : ''} every year${x.plan ? ` for ${x.plan}` : ''}`),
      desc: (a, price) => `Looking for ${/^[AEIOU]/.test(a.name) ? 'an' : 'a'} ${a.name} alternative? KeepMyProof is $${price} once, with no monthly fee. What recent App Store reviews of it raise, counted and dated.`,
      coparent: (a, n, price) => `KeepMyProof keeps your papers and dated notes. It does not carry messages between parents. If a court ordered you to use ${a.name}, keep using it. KeepMyProof is a private vault on your phone, encrypted, with no account and no ads: free for ${n} items, then $${price} once.`,
    },
  },
  es: {
    title: (a) => `Alternativa a ${a.name} para guardar papeles y notas con fecha | KeepMyProof`,
    h1: (a) => `Una alternativa a ${a.name} para guardar papeles en privado`,
    link: (a) => `Alternativa a ${a.name}`,
    kind: { 'photo vault': 'una bóveda de fotos', 'timestamp camera': 'una cámara con fecha', 'co-parenting app': 'una app de crianza compartida' },
    answer: (a, kind, n) => `${a.name} es ${kind}. KeepMyProof es una app privada para el teléfono que guarda copias de papeles, fotos y notas con fecha en carpetas con listas, cifradas en el teléfono, sin cuenta y sin anuncios. Hace copias en su propia nube y es gratis hasta ${n} documentos, en Estados Unidos.`,
    desc: (a) => `¿Busca una alternativa a ${a.name} en Estados Unidos? Lo que dicen las reseñas recientes de ${a.name}, contadas y con fecha, y cómo KeepMyProof maneja copias y precio.`,
    reviewsH: '¿Qué dicen las reseñas recientes?',
    reviews: (a, d) => `De las ${a.sample} reseñas más recientes de ${a.app} en el App Store de Estados Unidos que leímos el ${d}, ${a.counts.lost_files} ${a.counts.lost_files === 1 ? 'describe' : 'describen'} fotos, videos o archivos perdidos o borrados, ${a.counts.lost_messages} ${a.counts.lost_messages === 1 ? 'describe' : 'describen'} mensajes o registros perdidos o borrados y ${a.counts.price} ${a.counts.price === 1 ? 'habla' : 'hablan'} de una suscripción, un cobro o el precio.`,
    method: 'Cómo contamos',
    handlesH: '¿Cómo lo maneja KeepMyProof?',
    handles: (n, p) => ['Un archivo de copia cifrada que usted guarda en su propio Google Drive (o iCloud Drive en iPhone), que se abre con una frase de recuperación de 12 palabras, así que cambiar de teléfono no significa perder sus papeles. Cada archivo se revisa antes de restaurarlo.', `Gratis hasta ${n} documentos; ver, los PDF, exportar, la copia y la restauración nunca se bloquean. Plus cuesta $${p.lifetimeUSD} una sola vez, de por vida.`, 'Carpetas con listas para papeles de divorcio, trabajo, reclamo del VA, albacea e IEP, y dos fechas en cada documento.'],
    suitsH: (a) => `¿Cuándo le puede servir más ${a.name}?`,
    suits: { 'photo vault': 'Si sobre todo quiere esconder fotos, una bóveda de fotos hace eso. KeepMyProof está hecha para papeles, con listas y fechas.', 'timestamp camera': 'Si necesita la fecha impresa en la foto, una cámara con fecha hace eso. KeepMyProof guarda el día en que guardó algo junto al día en que usted dice que pasó.', 'co-parenting app': 'Si necesita escribirle al otro padre o madre en una app compartida, o una orden de la corte pide una app concreta, use esa app. KeepMyProof es un registro y una carpeta privada que solo usted tiene.' },
    tm: (a) => `${a.name} es una marca de su dueño. KeepMyProof no está afiliada a ${a.name} ni tiene su respaldo.`,
    source: 'Página del App Store',
    planH: (a) => `Cuánto cuesta ${a.name}`, planChecked: (a, d) => `Según la página de precios de ${a.name}, leída el ${d}. Los precios cambian; revise la página.`, planSource: 'Página de precios',
    storeChecked: (a, d) => `Según la ficha de ${a.name} en el App Store, leída el ${d}. Los precios cambian; revise la ficha.`, storeSource: 'Ficha del App Store',
    counted: {
      title: (a, x, price) => [`Alternativa a ${a.name}: $${price} una vez`],
      h1: (a, x, price) => (x.per === 'month'
        ? `KeepMyProof: $${price} una vez frente a ${usd(x.usd)} cada mes por ${a.name}${x.plan ? ` ${x.plan}` : ''}`
        : `Alternativa a ${a.name}: $${price} una vez, no ${usd(x.usd)}${x.from ? ' o más' : ''} cada año${x.plan ? ` por ${x.plan}` : ''}`),
      desc: (a, price) => `¿Busca una alternativa a ${a.name}? KeepMyProof cuesta $${price} una sola vez, sin mensualidad. Lo que dicen sus reseñas recientes, contado y con fecha.`,
      coparent: (a, n, price) => `KeepMyProof guarda sus papeles y notas con fecha. No lleva mensajes entre padres. Si una orden de la corte le pide usar ${a.name}, siga usándolo. Es una bóveda privada en su teléfono, cifrada, sin cuenta y sin anuncios: gratis hasta ${n} documentos y después $${price} una sola vez.`,
    },
  },
};
