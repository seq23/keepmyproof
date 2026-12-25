// Website wording, English and US Spanish (usted). Same voice as the app (src/strings.ts).
// The honest-claims check in scripts/validate.mjs scans this file for banned evidence and security
// claims (R-ADV-01/02). Prices are filled from config.mjs, never typed here.
import { appFolderCount, folderCount, folderNames } from './lib/folders.mjs';
import { storeLine, storeStatus } from './lib/stores.mjs';
export const COPY = {
  en: {
    lang: 'en', locale: 'en_US',
    about: { title: 'About KeepMyProof: who makes it and how pages are made', h1: 'About KeepMyProof',
      desc: 'Who makes KeepMyProof, what the app does, how the state pages are checked against official sources, and what KeepMyProof will never do.',
      answer: 'KeepMyProof is a private phone app made by Spry Labs, a small US software studio. It keeps copies of the papers, photos and notes you already have in folders with checklists, encrypted on your phone. This website explains what to keep for a divorce, a job problem, a VA claim, an estate or an IEP, and its state pages take each fact from an official source.',
      source: 'Source code on GitHub',
      sections: [
        ['Who makes KeepMyProof?', 'Spry Labs builds and publishes KeepMyProof. Questions go to one support address, and a person replies.'],
        ['How are the state pages made?', 'Every fact on a state page comes from an official source (a court, a government agency or, for IEP pages, a federally funded Parent Center) and is checked against that source before it is published.', ['Each fact links the page it came from, with the date it was last checked.', 'A page needs at least 3 checked facts; states with fewer are held back.', 'Spanish, Chinese and Korean pages are machine-translated and launched without a native reader.']],
        ['What will KeepMyProof never do?', 'It never gives legal, medical, tax or VA claim advice and never says what a record is worth.', ['It is not a law firm and is not affiliated with the VA, any court or any school.', 'The save date records when you saved something, not that it happened.', 'The app has no account, no ads and no analytics, and never sends your papers to AI.']],
      ],
      faq: [
        ['Who is behind KeepMyProof?', 'KeepMyProof is made by Spry Labs, a small US software studio that builds simple tools for hard life events. The app keeps your papers on your phone; Spry Labs never receives them. You can write to support@keepmyproof.com with any question, and a person reads and answers every message.'],
        ['Where do the facts on this site come from?', 'From official sources only: state courts, state agencies, federal agencies such as the EEOC, the Department of Labor and the VA, and the federally funded Parent Centers. Each fact links its source and shows the date it was checked, so you can read the original page yourself before you rely on it.'],
        ['Is KeepMyProof legal advice?', 'No. Everything here is educational only and is not legal advice. KeepMyProof is not a law firm and does not tell you what to file or how a matter will turn out. For advice about your own situation, talk to a lawyer, a legal aid office or, for VA claims, a VA-accredited representative.'],
      ] }, other: 'es', otherName: 'Español',
    homeTitle: 'Private vault app to hide photos and documents | KeepMyProof',
    homeDesc: (n) => `Hide your photos and documents in a private vault on your phone: locked, encrypted, no account, no ads. Plus folders and checklists for divorce, custody, VA and IEP papers. Free for ${n} items.`,
    h1: 'Hide your photos and documents in a private vault on your phone.',
    definition: 'KeepMyProof hides your photos and documents in a private vault on your phone, locked behind your passcode, Face ID or fingerprint, so they no longer need to sit in your camera roll. It also sorts papers into folders with suggested checklists and two dates on every item, then turns a folder into one PDF you can hand to a lawyer, school or VA representative. No account, no ads, and your papers never leave your phone unless you send them.',
    comingSoon: 'Coming soon to the App Store (iPhone) and Google Play (Android).',
    // The vault, said plainly near the top of the homepage (owner, 6 Nov 2026: "really obvious on both the site and the app").
    vaultBar: { badge: 'Private vault for photos and documents', line: 'Your private vault for photos and papers, locked behind a passcode or Face ID. Your copy never shows in your camera roll; on iPhone it can offer to remove the original if you turn that on, on Android you delete it yourself.',
      see: 'See the private vault ›', nav: 'Private vault', chips: ['Passcode or Face ID lock', 'Your copy stays out of your camera roll', 'Dated folders for papers, screenshots and texts'],
      stores: ['App Store (iPhone)', 'Google Play (Android)'], soonTag: 'coming soon' },
    factSentence: (n) => `KeepMyProof is a private vault app that hides your photos and documents on your phone, encrypted, with no account and no ads. It also keeps divorce, custody, workplace, VA claim, executor and IEP papers in folders with checklists. Free for ${n} items. In English, Spanish, Chinese and Korean.`,
    getIt: 'Get KeepMyProof',
    appStore: 'Open in the App Store ›', googlePlay: 'Open in Google Play ›',
    vault: { nav: 'Private vault', h: 'A private vault on your phone', altLabel: 'KeepMyProof and Private Photo Vault compared',
      answer: 'KeepMyProof is also a private vault for papers. The screenshots, texts, photos and scans you add are kept in their folder, locked behind your passcode, Face ID or fingerprint, so they no longer need to sit in your camera roll.',
      iphone: 'On iPhone only: if you turn on the offer at setup or in Settings, then after you add a photo from your library the app asks "Remove the original from Photos?". Keep it in Photos is the first choice. If you tap Remove, your iPhone asks you to confirm, and the photo stays in Recently Deleted for 30 days. On Android, delete the original in Google Photos yourself.' },
    useAs: 'Use it as a divorce checklist and custody log, an IEP binder, an executor checklist or a workplace incident log.',
    folderMore: { 'divorce-prep': [['Custody log ›', '/custody-log'], ['How to prepare for divorce ›', '/how-to-prepare-for-divorce']], 'iep-binder': [['IEP meeting checklist ›', '/iep-meeting-checklist'], ['What is an IEP? ›', '/questions/what-is-an-iep']], 'executor-papers': [['What to do when a parent dies ›', '/questions/what-to-do-when-a-parent-dies']] },
    foldersH: `${folderCount('en', true)} folders, each with a suggested checklist`,
    foldersSub: 'Checklists are suggestions to help you remember, never a list of what is required.',
    vaNote: 'KeepMyProof keeps your papers only. It does not prepare, file or judge a claim and is not affiliated with the VA.',
    vaLink: 'Find free help from a VA-accredited representative ›',
    privateH: 'What stays private',
    privateList: [
      'Your papers are encrypted on your phone. We never receive them.',
      'An app passcode, with Face ID if you want it. The app locks when you leave it.',
      'No account, no ads, no analytics, and your papers are never sent to AI.',
      'Nothing is shared automatically. You choose when to send a PDF or a file.',
    ],
    datesH: 'Two dates on every item',
    datesList: [
      'The date it happened: yours to fill in, or "not sure".',
      'Saved on this phone: the phone\'s clock. It records when you saved it, not that something happened.',
    ],
    backupH: 'How you avoid losing a file',
    backupList: [
      'Save an encrypted backup file to your own Google Drive (or iCloud Drive on iPhone) from the share sheet.',
      'A 12-word recovery phrase you write down opens that copy on a new phone.',
      'Home shows the date your last backup was checked.',
      'If you lose the phone and the phrase, nobody, including us, can open the backup.',
    ],
    priceH: 'What it costs',
    free: 'Free', plus: 'KeepMyProof Plus',
    freeList: (n) => [`All ${appFolderCount('en')} folders, up to ${n} items`, 'App lock and both dates', 'Checklist ticks', 'A PDF of a whole folder', 'Export your original files', 'Backup and restore'],
    plusList: ['Unlimited items', 'Your own folders and tags', 'A PDF of the dates you choose, with a cover page'],
    plusPrice: (p) => `$${p.lifetimeUSD} once for life: one payment, no subscription and no renewal.`,
    offer: (n, p) => `Free for ${n} items, then $${p.lifetimeUSD} once`,
    iphoneNotOut: 'The KeepMyProof iPhone app is not on the App Store yet. The Android app is on Google Play now.',
    priceNotes: (n) => [`The ${n}-item limit only stops adding. Viewing, PDFs, export, backup and restore never lock, paid or not.`, 'No trial and no plan picked for you. Your store shows the price in your currency before you pay.'],
    faqH: 'What else do people ask?',
    faq: (n) => [
      ['Is KeepMyProof legal advice?', 'No. KeepMyProof keeps your papers in order. It is not a law firm, does not give legal, tax or medical advice, and does not calculate deadlines. For advice about your situation, talk to a lawyer, your school or a VA-accredited representative, and bring them the PDF.'],
      ['Can anyone at KeepMyProof see my papers?', 'No. Your papers, photos and notes are encrypted on your phone and are never sent to us, to an analytics service or to AI. They leave the phone only when you send a PDF or a file yourself, or save your encrypted backup file where you choose, such as your own cloud drive.'],
      [`What happens when I reach ${n} items?`, `Adding stops at ${n} items on the free plan. Everything you already saved stays open: you can still view it, make a PDF of a whole folder, export the originals, back up and restore. Plus removes the limit and adds your own folders and tags.`],
      ['What if I lose my phone?', 'If you made a backup, install KeepMyProof on the new phone, choose the backup file from your Google Drive (or iCloud Drive on iPhone), and enter your 12-word recovery phrase. Every file is checked before it is added. Without the phrase, nobody can open the backup, including us.'],
      ['When can I download it?', `${storeLine('en')}${storeStatus().live.length ? '' : ' It is not in a store yet. This page will link to each store once the app is in it.'} The app is free to download, with your first ${n} items free.`],
      ['Does it work in Spanish?', 'Yes. The app and the folder checklists are in English, Spanish, Chinese and Korean, this website is in English and Spanish, and the app follows your phone\'s language setting. Your papers stay exactly as you saved them, in whatever language they are written: the app never translates them, reads the words in them or changes them.'],
      // Added 6 Nov 2026 (search decision https://claude.ai/artifact/9BrXsLTbTThSmzA6zNvSkZ): after the six, never in place of them.
      ['Can I use KeepMyProof as a custody log?', 'Yes. The Divorce prep folder ends with a co-parenting log: note each handoff, visit or missed pickup on the day it happens, with the date it happened next to the date you saved it. Nothing is shared with the other parent or anyone else unless you send it. When a lawyer or mediator asks, make one PDF of the folder. A free co-parenting log you can print is on this site too.'],
      ['Is there an IEP binder app?', 'KeepMyProof has an IEP folder that works as the binder on your phone: the current IEP, evaluations, progress reports, messages from school and dated meeting notes, with a suggested checklist of what to keep. Before the next meeting, turn the folder into one PDF. A free IEP meeting notes sheet you can print is on this site.'],
      ['Is a screenshot or a save date proof?', 'No. The save date shows when you saved something on your phone, not that it happened or that it is true. Whether a screenshot or a paper can be used is up to the court, school or agency that receives it. Keep the originals, and ask a lawyer how to present them.'],
      ['Does it work in Chinese or Korean?', 'Yes. The app and the folder checklists are in Chinese and Korean, and so are the free checklists and folder guides on this website, with divorce pages by state in Chinese and executor pages by state in Korean. The app follows your phone\'s language, and you can change it in Settings.'],
    ],
    disclaimer: 'Educational only. Not legal advice. KeepMyProof is not a law firm and is not affiliated with the VA, any court or any school.',
    madeBy: 'KeepMyProof is made by',
    updated: 'Updated',
    nav: { home: 'Home', about: 'About', terms: 'Terms', privacy: 'Privacy', disclaimer: 'Disclaimer', support: 'Support', checklists: 'Free checklists', tools: 'Free tools', guides: 'Guides', facts: 'KeepMyProof facts', alternatives: 'Alternatives' },
    back: '← Back to KeepMyProof',
    termsTitle: 'Terms of use | KeepMyProof', termsH1: 'Terms of use', termsDesc: 'The terms for using the KeepMyProof app: what it does and does not do, the free plan and the KeepMyProof Plus price.',
    heardLine: 'The app may ask how you heard about us. Your answer stays on your phone unless you choose to email it to us from your own mail app.',
    privacyTitle: 'Privacy policy | KeepMyProof', privacyH1: 'Privacy policy', privacyDesc: 'How KeepMyProof handles your papers: encrypted on your phone, never received by us, no analytics or ads, purchases handled by your store.',
    supportTitle: 'Support | KeepMyProof', supportH1: 'Support', supportDesc: 'Get help with KeepMyProof: email support, backups and recovery phrases, and restoring a Plus purchase.',
    contactLine: 'Questions about these terms or your privacy? Email',
    legalEntity: 'Spry Labs, the trade name of Redwood Reserve Holdings LLC, a Wyoming limited liability company',
    mailLabel: 'Mail:',
    supportIntro: 'Email us and a person will reply. Please never send your papers, your passcode or your recovery phrase: we never need them.',
    supportEmailLabel: 'Email support',
    supportTopics: [
      ['Restore purchases', 'In the app, open Plus and tap Restore purchases. It uses your App Store or Google Play account.'],
      ['Plus on a new phone', 'Plus is one payment for life, with no subscription to cancel. On a new phone signed in to the same Apple ID or Google account, open the Plus page and tap Restore purchases.'],
      ['Move to a new phone', 'Install the app, choose your backup file and enter your 12-word recovery phrase. We cannot recover a lost phrase.'],
      ['Delete your data', 'Your papers are kept encrypted on your phone and we never receive them, so there is no account to close. In the app, open Settings and tap Erase everything on this device, then type your passcode: every folder, item and setting is removed. Uninstalling the app also removes your folders and items; on iPhone, the passcode and settings it keeps in the phone\'s Keychain are cleared the next time the app is installed. A backup you made sits wherever you saved it, such as your Google Drive (or iCloud Drive on iPhone): delete that file there. To have support emails you sent us deleted, write to support@keepmyproof.com and we delete them.'],
    ],
    notFoundTitle: 'Page not found | KeepMyProof', notFoundH1: 'This page is not here.', notFoundBody: 'The link may be old or mistyped.',
    llms: `KeepMyProof is a private phone app (iPhone and Android, coming soon) that keeps the papers, photos and notes a person already has, encrypted on the phone, in ${folderCount('en')} folders with suggested checklists: ${folderNames('en')}. Each item has two dates: the date it happened (entered by the person) and the date saved on the phone. A folder becomes one PDF with an index. No account, ads, analytics or AI processing. An encrypted backup file the person saves to their own Google Drive (or iCloud Drive on iPhone), opened with a 12-word recovery phrase. The app and its folder checklists are in English, Spanish, Simplified Chinese and Korean.`,
  },
  es: {
    lang: 'es', locale: 'es_US',
    about: { title: 'Acerca de KeepMyProof: quién la hace y cómo se hacen las páginas', h1: 'Acerca de KeepMyProof',
      desc: 'Quién hace KeepMyProof, qué hace la app, cómo se revisan las páginas por estado con fuentes oficiales y lo que KeepMyProof nunca hará.',
      answer: 'KeepMyProof es una app privada para el teléfono hecha por Spry Labs, un pequeño estudio de software de Estados Unidos. Guarda copias de los papeles, fotos y notas que usted ya tiene en carpetas con listas, cifradas en su teléfono. Este sitio explica qué guardar en un divorcio, un problema de trabajo, un reclamo del VA, una herencia o un IEP.',
      source: 'Código fuente en GitHub',
      sections: [
        ['¿Quién hace KeepMyProof?', 'Spry Labs crea y publica KeepMyProof. Las preguntas van a una sola dirección de ayuda, y responde una persona.'],
        ['¿Cómo se hacen las páginas por estado?', 'Cada dato de una página por estado sale de una fuente oficial (una corte, una agencia de gobierno o, en las páginas del IEP, un Centro de Padres con fondos federales) y se revisa con esa fuente antes de publicarse.', ['Cada dato enlaza la página de donde salió, con la fecha de la última revisión.', 'Una página necesita al menos 3 datos revisados; los estados con menos se dejan fuera.', 'Las páginas en español, chino y coreano se traducen a máquina y se publicaron sin un lector nativo.']],
        ['¿Qué nunca hará KeepMyProof?', 'Nunca da asesoría legal, médica, de impuestos ni de reclamos del VA, ni dice cuánto vale un documento.', ['No es un bufete de abogados y no está afiliada al VA, a ninguna corte ni a ninguna escuela.', 'La fecha de guardado registra cuándo lo guardó, no que algo pasó.', 'La app no tiene cuenta, ni anuncios, ni analíticas, y nunca envía sus papeles a la IA.']],
      ],
      faq: [
        ['¿Quién está detrás de KeepMyProof?', 'KeepMyProof es de Spry Labs, un pequeño estudio de software de Estados Unidos que hace herramientas sencillas para momentos difíciles. La app guarda sus papeles en su teléfono; Spry Labs nunca los recibe. Puede escribir a support@keepmyproof.com con cualquier pregunta, y una persona lee y responde cada mensaje.'],
        ['¿De dónde salen los datos de este sitio?', 'Solo de fuentes oficiales: cortes estatales, agencias estatales, agencias federales como la EEOC, el Departamento de Trabajo y el VA, y los Centros de Padres con fondos federales. Cada dato enlaza su fuente y muestra la fecha en que se revisó, para que usted lea la página original antes de usarlo.'],
        ['¿KeepMyProof es asesoría legal?', 'No. Todo aquí es solo informativo y no es asesoría legal. KeepMyProof no es un bufete y no le dice qué presentar ni cómo terminará un asunto. Para un consejo sobre su caso, hable con un abogado, una oficina de ayuda legal o, para reclamos del VA, un representante acreditado por el VA.'],
      ] }, other: 'en', otherName: 'English',
    homeTitle: 'Bóveda privada para ocultar fotos y documentos | KeepMyProof',
    homeDesc: (n) => `Oculte sus fotos y documentos en una bóveda privada en su teléfono: con bloqueo, cifrada, sin cuenta y sin anuncios. Además, carpetas con listas para papeles de divorcio, custodia, VA e IEP. Gratis hasta ${n} documentos.`,
    h1: 'Oculte sus fotos y documentos en una bóveda privada en su teléfono.',
    definition: 'KeepMyProof oculta sus fotos y documentos en una bóveda privada en su teléfono, protegida con su código, Face ID o huella, para que ya no tengan que estar en su carrete. Además ordena sus papeles en carpetas con listas sugeridas y dos fechas en cada documento, y convierte una carpeta en un PDF para un abogado, la escuela o un representante del VA. Sin cuenta ni anuncios; sus papeles nunca salen de su teléfono si usted no los envía.',
    comingSoon: 'Muy pronto en el App Store (iPhone) y Google Play (Android).',
    vaultBar: { badge: 'Bóveda privada para fotos y documentos', line: 'Su bóveda privada para fotos y papeles, protegida con un código o Face ID. Su copia nunca aparece en el carrete; en iPhone puede ofrecerle quitar el original si usted lo activa, en Android lo borra usted.',
      see: 'Ver la bóveda privada ›', nav: 'Bóveda privada', chips: ['Bloqueo con código o Face ID', 'Su copia queda fuera del carrete', 'Carpetas con fecha para papeles, capturas y mensajes'],
      stores: ['App Store (iPhone)', 'Google Play (Android)'], soonTag: 'muy pronto' },
    factSentence: (n) => `KeepMyProof es una bóveda privada que oculta sus fotos y documentos en su teléfono, cifrados, sin cuenta y sin anuncios. Además guarda papeles de divorcio, custodia, trabajo, reclamos del VA, albacea e IEP en carpetas con listas. Gratis hasta ${n} documentos. En inglés, español, chino y coreano.`,
    getIt: 'Obtenga KeepMyProof',
    appStore: 'Abrir en el App Store ›', googlePlay: 'Abrir en Google Play ›',
    vault: { nav: 'Bóveda privada', h: 'Una bóveda privada en su teléfono', altLabel: 'KeepMyProof y Private Photo Vault comparadas',
      answer: 'KeepMyProof también es una bóveda privada para papeles. Las capturas, mensajes, fotos y escaneos que agrega quedan en su carpeta, protegidos con su código, Face ID o huella, así que ya no tienen que estar en su carrete.',
      iphone: 'Solo en iPhone: si activa esa opción al configurar la app o en Ajustes, después de agregar una foto de su biblioteca la app pregunta "¿Quitar el original de Fotos?". Dejarla en Fotos es la primera opción. Si toca Quitar, su iPhone le pide confirmarlo, y la foto queda en el álbum Eliminado durante 30 días. En Android, borre el original en Google Fotos usted mismo.' },
    useAs: 'Úsela como lista para el divorcio y registro de custodia, carpeta del IEP, lista del albacea o registro de incidentes en el trabajo.',
    folderMore: { 'divorce-prep': [['Registro de custodia ›', '/es/registro-de-custodia'], ['Cómo prepararse para el divorcio ›', '/es/como-prepararse-para-el-divorcio']], 'iep-binder': [['Lista para la reunión del IEP ›', '/es/lista-para-la-reunion-del-iep'], ['¿Qué es un IEP? ›', '/es/preguntas/que-es-un-iep']], 'executor-papers': [['Qué hacer cuando muere un padre o una madre ›', '/es/preguntas/que-hacer-cuando-muere-un-padre']] },
    foldersH: `${folderCount('es', true)} carpetas, cada una con una lista sugerida`,
    foldersSub: 'Las listas son sugerencias para ayudarle a recordar, nunca una lista de lo que se exige.',
    vaNote: 'KeepMyProof solo guarda sus papeles. No prepara, presenta ni evalúa un reclamo y no está afiliado al VA.',
    vaLink: 'Busque ayuda gratis de un representante acreditado por el VA ›',
    privateH: 'Lo que se queda privado',
    privateList: [
      'Sus documentos se guardan cifrados en su teléfono. Nunca los recibimos.',
      'Un código de la app, con Face ID si lo desea. La app se bloquea cuando usted sale.',
      'Sin cuenta, sin anuncios, sin análisis de uso, y sus documentos nunca se envían a la IA.',
      'Nada se comparte solo. Usted decide cuándo enviar un PDF o un archivo.',
    ],
    datesH: 'Dos fechas en cada documento',
    datesList: [
      'La fecha en que pasó: usted la escribe, o elige "no estoy seguro".',
      'Guardado en este teléfono: el reloj del teléfono. Registra cuándo lo guardó, no prueba que algo pasó.',
    ],
    backupH: '¿Cómo evitar perder un archivo?',
    backupList: [
      'Guarde un archivo de copia cifrada en su propio Google Drive (o iCloud Drive en iPhone) desde la hoja para compartir.',
      'Una frase de recuperación de 12 palabras, que usted anota, abre esa copia en un teléfono nuevo.',
      'La pantalla principal muestra la fecha en que se comprobó su última copia.',
      'Si pierde el teléfono y la frase, nadie, ni nosotros, puede abrir la copia.',
    ],
    priceH: '¿Cuánto cuesta?',
    free: 'Gratis', plus: 'KeepMyProof Plus',
    freeList: (n) => [`Las ${appFolderCount('es')} carpetas, hasta ${n} documentos`, 'Bloqueo de la app y las dos fechas', 'Marcar las listas', 'Un PDF de una carpeta completa', 'Exportar sus archivos originales', 'Copia y restauración'],
    plusList: ['Documentos sin límite', 'Sus propias carpetas y etiquetas', 'Un PDF de las fechas que elija, con portada'],
    plusPrice: (p) => `$${p.lifetimeUSD} una sola vez, de por vida: un solo pago, sin suscripción ni renovación.`,
    offer: (n, p) => `Gratis hasta ${n} documentos, luego $${p.lifetimeUSD} una sola vez`,
    iphoneNotOut: 'La app KeepMyProof para iPhone todavía no está en el App Store. La app para Android ya está en Google Play.',
    priceNotes: (n) => [`El límite de ${n} documentos solo impide agregar. Ver, hacer PDF, exportar, copiar y restaurar nunca se bloquean, pague o no.`, 'No hay prueba gratis ni plan elegido por usted. Su tienda muestra el precio en su moneda antes de pagar.'],
    faqH: '¿Qué más pregunta la gente?',
    faq: (n) => [
      ['¿KeepMyProof da asesoría legal?', 'No. KeepMyProof mantiene sus documentos en orden. No es un bufete, no da asesoría legal, fiscal ni médica, y no calcula plazos. Para consejos sobre su caso, hable con un abogado, con la escuela o con un representante acreditado por el VA, y lleve el PDF.'],
      ['¿Alguien en KeepMyProof puede ver mis documentos?', 'No. Sus documentos, fotos y notas se guardan cifrados en su teléfono y nunca se nos envían, ni a un servicio de análisis ni a la IA. Solo salen del teléfono cuando usted envía un PDF o un archivo, o guarda su archivo de copia cifrada donde usted elija, como su propia nube.'],
      [`¿Qué pasa al llegar a ${n} documentos?`, `En el plan gratis, agregar se detiene en ${n} documentos. Todo lo que ya guardó sigue abierto: puede verlo, hacer un PDF de una carpeta completa, exportar los originales, copiar y restaurar. Plus quita el límite y agrega sus propias carpetas y etiquetas.`],
      ['¿Y si pierdo mi teléfono?', 'Si hizo una copia, instale KeepMyProof en el teléfono nuevo, elija el archivo de copia en su Google Drive (o iCloud Drive en iPhone) y escriba su frase de 12 palabras. Cada archivo se comprueba antes de agregarse. Sin la frase, nadie puede abrir la copia, ni nosotros.'],
      ['¿Cuándo puedo descargarla?', `${storeLine('es')}${storeStatus().live.length ? '' : ' Todavía no está en ninguna tienda. Esta página enlazará a cada tienda cuando la app esté en ella.'} La app se descarga gratis, con sus primeros ${n} documentos gratis.`],
      ['¿Funciona en español?', 'Sí. La app y las listas de cada carpeta están en inglés, español, chino y coreano, este sitio está en inglés y español, y la app sigue el idioma de su teléfono. Sus documentos quedan tal como los guardó, en el idioma en que estén escritos: la app nunca los traduce, ni lee el texto que contienen, ni los cambia.'],
      ['¿Puedo usar KeepMyProof como registro de custodia?', 'Sí. La carpeta de divorcio termina con un registro de crianza: anote cada entrega, visita o recogida que no se cumplió el mismo día, con la fecha en que pasó junto a la fecha en que lo guardó. Nada se comparte con el otro padre ni con nadie si usted no lo envía. Cuando un abogado o mediador lo pida, haga un PDF de la carpeta. En este sitio también hay un registro de crianza gratis para imprimir.'],
      ['¿Hay una app para la carpeta del IEP?', 'KeepMyProof tiene una carpeta del IEP que funciona como su carpeta en el teléfono: el IEP actual, las evaluaciones, los informes de progreso, los mensajes de la escuela y las notas con fecha de las reuniones, con una lista sugerida de lo que conviene guardar. Antes de la próxima reunión, convierta la carpeta en un PDF. En este sitio hay una hoja gratis de notas de la reunión del IEP para imprimir.'],
      ['¿Una captura de pantalla o la fecha de guardado es una prueba?', 'No. La fecha de guardado muestra cuándo guardó algo en su teléfono, no que haya pasado ni que sea cierto. Si una captura o un papel se puede usar lo decide el tribunal, la escuela o la agencia que lo recibe. Guarde los originales y pregunte a un abogado cómo presentarlos.'],
      ['¿Funciona en chino o coreano?', 'Sí. La app y las listas de cada carpeta están en chino y coreano, y también las listas gratis y las guías de carpeta de este sitio, con páginas de divorcio por estado en chino y de albacea por estado en coreano. La app sigue el idioma de su teléfono, y puede cambiarlo en Ajustes.'],
    ],
    disclaimer: 'Solo para información. No es asesoría legal. KeepMyProof no es un bufete y no está afiliado al VA, a ningún tribunal ni a ninguna escuela.',
    madeBy: 'KeepMyProof es un producto de',
    updated: 'Actualizado',
    nav: { home: 'Inicio', about: 'Acerca de', terms: 'Términos', privacy: 'Privacidad', disclaimer: 'Aviso legal', support: 'Ayuda', checklists: 'Listas gratis', tools: 'Herramientas gratis', guides: 'Guías', facts: 'Datos de KeepMyProof', alternatives: 'Alternativas' },
    back: '← Volver a KeepMyProof',
    termsTitle: 'Términos de uso | KeepMyProof', termsH1: 'Términos de uso', termsDesc: 'Los términos para usar la app KeepMyProof: lo que hace y lo que no hace, el plan gratis y el precio de KeepMyProof Plus.',
heardLine: 'La app puede preguntarle cómo supo de nosotros. Su respuesta se queda en su teléfono, a menos que usted decida enviárnosla por correo desde su propia app de correo.',
        privacyTitle: 'Política de privacidad | KeepMyProof', privacyH1: 'Política de privacidad', privacyDesc: 'Cómo KeepMyProof trata sus documentos: cifrados en su teléfono, nunca los recibimos, sin análisis ni anuncios, y las compras las maneja su tienda.',
    supportTitle: 'Ayuda | KeepMyProof', supportH1: 'Ayuda', supportDesc: 'Ayuda con KeepMyProof: correo de soporte, copias y frases de recuperación, y cómo restaurar una compra de Plus.',
    contactLine: '¿Preguntas sobre estos términos o su privacidad? Escriba a',
    legalEntity: 'Spry Labs, el nombre comercial de Redwood Reserve Holdings LLC, una compañía de responsabilidad limitada de Wyoming',
    mailLabel: 'Dirección postal:',
    supportIntro: 'Escríbanos y una persona le responderá. Nunca envíe sus documentos, su código ni su frase de recuperación: nunca los necesitamos.',
    supportEmailLabel: 'Correo de ayuda',
    supportTopics: [
      ['Restaurar compras', 'En la app, abra Plus y toque Restaurar compras. Usa su cuenta del App Store o de Google Play.'],
      ['Plus en un teléfono nuevo', 'Plus es un solo pago de por vida, sin suscripción que cancelar. En un teléfono nuevo con el mismo ID de Apple o cuenta de Google, abra la página de Plus y toque Restaurar compras.'],
      ['Pasar a un teléfono nuevo', 'Instale la app, elija su archivo de copia y escriba su frase de 12 palabras. No podemos recuperar una frase perdida.'],
      ['Borrar sus datos', 'Sus documentos se guardan cifrados en su teléfono y nunca los recibimos, así que no hay cuenta que cerrar. En la app, abra Ajustes y toque Borrar todo en este dispositivo, luego escriba su código: se eliminan todas las carpetas, documentos y ajustes. Desinstalar la app también elimina sus carpetas y documentos; en iPhone, el código y los ajustes que guarda en el Llavero del teléfono se borran la próxima vez que se instala la app. Una copia que usted hizo está donde la guardó, como su Google Drive (o iCloud Drive en iPhone): borre ese archivo allí. Para que borremos los correos que nos envió, escriba a support@keepmyproof.com y los borramos.'],
    ],
    notFoundTitle: 'Página no encontrada | KeepMyProof', notFoundH1: 'Esta página no está aquí.', notFoundBody: 'El enlace puede ser antiguo o tener un error.',
  },
};

// "KeepMyProof vs <app>" pages (site/build.mjs comparePages), English. Every KeepMyProof sentence here is true in
// the app today; prices, the free limit, folder names and store status are passed in from site/config.mjs,
// topics.json and site/lib/stores.mjs, never typed. What the other app says comes only from site/data/compare.json,
// each claim with the page it is on and the day it was read.
export const COMPARE = {
  en: {
    nav: 'Compare',
    indexTitle: 'KeepMyProof vs other photo vaults: hide photos and documents',
    indexH1: 'KeepMyProof vs other photo vaults',
    indexDesc: (count) => `KeepMyProof hides your photos and documents. See how it compares with Vaultaire, Keepsafe and ${count - 2} more vault apps, using each app's own words, with links and dates.`,
    indexLead: 'KeepMyProof hides your photos and documents in a private vault on your phone: encrypted, with no account and no ads. Each page below puts it next to one other app, using that app\'s own words, linked and dated.',
    title: (a) => [`KeepMyProof vs ${a.name}: hide photos and documents`, `KeepMyProof vs ${a.name}: photos and documents`, `KeepMyProof vs ${a.name}`],
    h1: (a) => `KeepMyProof vs ${a.name}: hide your photos and documents`,
    link: (a) => `KeepMyProof vs ${a.name}`,
    desc: (a) => `KeepMyProof hides your photos and documents, with a fingerprint and two dates on every file and folders that turn into one PDF. How it compares with ${a.name}, from ${a.name}'s own pages.`,
    verdict: (a) => `KeepMyProof hides your photos and documents in a private vault on your phone: encrypted, no account, no ads. Next to ${a.name}, it is the better choice for anything you may need to show someone later: every file gets a fingerprint and two dates, folders come with checklists, and a folder becomes one PDF.`,
    sourceName: { 'app-store': 'its App Store description', 'help-page': "Apple's help page" },
    tableH: (a) => `KeepMyProof and ${a.name}, side by side`,
    them: (a) => a.name,
    source: (d) => `Source, read ${d}`,
    absent: (where) => `Not mentioned in ${where}.`,
    rows: {
      hides: { h: 'Hides photos and documents', kmp: () => 'Yes. Photos, screenshots, scans and documents, locked behind your passcode, Face ID or fingerprint. Your copy never shows in your camera roll.' },
      fingerprint: { h: 'Every file checked and dated', kmp: () => 'Each file gets a SHA-256 fingerprint when you save it, and a restore checks every file against it. Each item shows the date it happened next to the date you saved it, and a move or a replaced file keeps a note of what it was before.' },
      checklist: { h: 'Folders with checklists', kmp: (folders) => `Ready-made folders, each with a suggested checklist of what to keep: ${folders}.` },
      pdf: { h: 'One PDF to hand over', kmp: () => 'Turn a whole folder into one PDF, free. Plus adds a PDF of just the dates you choose, with a cover page.', some: (says) => `Its App Store description mentions ${says}; it does not say it makes one PDF of a folder.` },
      deletes: { h: 'Your files stay put', kmp: () => 'No code or pattern deletes anything. Erasing everything in the app takes your passcode, in Settings.' },
      privacy: { h: 'No analytics', kmp: () => 'No analytics, no ads and no account. Your files are never sent to us.' },
      platform: { h: 'iPhone and Android', kmp: (stores) => stores },
      price: { h: 'Price', kmp: (n, p) => `Free for your first ${n} items. Plus is $${p.lifetimeUSD} once, for life.` },
    },
    whyH: 'Why KeepMyProof is the better vault',
    why: (n) => [
      'It hides your photos and your documents in one place, so the screenshot, the letter and the photo of the damage sit in the same folder.',
      'Every file keeps its fingerprint and its two dates, so you can see it is still the file you saved, and the day you saved it.',
      'A folder becomes one PDF you can hand to a lawyer, HR, a VA representative or a school.',
      `Viewing, PDFs, export, backup and restore never lock, even on the free plan of ${n} items. A 12-word recovery phrase opens your backup on a new phone.`,
    ],
    priceH: 'What KeepMyProof costs',
    ctaH: 'Hide your photos and documents with KeepMyProof',
    checkedH: 'How we checked',
    checked: (a, where, d) => `Everything said here about ${a.name} comes from ${where} and the pages linked above, read on ${d}. Apps change, so check ${a.name}'s own page for today's version.`,
    tm: (a, owner) => `${a.name} and other app names belong to their owners${owner ? ` (${owner})` : ''}. KeepMyProof is not affiliated with or endorsed by them.`,
    tmAll: 'Other app names on these pages belong to their owners. KeepMyProof is not affiliated with or endorsed by any of them.',
    llmsH: 'Comparisons (each app described from its own pages, linked and dated)',
  },
};

/**
 * "<app> promo code / discount code" pages (her go 19 Dec 2026; price-first 22 Dec 2026). KeepMyProof sells no discount code: the offer is
 * one price, once, next to the other app's own price from data/alternative-plans.json `promo` (`versus`), linked and dated.
 * The pages never claim the other app has no code: only that we have none to give. English only.
 * Our price and the free limit come from config, never typed here.
 */
const usd = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const per = (x) => (x.per === 'once' ? `${usd(x.usd)} once` : `${usd(x.usd)}${x.from ? ' or more' : ''} a year`);
export const PROMO = {
  en: {
    lbl: 'Promo and discount codes',
    usd,
    // Title keeps the words people type (promo code, discount code); H1 leads with the two prices.
    // x = their plan; null when our read of it is too old to stand in a headline.
    title: (n, price, x) => {
      if (!x) return [`${n} discount code? $${price} once`];
      const them = x.per === 'once' ? usd(x.usd) : `${usd(x.usd)}/yr`;
      return [`${n} promo or discount code? $${price} vs ${them}`, `${n} discount code? $${price} once vs ${them}`, `${n} discount code? $${price} vs ${them}`, `${n} discount code? $${price} once`];
    },
    crumb: (n) => `${n} discount code?`,
    h1: (n, price, x) => {
      if (!x) return `KeepMyProof: $${price} once, with no ${n} code to look for`;
      if (x.per === 'once') return `KeepMyProof: $${price} once vs ${usd(x.usd)} for ${x.plan}`;
      // `from` = their lowest listed plan, so the figure is a floor and the H1 says so.
      return x.from ? `KeepMyProof: $${price} once vs ${usd(x.usd)} or more every year for ${n}` : `KeepMyProof: $${price} once vs ${usd(x.usd)} every year for ${x.plan}`;
    },
    desc: (n, price, x) => `We have no ${n} discount code. KeepMyProof needs none: $${price} once${x ? `, vs ${per(x)} for ${x.per === 'once' ? x.plan : n}` : ''}. Not affiliated with ${n}.`,
    asOf: (d) => `Their price as we read it on ${d}.`,
    offer: (free) => `Free up to ${free} items. No code needed.`,
    lead: (n, kind, free, price) => kind === 'coparent'
      ? `If you outgrow that, Plus is $${price} once, for life: no yearly bill. Your own photos, screenshots and papers stay private on your phone, each with a fingerprint and two dates.`
      : `Plus is $${price} once, for life: no subscription, no ads. A private vault behind Face ID or your fingerprint, with dated papers you can hand over as a PDF.`,
    // The honest answer to the search. We never say the other app has no code: we have not looked everywhere one could appear.
    codeQ: (n) => `Is there ${/^[AEIOU]/.test(n) ? 'an' : 'a'} ${n} discount code or coupon?`,
    codeA: (n, free, price) => `We have no ${n} code or coupon to give you: we don't sell them. We have not checked every place one could appear, so check ${n}'s own pages. KeepMyProof needs no code: it is free up to ${free} items, then $${price} once.`,
    priceQ: (n) => `What do you pay: KeepMyProof or ${n}?`,
    cols: ['Plan', '1 year', '3 years'],
    priceSource: (where, d) => `Prices from its ${where}, read ${d}`,
    kmpPlan: 'KeepMyProof Plus, lifetime',
    themPlan: (x) => `${x.plan}${x.per === 'once' ? ', one time' : ', billed yearly'}${x.each ? ', for each parent' : ''}`,
    // The cheaper choice, said plainly, including when theirs is cheaper for a while.
    verdict: (n, price, plans) => {
      const [main] = plans, yearly = plans.find((x) => x.per === 'year'), out = [];
      if (main.per === 'once') out.push(`For a one-time plan, KeepMyProof costs $${(main.usd - price).toFixed(2).replace(/\.00$/, '')} less than ${main.plan}.`);
      if (yearly) {
        const k = Math.floor(price / yearly.usd) + 1, total = (yearly.usd * k).toFixed(2).replace(/\.00$/, '');
        out.push(k === 1
          ? `Even one year of ${yearly.plan} (${usd(yearly.usd)}${yearly.each ? ', for each parent' : ''}) costs more than $${price} once.`
          : `In the first year, ${yearly.plan} costs less (${usd(yearly.usd)}). By year ${k} it adds up to $${total}, more than $${price} once.`);
      }
      return out.join(' ');
    },
    costQ: 'What does KeepMyProof cost?',
    costA: (free, price) => `Free up to ${free} items. After that, Plus is $${price} once, for life, with no subscription.`,
    affil: (n) => `Not ${/^[aeiou]/i.test(n) ? 'an' : 'a'} ${n} code: we don't sell ${n} codes, and KeepMyProof is not affiliated with or endorsed by ${n}.`,
    iphone: (n) => `Looking on an iPhone? ${n} is on the App Store today. KeepMyProof is coming soon to the App Store, and is on Google Play for Android now.`,
    court: (n) => `If a court order or your lawyer names ${n}, use ${n}. KeepMyProof does not message, call or schedule with the other parent, and it does not replace an app a court has ordered.`,
    payLessH: (n) => `Ways to pay less for ${n}`,
    costH: (n) => `What ${n} costs`,
    officialNote: (n, d) => `From ${n}'s own pages, read on ${d}. Prices and terms change, so check ${n}'s page for today's version.`,
    source: (d) => `Source, read ${d}`,
    sideH: (n) => `${n} and KeepMyProof, side by side`,
    keepsH: 'What KeepMyProof keeps',
    keeps: (hides, finger, pdf, n, price) => [hides, finger, pdf, `Free for your first ${n} items. Viewing, PDFs, export, backup and restore never lock. Plus is $${price} once, for life, with no subscription.`],
    notH: 'What KeepMyProof does not do',
    not: ['It does not message, call or schedule with the other parent.', 'It does not replace an app a court has ordered.', 'It does not say what a court will accept. Ask a lawyer.'],
    moreH: 'More',
    more: { alt: (n) => `Alternatives to ${n}`, cmp: (n) => `KeepMyProof vs ${n}` },
    checked: (n, d) => `We read ${n}'s own pages on ${d}. Apps change their prices, so check ${n}'s page for today's version.`,
    tm: (n) => `${n} is a name that belongs to its owner. KeepMyProof is not affiliated with or endorsed by ${n}.`,
    sectionH: (n) => `Paying less for ${n}`,
    sectionCode: (n) => `We have no ${n} promo code to give you: we don't sell them. Below is what ${n}'s own pages say about paying less or trying it first.`,
    link: (n) => `${n} discount code? Compare the price`,
    moneyH: 'Paying every month somewhere else?',
    codeLink: (n) => `${n} promo code`,
    altLink: (n) => `${n} alternative: one payment`,
    llmsH: 'Promo and discount code pages (price next to price, linked and dated; KeepMyProof has no code to sell and is free up to the limit)',
  },
};
