// Approved screen wording. One entry per language, in LANGS order: English, US Spanish (usted),
// Simplified Chinese (zh-Hans, 您) and Korean (ko), all written for US residents. All four launch as
// written, without a native reader (owner ruling 2 Nov 2026; topics.json language_status).
import { LANGS, type Lang } from "./core/model";
export const strings = {
  "canKeep": [
    "What you can keep here",
    "Lo que puede guardar aquí",
    "可以在这里保存什么",
    "여기에 보관할 수 있는 것"
  ],
  "keepLetters": [
    "Letters and papers",
    "Cartas y papeles",
    "信件和文件",
    "편지와 서류"
  ],
  "keepTexts": [
    "Screenshots of texts",
    "Capturas de mensajes de texto",
    "短信截图",
    "문자 메시지 캡처"
  ],
  "keepBills": [
    "Bills and receipts",
    "Facturas y recibos",
    "账单和收据",
    "청구서와 영수증"
  ],
  "keepPhotos": [
    "Photos of damage or things",
    "Fotos de daños o de cosas",
    "损坏或物品的照片",
    "파손이나 물건 사진"
  ],
  "keepNotes": [
    "Notes of what happened, and when",
    "Notas de lo que pasó, y cuándo",
    "发生了什么、何时发生的笔记",
    "언제 무슨 일이 있었는지 적은 메모"
  ],
  "keepSchool": [
    "School and medical papers",
    "Papeles de la escuela y médicos",
    "学校和医疗文件",
    "학교와 병원 서류"
  ],
  "nothingYet": [
    "Nothing yet",
    "Nada todavía",
    "还没有内容",
    "아직 없음"
  ],
  "ticked1": [
    "1 line ticked",
    "1 línea marcada",
    "已勾选 1 行",
    "1줄 체크됨"
  ],
  "tickedN": [
    "{n} lines ticked",
    "{n} líneas marcadas",
    "已勾选 {n} 行",
    "{n}줄 체크됨"
  ],
  "items1": [
    "1 item",
    "1 documento",
    "1 项",
    "1개 항목"
  ],
  "itemsN": [
    "{n} items",
    "{n} documentos",
    "{n} 项",
    "{n}개 항목"
  ],
  "makeOwn": [
    "Make your own folder",
    "Haga su propia carpeta",
    "建立自己的文件夹",
    "나만의 폴더 만들기"
  ],
  "makeOwnSub": [
    "For anything the folders above don't cover",
    "Para lo que no cubren las carpetas de arriba",
    "存放上面文件夹以外的任何内容",
    "위 폴더에 맞지 않는 모든 것"
  ],
  "plusTag": [
    "Plus",
    "Plus",
    "Plus",
    "Plus"
  ],
  "byPaper": [
    "Ticked when you added a paper",
    "Marcada al agregar un documento",
    "添加文件时已自动勾选",
    "서류를 추가할 때 체크됨"
  ],
  "byHand": [
    "You ticked this",
    "Usted la marcó",
    "您手动勾选的",
    "직접 체크함"
  ],
  "addLine": [
    "+ Add a line",
    "+ Agregar una línea",
    "+ 添加一行",
    "+ 줄 추가"
  ],
  "lineName": [
    "Name the line",
    "Nombre de la línea",
    "这一行的名称",
    "줄 이름"
  ],
  "saveLine": [
    "Add this line ›",
    "Agregar esta línea ›",
    "添加这一行 ›",
    "이 줄 추가 ›"
  ],
  "LINE_EMPTY": [
    "Give the line a name first.",
    "Primero póngale un nombre a la línea.",
    "请先给这一行起个名称。",
    "먼저 줄 이름을 입력하세요."
  ],
  "NO_ORIGINALS": [
    "This selection has notes only. Make a PDF to save them.",
    "Esta selección solo tiene notas. Haga un PDF para guardarlas.",
    "所选内容只有笔记。请制作 PDF 来保存。",
    "선택한 항목에는 메모만 있어요. PDF로 만들어 저장하세요."
  ],
  "loading": [
    "Opening your vault…",
    "Abriendo su bóveda…",
    "正在打开您的保险箱…",
    "금고를 여는 중…"
  ],
  "firstTitle": [
    "The deposit. The unpaid hours. Have your proof ready before anyone argues.",
    "El depósito. Las horas sin pagar. Tenga su prueba lista antes de que alguien discuta.",
    "押金。没付的工时。在有人争辩之前，先把证据准备好。",
    "보증금. 못 받은 근무 시간. 누가 따지기 전에 증거를 준비해 두세요."
  ],
  "vaultTitle": [
    "Your private vault for photos and documents",
    "Su bóveda privada para fotos y documentos",
    "您的私密保险箱，存放照片和文件",
    "사진과 서류를 위한 나만의 비공개 금고"
  ],
  "vaultLock": [
    "Locked with your passcode or {bio}. The vault locks a copy of each photo you add. The original stays in Photos until you delete it.",
    "Protegida con su código o {bio}. La bóveda guarda bajo llave una copia de cada foto que agregue. El original sigue en Fotos hasta que usted lo elimine.",
    "用密码或{bio}上锁。保险箱会锁住您添加的每张照片的副本。原图会一直留在“照片”中，直到您删除它。",
    "암호나 {bio}(으)로 잠겨요. 금고는 추가한 사진마다 사본을 잠가 보관해요. 원본은 직접 삭제하기 전까지 사진 앱에 남아 있어요."
  ],
  "vaultLockAndroid": [
    "Locked with your passcode or fingerprint. The vault locks a copy of each photo you add. The original stays in your Photos or Gallery app until you delete it there.",
    "Protegida con su código o huella digital. La bóveda guarda bajo llave una copia de cada foto que agregue. El original sigue en su app Fotos o Galería hasta que usted lo elimine allí.",
    "用密码或指纹上锁。保险箱会锁住您添加的每张照片的副本。原图会一直留在您的 Google 相册或图库应用中，直到您在那里删除它。",
    "암호나 지문으로 잠겨요. 금고는 추가한 사진마다 사본을 잠가 보관해요. 원본은 그 앱에서 직접 삭제하기 전까지 사진 앱이나 갤러리에 남아 있어요."
  ],
  "lockVault": [
    "Private vault",
    "Bóveda privada",
    "私密保险箱",
    "비공개 금고"
  ],
  "vaultSection": [
    "Vault",
    "Bóveda",
    "保险箱",
    "금고"
  ],
  "addPhotos": [
    "Add photos to your vault",
    "Agregar fotos a su bóveda",
    "把照片添加到保险箱",
    "금고에 사진 추가"
  ],
  "addPhotosSub": [
    "Photos and screenshots, kept private here.",
    "Fotos y capturas de pantalla, guardadas en privado aquí.",
    "照片和截图，私密保存在这里。",
    "사진과 스크린샷을 여기에 비공개로 보관해요."
  ],
  "addGo": [
    "Add ›",
    "Agregar ›",
    "添加 ›",
    "추가 ›"
  ],
  "photoCopy": [
    "Keeps a private copy here. On iPhone and iPad you can then remove the original from Photos.",
    "Guarda una copia privada aquí. En iPhone y iPad, después puede quitar el original de Fotos.",
    "在这里保存一份私密副本。在 iPhone 和 iPad 上，之后可以从“照片”中移除原图。",
    "여기에 비공개 사본을 보관해요. iPhone과 iPad에서는 그다음 사진 앱의 원본을 삭제할 수 있어요."
  ],
  "photoCopyAndroid": [
    "Keeps a private copy here. The original stays in your Photos or Gallery app. Delete it there if you want it gone.",
    "Guarda una copia privada aquí. El original sigue en su app Fotos o Galería. Bórrelo allí si quiere que desaparezca.",
    "在这里保存一份私密副本。原图仍在您的 Google 相册或图库应用中。如需删除，请在那里删除。",
    "여기에 비공개 사본을 보관해요. 원본은 사진 앱이나 갤러리에 그대로 남아 있어요. 없애려면 그 앱에서 삭제하세요."
  ],
  "androidOriginal": [
    "Photos you add also stay in Google Photos",
    "Las fotos que agregue también se quedan en Google Fotos",
    "您添加的照片也会保留在 Google 相册中",
    "추가한 사진은 Google 포토에도 그대로 남아 있어요"
  ],
  "androidOriginalHow": [
    "On Android this app cannot remove them for you. To remove one: open Google Photos or your Gallery app, tap the photo, then tap Delete. It stays in that app's Trash until you empty it.",
    "En Android esta app no puede quitarlas por usted. Para quitar una: abra Google Fotos o su app Galería, toque la foto y luego Eliminar. Se queda en la Papelera de esa app hasta que la vacíe.",
    "在 Android 上，本应用无法替您移除。要移除一张：打开 Google 相册或图库应用，点按照片，然后点按“删除”。它会留在该应用的回收站中，直到您清空回收站。",
    "Android에서는 이 앱이 대신 삭제할 수 없어요. 삭제하려면 Google 포토나 갤러리 앱을 열고 사진을 누른 뒤 삭제를 누르세요. 휴지통을 비울 때까지 그 앱의 휴지통에 남아 있어요."
  ],
  "noAccount": [
    "No account. No ads.",
    "Sin cuenta. Sin anuncios.",
    "无需账户。没有广告。",
    "계정 없음. 광고 없음."
  ],
  "start": [
    "Open the app and start.",
    "Abra la app y empiece.",
    "打开应用就能开始。",
    "앱을 열고 바로 시작하세요."
  ],
  "stays": [
    "Stays on this device",
    "Se queda en este dispositivo",
    "保存在这台设备上",
    "이 기기에 저장"
  ],
  "local": [
    "Locked and scrambled. What's in your vault leaves only when you send it or back it up.",
    "Bajo llave y cifrado. Lo que hay en su bóveda solo sale si usted lo envía o hace una copia.",
    "已上锁并加密。只有您自己发送或备份时，保险箱里的内容才会离开这台设备。",
    "잠금과 암호화로 보호돼요. 직접 보내거나 백업할 때만 금고 안의 것이 밖으로 나가요."
  ],
  "firstFree": [
    "Free for your first 25 items",
    "Gratis para sus primeros 25 documentos",
    "前 25 项免费",
    "처음 25개 항목은 무료"
  ],
  "five": [
    "All {n} folders, PDFs and backup included.",
    "Incluye las {n} carpetas, los PDF y la copia de seguridad.",
    "包含全部 {n} 个文件夹、PDF 和备份。",
    "{n}개 폴더, PDF, 백업이 모두 포함돼요."
  ],
  "lawFirm": [
    "Not a law firm. Not legal advice.",
    "No es un bufete ni da asesoría legal.",
    "不是律师事务所，不提供法律建议。",
    "법률 사무소가 아니며 법률 자문을 제공하지 않습니다."
  ],
  "step1": [
    "Step 1 of 4",
    "Paso 1 de 4",
    "第 1 步，共 4 步",
    "4단계 중 1단계"
  ],
  "step2": [
    "Step 2 of 4",
    "Paso 2 de 4",
    "第 2 步，共 4 步",
    "4단계 중 2단계"
  ],
  "back": [
    "← Back",
    "← Volver",
    "← 返回",
    "← 뒤로"
  ],
  "backTo": [
    "← Back to {folder}",
    "← Volver a {folder}",
    "← 返回{folder}",
    "← 뒤로: {folder}"
  ],
  "backHome": [
    "← Back to Home",
    "← Volver al inicio",
    "← 返回主页",
    "← 홈으로 돌아가기"
  ],
  "lockTitle": [
    "Choose a passcode for this app",
    "Elija un código para esta app",
    "为这个应用设置密码",
    "이 앱의 암호를 정하세요"
  ],
  "six": [
    "Six numbers. Use a different one from your device's, so someone who knows your device code can't open your vault.",
    "Seis números. Use uno distinto al del dispositivo, para que quien conozca ese código no pueda abrir su bóveda.",
    "六位数字。请使用和设备解锁密码不同的数字，这样知道您设备密码的人也打不开您的保险箱。",
    "숫자 여섯 자리예요. 기기 암호와 다른 숫자를 쓰세요. 그래야 기기 암호를 아는 사람도 금고를 열 수 없어요."
  ],
  "removeAsk": [
    "Remove the original from Photos?",
    "¿Quitar el original de Fotos?",
    "要从“照片”中移除原图吗？",
    "사진 앱에서 원본을 삭제할까요?"
  ],
  "removeWhy": [
    "Your copy is saved here. The original is still in Photos, where anyone who opens Photos can see it. If you remove it, your device asks you to confirm, and it stays in Recently Deleted for 30 days.",
    "Su copia está guardada aquí. El original sigue en Fotos, donde cualquiera que abra Fotos puede verlo. Si lo quita, su dispositivo le pedirá que lo confirme y quedará en el álbum Eliminado durante 30 días.",
    "您的副本已保存在这里。原图仍在“照片”中，任何打开“照片”的人都能看到。如果您移除它，设备会请您确认，照片会在“最近删除”中保留 30 天。",
    "사본은 여기에 저장되었습니다. 원본은 아직 사진 앱에 있어 사진 앱을 여는 누구나 볼 수 있습니다. 삭제하면 기기가 확인을 요청하며, 사진은 30일 동안 '최근 삭제된 항목'에 남습니다."
  ],
  "keepInPhotos": [
    "Keep it in Photos",
    "Dejarlo en Fotos",
    "保留在“照片”中",
    "사진 앱에 그대로 두기"
  ],
  "removeFromPhotos": [
    "Remove from Photos ›",
    "Quitar de Fotos ›",
    "从“照片”中移除 ›",
    "사진 앱에서 삭제 ›"
  ],
  "removedNotice": [
    "Removed from Photos. It stays in Recently Deleted for 30 days. Your copy is here.",
    "Se quitó de Fotos. Queda en el álbum Eliminado durante 30 días. Su copia está aquí.",
    "已从“照片”中移除。它会在“最近删除”中保留 30 天。您的副本在这里。",
    "사진 앱에서 삭제했습니다. 30일 동안 '최근 삭제된 항목'에 남습니다. 사본은 여기에 있습니다."
  ],
  "keptNotice": [
    "Still in Photos. Nothing was changed.",
    "Sigue en Fotos. No se cambió nada.",
    "仍在“照片”中。没有做任何更改。",
    "사진 앱에 그대로 있습니다. 아무것도 바뀌지 않았습니다."
  ],
  "removeSetting": [
    "After adding a photo, offer to remove it from Photos",
    "Después de agregar una foto, ofrecer quitarla de Fotos",
    "添加照片后，提供从“照片”中移除原图的选项",
    "사진을 추가한 뒤 사진 앱에서 삭제할지 묻기"
  ],
  "removeSettingHint": [
    "Nothing leaves Photos unless you tap Remove and confirm on this device.",
    "Nada sale de Fotos a menos que toque Quitar y lo confirme en este dispositivo.",
    "除非您点按“移除”并在此设备上确认，否则不会从“照片”中移除任何内容。",
    "'삭제'를 누르고 이 기기에서 확인하지 않으면 사진 앱에서 아무것도 삭제되지 않습니다."
  ],
  "biometrics": [
    "Also open with {bio}",
    "Abrir también con {bio}",
    "也可以用{bio}打开",
    "{bio}(으)로도 열기"
  ],
  "codeWorks": [
    "Your passcode still works.",
    "Su código sigue funcionando.",
    "您的密码仍然可以使用。",
    "암호도 계속 사용할 수 있어요."
  ],
  "wrongGuesses": [
    "After a few wrong guesses the app makes you wait, longer each time. It never erases anything you kept. Forgot the passcode? You can set a new one with {bio} or your recovery phrase.",
    "Después de algunos intentos incorrectos, la app le hace esperar, cada vez más. Nunca borra nada de lo que guardó. ¿Olvidó el código? Puede crear uno nuevo con {bio} o con su frase de recuperación.",
    "输错几次后，应用会让您等待，而且一次比一次久，但绝不会删除您保存的任何内容。忘记密码？可以用{bio}或恢复短语设置新密码。",
    "몇 번 잘못 입력하면 기다려야 하고, 그 시간은 점점 길어지지만 보관한 것은 절대 지워지지 않아요. 암호를 잊으셨나요? {bio} 또는 복구 문구로 새 암호를 만들 수 있어요."
  ],
  "saveCode": [
    "Save passcode ›",
    "Guardar código ›",
    "保存密码 ›",
    "암호 저장 ›"
  ],
  "confirmCode": [
    "Enter the same six numbers again",
    "Vuelva a escribir los mismos seis números",
    "再输入一次同样的六位数字",
    "같은 숫자 여섯 자리를 다시 입력하세요"
  ],
  "passcode": [
    "Passcode",
    "Código",
    "密码",
    "암호"
  ],
  "unlock": [
    "Open my vault ›",
    "Abrir mi bóveda ›",
    "打开我的保险箱 ›",
    "내 금고 열기 ›"
  ],
  "locked": [
    "Your vault is locked",
    "Su bóveda está bajo llave",
    "您的保险箱已上锁",
    "금고가 잠겨 있어요"
  ],
  "useBio": [
    "Open with {bio} ›",
    "Abrir con {bio} ›",
    "用{bio}打开 ›",
    "{bio}(으)로 열기 ›"
  ],
  "forgot": [
    "Forgot the passcode? ›",
    "¿Olvidó el código? ›",
    "忘记密码？›",
    "암호를 잊으셨나요? ›"
  ],
  "reset": [
    "Set a new passcode ›",
    "Crear un código nuevo ›",
    "设置新密码 ›",
    "새 암호 만들기 ›"
  ],
  "newCode": [
    "New six-number passcode",
    "Código nuevo de seis números",
    "新的六位数密码",
    "새 여섯 자리 암호"
  ],
  "recovery": [
    "Your 12-word recovery phrase",
    "Su frase de recuperación de 12 palabras",
    "您的 12 个单词恢复短语",
    "12단어 복구 문구"
  ],
  "loss": [
    "If you lose this device and your 12 words, no one can open the backup, not even us. Keep the words somewhere safe, away from this device.",
    "Si pierde este dispositivo y sus 12 palabras, nadie podrá abrir la copia, ni siquiera nosotros. Guarde las palabras en un lugar seguro, lejos de este dispositivo.",
    "如果您丢了这台设备，也丢了这 12 个单词，任何人都打不开备份，我们也不能。请把这些单词放在安全的地方，不要和设备放在一起。",
    "이 기기와 12단어를 모두 잃어버리면 누구도 백업을 열 수 없어요. 저희도 열 수 없어요. 단어는 이 기기와 떨어진 안전한 곳에 보관하세요."
  ],
  "writeWords": [
    "Write these words down in this order. This is the only time they are shown.",
    "Anote estas palabras en este orden. Solo se muestran esta vez.",
    "请按顺序写下这些单词。它们只会显示这一次。",
    "이 단어들을 순서대로 적어 두세요. 이번 한 번만 보여 드려요."
  ],
  "wroteWords": [
    "I've written them down ›",
    "Ya las anoté ›",
    "我已经写下来了 ›",
    "다 적었어요 ›"
  ],
  "confirmWords": [
    "Type your 12 words to confirm",
    "Escriba sus 12 palabras para confirmar",
    "输入您的 12 个单词进行确认",
    "확인을 위해 12단어를 입력하세요"
  ],
  "finish": [
    "Go to Home ›",
    "Ir al inicio ›",
    "前往主页 ›",
    "홈으로 가기 ›"
  ],
  "words": [
    "12 words, separated by spaces",
    "12 palabras, separadas por espacios",
    "12 个单词，用空格隔开",
    "12단어, 띄어쓰기로 구분"
  ],
  "folders": [
    "Folders",
    "Carpetas",
    "文件夹",
    "폴더"
  ],
  "home": [
    "Your folders",
    "Sus carpetas",
    "您的文件夹",
    "내 폴더"
  ],
  "backup": [
    "Backup",
    "Copia",
    "备份",
    "백업"
  ],
  "settings": [
    "Settings",
    "Ajustes",
    "设置",
    "설정"
  ],
  "homeIntro": [
    "Free plan: {n} of 25 items used.",
    "Plan gratis: {n} de 25 documentos usados.",
    "免费版：已使用 {n}/25 项。",
    "무료 플랜: 25개 중 {n}개 사용."
  ],
  "homeOver": [
    "Free plan: {n} items saved.",
    "Plan gratis: {n} documentos guardados.",
    "免费版：已保存 {n} 项。",
    "무료 플랜: {n}개 저장됨."
  ],
  "plusCount": [
    "Plus is on · {n} items",
    "Plus activo · {n} documentos",
    "Plus 已开启 · {n} 项",
    "Plus 사용 중 · {n}개 항목"
  ],
  "hideHint": [
    "Don't need a folder? Hide it in Settings.",
    "¿No necesita una carpeta? Ocúltela en Ajustes.",
    "不需要某个文件夹？可以在“设置”里隐藏。",
    "필요 없는 폴더는 설정에서 숨길 수 있어요."
  ],
  "add": [
    "+ Add something",
    "+ Agregar algo",
    "+ 添加内容",
    "+ 추가하기"
  ],
  "open": [
    "Open ›",
    "Abrir ›",
    "打开 ›",
    "열기 ›"
  ],
  "items": [
    "items",
    "documentos",
    "项",
    "개 항목"
  ],
  "suggested": [
    "Start with whatever you have. Every line is optional.",
    "Empiece con lo que tenga. Cada línea es opcional.",
    "有什么就先放什么。每一行都可以跳过。",
    "가진 것부터 시작하세요. 모든 줄은 선택 사항이에요."
  ],
  "checklist": [
    "Checklist",
    "Lista",
    "清单",
    "체크리스트"
  ],
  "autoTick": [
    "A line ticks itself when you add something to it.",
    "Una línea se marca cuando le agrega un documento.",
    "给某一行添加内容后，它会自动勾选。",
    "줄에 항목을 추가하면 자동으로 체크돼요."
  ],
  "stateRules": [
    "Your state's rules ›",
    "Las reglas de su estado ›",
    "您所在州的规定 ›",
    "거주하는 주의 규정 ›"
  ],
  "newest": [
    "Items, newest first",
    "Documentos, el más reciente primero",
    "项目，最新的在前",
    "항목, 최신순"
  ],
  "empty": [
    "Add what you have, when you have it.",
    "Agregue lo que tenga, cuando lo tenga.",
    "有什么就加什么，随时都可以。",
    "가진 것을, 생길 때마다 추가하세요."
  ],
  "folderPdf": [
    "Make a PDF of this folder ›",
    "Hacer un PDF de esta carpeta ›",
    "把这个文件夹做成 PDF ›",
    "이 폴더를 PDF로 만들기 ›"
  ],
  "educational": [
    "Educational only. Not legal advice.",
    "Solo para información. No es asesoría legal.",
    "仅供参考，不构成法律建议。",
    "정보 제공용입니다. 법률 자문이 아닙니다."
  ],
  "folderFoot": [
    "Dated, organized, ready to share with your lawyer. Educational only. Not legal advice.",
    "Con fecha, en orden y listo para su abogado. Solo para información. No es asesoría legal.",
    "注明日期、整理有序，方便您和律师分享。仅供参考，不构成法律建议。",
    "날짜가 적혀 있고 정리되어 있어 변호사와 공유하기 쉬워요. 정보 제공용입니다. 법률 자문이 아닙니다."
  ],
  "vaScope": [
    "This folder keeps your papers in order. It does not prepare, file or judge a claim.",
    "Esta carpeta mantiene sus documentos en orden. No prepara, presenta ni evalúa un reclamo.",
    "这个文件夹帮您整理文件。它不会准备、提交或评估任何索赔。",
    "이 폴더는 서류 정리를 돕습니다. 청구서를 준비하거나 제출하거나 판단하지 않습니다."
  ],
  "vaHelp": [
    "Free help from a VA-accredited representative:",
    "Ayuda gratuita de un representante acreditado por el VA:",
    "VA 认可的代表可以免费帮助您：",
    "VA 공인 대리인의 무료 도움:"
  ],
  "vaLink": [
    "find one on VA.gov ›",
    "buscar en VA.gov ›",
    "在 VA.gov 上查找 ›",
    "VA.gov에서 찾기 ›"
  ],
  "vaDisclaimer": [
    "Educational only. Not legal advice. KeepMyProof is not affiliated with the VA.",
    "Solo para información. No es asesoría legal. KeepMyProof no está afiliado al VA.",
    "仅供参考，不构成法律建议。KeepMyProof 与 VA（美国退伍军人事务部）没有任何关联。",
    "정보 제공용입니다. 법률 자문이 아닙니다. KeepMyProof는 VA(미국 보훈부)와 관련이 없습니다."
  ],
  "addTo": [
    "Add to {folder}",
    "Agregar a {folder}",
    "添加到{folder}",
    "{folder}에 추가"
  ],
  "photo": [
    "Photo",
    "Foto",
    "照片",
    "사진"
  ],
  "file": [
    "File",
    "Archivo",
    "文件",
    "파일"
  ],
  "note": [
    "Note",
    "Nota",
    "笔记",
    "메모"
  ],
  "pick": [
    "Choose a file ›",
    "Elegir un archivo ›",
    "选择文件 ›",
    "파일 선택 ›"
  ],
  "pickPhoto": [
    "Choose photos ›",
    "Elegir fotos ›",
    "选择照片 ›",
    "사진 선택 ›"
  ],
  "kept": [
    "Kept exactly as it is. Nothing is uploaded.",
    "Se guarda tal como está. No se sube nada.",
    "按原样保存，不会上传任何内容。",
    "원본 그대로 보관돼요. 아무것도 업로드되지 않아요."
  ],
  "change": [
    "Change ›",
    "Cambiar ›",
    "更改 ›",
    "변경 ›"
  ],
  "name": [
    "Name it",
    "Póngale un nombre",
    "起个名称",
    "이름 정하기"
  ],
  "when": [
    "When did it happen?",
    "¿Cuándo pasó?",
    "这件事是什么时候发生的？",
    "언제 있었던 일인가요?"
  ],
  "unknownCheck": [
    "I'm not sure of the date",
    "No estoy seguro de la fecha",
    "我不确定日期",
    "날짜를 잘 모르겠어요"
  ],
  "unknown": [
    "Date not sure",
    "Fecha no segura",
    "日期不确定",
    "날짜 불확실"
  ],
  "dateFormat": [
    "MM/DD/YYYY",
    "MM/DD/AAAA",
    "MM/DD/YYYY（月/日/年）",
    "MM/DD/YYYY (월/일/연도)"
  ],
  "line": [
    "Checklist line",
    "Línea de la lista",
    "清单中的一行",
    "체크리스트 줄"
  ],
  "noLine": [
    "No checklist line",
    "Sin línea de la lista",
    "不属于清单中的任何一行",
    "체크리스트 줄 없음"
  ],
  "yourNote": [
    "Your note",
    "Su nota",
    "您的笔记",
    "내 메모"
  ],
  "optionalNote": [
    "Your note (optional)",
    "Su nota (opcional)",
    "您的笔记（可选）",
    "내 메모 (선택)"
  ],
  "addingDate": [
    "The app also notes when you saved this. That shows when you wrote it down, not that it happened.",
    "La app también anota cuándo lo guardó. Eso muestra cuándo lo escribió, no que haya pasado.",
    "应用还会记下您保存的时间。这只表示您是什么时候记录的，并不能证明事情确实发生过。",
    "앱은 저장한 시점도 기록해요. 이는 언제 기록했는지를 보여 줄 뿐, 그 일이 있었다는 증거는 아니에요."
  ],
  "saveTo": [
    "Save to {folder} ✓",
    "Guardar en {folder} ✓",
    "保存到{folder} ✓",
    "{folder}에 저장 ✓"
  ],
  "cancel": [
    "Cancel",
    "Cancelar",
    "取消",
    "취소"
  ],
  "happened": [
    "Happened",
    "Pasó",
    "发生日期",
    "있었던 날"
  ],
  "saved": [
    "Saved on this device",
    "Guardado en este dispositivo",
    "保存在这台设备上",
    "이 기기에 저장"
  ],
  "changed": [
    "Changed",
    "Modificado",
    "修改日期",
    "변경"
  ],
  "never": [
    "Never",
    "Nunca",
    "从未",
    "없음"
  ],
  "yourDate": [
    "(your date)",
    "(su fecha)",
    "（您填写的日期）",
    "(직접 입력한 날짜)"
  ],
  "dateHonesty": [
    "\"Saved on this device\" is the device's clock. It shows when you wrote this down, not proof of when it happened. If you change the note, the earlier version is kept too.",
    "\"Guardado en este dispositivo\" usa el reloj del dispositivo. Muestra cuándo lo escribió, no prueba de cuándo pasó. Si cambia la nota, también se guarda la versión anterior.",
    "“保存在这台设备上”用的是设备的时钟。它表示您是什么时候记录的，不能证明事情是什么时候发生的。如果您修改了笔记，之前的版本也会保留。",
    "'이 기기에 저장'은 기기 시계를 기준으로 해요. 언제 기록했는지를 보여 줄 뿐, 그 일이 언제 있었는지에 대한 증거는 아니에요. 메모를 고쳐도 이전 버전이 함께 남아요."
  ],
  "edit": [
    "✎ Change it",
    "✎ Cambiarlo",
    "✎ 修改",
    "✎ 수정하기"
  ],
  "saveChanges": [
    "Save changes ✓",
    "Guardar cambios ✓",
    "保存修改 ✓",
    "변경 내용 저장 ✓"
  ],
  "confirmEdit": [
    "Save these changes?",
    "¿Guardar estos cambios?",
    "保存这些修改吗？",
    "변경 내용을 저장할까요?"
  ],
  "yesSave": [
    "Yes, save",
    "Sí, guardar",
    "是，保存",
    "네, 저장"
  ],
  "remove": [
    "Remove this item…",
    "Eliminar este documento…",
    "删除这一项…",
    "이 항목 삭제…"
  ],
  "confirmRemove": [
    "Remove this item?",
    "¿Eliminar este documento?",
    "要删除这一项吗？",
    "이 항목을 삭제할까요?"
  ],
  "yesRemove": [
    "Yes, remove",
    "Sí, eliminar",
    "是，删除",
    "네, 삭제"
  ],
  "keep": [
    "Keep",
    "Conservar",
    "保留",
    "유지"
  ],
  "earlier": [
    "Earlier version",
    "Versión anterior",
    "之前的版本",
    "이전 버전"
  ],
  "pdfTitle": [
    "Make a PDF of {folder}",
    "Hacer un PDF de {folder}",
    "把{folder}做成 PDF",
    "{folder} PDF 만들기"
  ],
  "pdfIntro": [
    "{n} of {total} items ticked, free. The PDF has a list of contents, both dates on every item, your notes, and every photo and page.",
    "{n} de {total} documentos marcados, gratis. El PDF incluye un índice, ambas fechas en cada documento, sus notas y cada foto y página.",
    "已勾选 {n}/{total} 项，免费。PDF 包括目录、每一项的两个日期、您的笔记，以及每张照片和每一页。",
    "{total}개 중 {n}개 선택, 무료예요. PDF에는 목차, 항목마다 두 가지 날짜, 메모, 모든 사진과 페이지가 들어가요."
  ],
  "pdfIntroPlus": [
    "{n} of {total} items ticked. The PDF has a list of contents, both dates on every item, your notes, and every photo and page.",
    "{n} de {total} documentos marcados. El PDF incluye un índice, ambas fechas en cada documento, sus notas y cada foto y página.",
    "已勾选 {n}/{total} 项。PDF 包括目录、每一项的两个日期、您的笔记，以及每张照片和每一页。",
    "{total}개 중 {n}개를 선택했어요. PDF에는 목차, 항목마다 두 가지 날짜, 메모, 모든 사진과 페이지가 들어가요."
  ],
  "pdfWarning": [
    "Anyone you send the PDF to can read it. You choose where it goes.",
    "Quien reciba el PDF podrá leerlo. Usted elige adónde va.",
    "收到 PDF 的人都能阅读它。发给谁由您决定。",
    "PDF를 받은 사람은 누구나 읽을 수 있어요. 어디로 보낼지는 직접 정하세요."
  ],
  "savePdf": [
    "Save the PDF ›",
    "Guardar el PDF ›",
    "保存 PDF ›",
    "PDF 저장 ›"
  ],
  "saveOriginals": [
    "Also save the original files ›",
    "Guardar también los originales ›",
    "同时保存原始文件 ›",
    "원본 파일도 저장 ›"
  ],
  "plusPdf": [
    "Sending it to someone? Plus makes a PDF of just the dates you pick, with a cover page.",
    "¿Se lo va a enviar a alguien? Plus hace un PDF solo con las fechas que usted elija, con portada.",
    "要发给别人？Plus 可只用您选的日期生成 PDF，并带封面。",
    "누군가에게 보내시나요? Plus는 고른 기간만 담아 표지까지 있는 PDF를 만들어요."
  ],
  "contents": [
    "Contents",
    "Índice",
    "目录",
    "목차"
  ],
  "chosen": [
    "Choose dates and a cover page ›",
    "Elegir fechas y portada ›",
    "选择日期和封面 ›",
    "기간과 표지 고르기 ›"
  ],
  "allItems": [
    "All",
    "Todos",
    "全部",
    "전체"
  ],
  "from": [
    "From (optional)",
    "Desde (opcional)",
    "开始日期（可选）",
    "시작 (선택)"
  ],
  "to": [
    "Through (optional)",
    "Hasta (opcional)",
    "结束日期（可选）",
    "끝 (선택)"
  ],
  "cover": [
    "Cover note (optional)",
    "Nota de portada (opcional)",
    "封面说明（可选）",
    "표지 메모 (선택)"
  ],
  "unsupportedPdf": [
    "PDFs and photos appear as pages. Other file types are listed; save their originals separately.",
    "Los PDF y las fotos aparecen como páginas. Otros archivos se enumeran; guarde sus originales por separado.",
    "PDF 和照片会以页面形式出现。其他类型的文件只会列出名称，请另外保存它们的原始文件。",
    "PDF와 사진은 페이지로 들어가요. 다른 파일은 목록에만 표시되니 원본을 따로 저장하세요."
  ],
  "lastBackup": [
    "Last backup checked: {date}",
    "Última copia comprobada: {date}",
    "上次检查的备份：{date}",
    "마지막으로 확인한 백업: {date}"
  ],
  "noBackup": [
    "Last backup checked: not yet",
    "Última copia comprobada: todavía no",
    "上次检查的备份：还没有",
    "마지막으로 확인한 백업: 아직 없음"
  ],
  "newBackup": [
    "Your latest changes aren’t backed up yet",
    "Sus últimos cambios todavía no tienen copia de seguridad",
    "您最近的更改还没有备份",
    "최근 변경 내용이 아직 백업되지 않았어요"
  ],
  "backUp": [
    "Back up now ›",
    "Copiar ahora ›",
    "立即备份 ›",
    "지금 백업 ›"
  ],
  "backupCheck": [
    "Check the saved backup ›",
    "Comprobar la copia guardada ›",
    "检查已保存的备份 ›",
    "저장한 백업 확인 ›"
  ],
  "backupCheckHint": [
    "Choose the backup you saved to check every file. Sharing alone does not confirm it was saved.",
    "Elija la copia que guardó para comprobar cada archivo. Compartir no confirma que se haya guardado.",
    "选择您保存的备份，检查其中的每个文件。只是分享出去，并不能确认已经保存成功。",
    "저장한 백업을 골라 모든 파일을 확인하세요. 공유만으로는 저장됐는지 확인되지 않아요."
  ],
  "backupDestinationAndroid": [
    "Save the encrypted file to your own Google Drive using your device’s share sheet.",
    "Guarde el archivo cifrado en su Google Drive con la hoja para compartir del dispositivo.",
    "用设备的分享菜单，把加密文件保存到您自己的 Google 云端硬盘。",
    "기기의 공유 메뉴로 암호화된 파일을 내 Google Drive에 저장하세요."
  ],
  "backupDestination": [
    "Save the encrypted file to your own iCloud Drive or Google Drive using your device’s share sheet.",
    "Guarde el archivo cifrado en su iCloud Drive o Google Drive con la hoja para compartir del dispositivo.",
    "用设备的分享菜单，把加密文件保存到您自己的 iCloud 云盘或 Google 云端硬盘。",
    "기기의 공유 메뉴로 암호화된 파일을 내 iCloud Drive나 Google Drive에 저장하세요."
  ],
  "confirmed": [
    "✓ Written down and confirmed",
    "✓ Anotada y confirmada",
    "✓ 已写下并确认",
    "✓ 적어 두고 확인함"
  ],
  "newPhone": [
    "Lost or new device?",
    "¿Dispositivo perdido o nuevo?",
    "设备丢了或换了新设备？",
    "기기를 잃어버렸거나 새로 바꾸셨나요?"
  ],
  "restoreHint": [
    "Install KeepMyProof, choose \"Restore a backup\" and type your 12 words. Everything comes back.",
    "Instale KeepMyProof, elija \"Restaurar una copia\" y escriba sus 12 palabras. Todo vuelve.",
    "安装 KeepMyProof，选择“恢复备份”，再输入您的 12 个单词。所有内容都会回来。",
    "KeepMyProof를 설치하고 '백업 복원'을 고른 뒤 12단어를 입력하세요. 모든 것이 돌아와요."
  ],
  "restore": [
    "Restore a backup ›",
    "Restaurar una copia ›",
    "恢复备份 ›",
    "백업 복원 ›"
  ],
  "restoreSafety": [
    "Every file is checked before anything is added. If something goes wrong, what's on this device stays exactly as it is. Backup is free, always.",
    "Cada archivo se comprueba antes de agregar nada. Si algo sale mal, lo que hay en este dispositivo queda exactamente igual. Las copias son gratis, siempre.",
    "在添加任何内容之前，每个文件都会先经过检查。如果出了问题，这台设备上的内容会保持原样。备份永远免费。",
    "무엇이든 추가하기 전에 모든 파일을 확인해요. 문제가 생기면 이 기기의 내용은 그대로 유지돼요. 백업은 언제나 무료예요."
  ],
  "restoreSafetyPlus": [
    "Every file is checked before anything is added. If something goes wrong, what's on this device stays exactly as it is.",
    "Cada archivo se comprueba antes de agregar nada. Si algo sale mal, lo que hay en este dispositivo queda exactamente igual.",
    "在添加任何内容之前，每个文件都会先经过检查。如果出了问题，这台设备上的内容会保持原样。",
    "무엇이든 추가하기 전에 모든 파일을 확인해요. 문제가 생기면 이 기기의 내용은 그대로 유지돼요."
  ],
  "restoreChoose": [
    "Choose your encrypted backup ›",
    "Elegir su copia cifrada ›",
    "选择您的加密备份 ›",
    "암호화된 백업 선택 ›"
  ],
  "restoreDone": [
    "✓ Your backup was restored and every file checked.",
    "✓ Se restauró su copia y se comprobó cada archivo.",
    "✓ 您的备份已恢复，每个文件都已检查。",
    "✓ 백업을 복원했고 모든 파일을 확인했어요."
  ],
  "backupChosen": [
    "Backup chosen. Tap “Check the saved backup” again to check it.",
    "Copia elegida. Toque «Comprobar la copia guardada» otra vez para comprobarla.",
    "备份已选好。再点一次“检查已保存的备份”即可检查。",
    "백업을 골랐어요. ‘저장한 백업 확인’을 다시 눌러 확인하세요."
  ],
  "backupDone": [
    "✓ Backup checked.",
    "✓ Copia comprobada.",
    "✓ 备份已检查。",
    "✓ 백업을 확인했어요."
  ],
  "limitTitle": [
    "25 items kept. The next one could be the one you need.",
    "25 documentos guardados. El próximo podría ser el que necesite.",
    "已保存 25 项。下一项也许正是您需要的那一项。",
    "25개 항목을 보관했어요. 다음 항목이 꼭 필요한 하나일 수 있어요."
  ],
  "plusTitle": [
    "KeepMyProof Plus: keep every piece of proof",
    "KeepMyProof Plus: guarde todas sus pruebas",
    "KeepMyProof Plus：保存每一份证据",
    "KeepMyProof Plus: 모든 증거를 빠짐없이 보관하세요"
  ],
  "keepsFree": [
    "Everything you've kept stays yours. Opening, PDFs, saving originals, backup and restore stay free, always.",
    "Todo lo que guardó sigue siendo suyo. Abrir, hacer PDF, guardar los originales, la copia de seguridad y restaurar siguen gratis, siempre.",
    "您保存的一切仍然属于您。打开、制作 PDF、保存原始文件、备份和恢复永远免费。",
    "보관한 모든 것은 계속 내 것이에요. 열기, PDF 만들기, 원본 저장, 백업과 복원은 언제나 무료예요."
  ],
  "plusLets": [
    "In some states, a landlord who wrongly keeps your deposit can owe you up to 3 times the money, and you can still report unpaid overtime up to 3 years later. Keep every photo and pay stub with Plus:",
    "En algunos estados, un arrendador que se queda con su depósito sin derecho puede deberle hasta 3 veces el dinero, y usted todavía puede denunciar horas extra sin pagar hasta 3 años después. Con Plus, guarde cada foto y cada talón de pago:",
    "在有些州，房东无理扣下您的押金，最多可能要还您 3 倍的钱；加班费没付，最长 3 年内仍可投诉。用 Plus 保存每张照片和工资单：",
    "일부 주에서는 집주인이 보증금을 부당하게 돌려주지 않으면 최대 3배를 물어줘야 할 수 있고, 못 받은 초과근무 수당은 최대 3년까지 신고할 수 있어요. Plus로 모든 사진과 급여 명세서를 보관하세요:"
  ],
  "unlimited": [
    "Unlimited items: every photo, receipt and pay stub",
    "Documentos sin límite: cada foto, recibo y talón de pago",
    "不限数量：每张照片、收据和工资单",
    "무제한 항목: 모든 사진, 영수증, 급여 명세서"
  ],
  "plusFolders": [
    "Your own folders: one for each home, job or case",
    "Sus propias carpetas: una para cada vivienda, trabajo o caso",
    "您自己的文件夹：每处住所、每份工作、每件事各一个",
    "나만의 폴더: 집, 직장, 사건마다 하나씩"
  ],
  "selectedPdf": [
    "A PDF of just the dates you pick, with a cover page, ready to send",
    "Un PDF solo con las fechas que elija, con portada, listo para enviar",
    "只含您所选日期的 PDF，带封面，随时可发送",
    "고른 기간만 담은 PDF, 표지까지 있어 바로 보낼 수 있어요"
  ],
  "lifetimePrice": [
    "{price} once",
    "{price} una vez",
    "一次性 {price}",
    "{price} 한 번 결제"
  ],
  "lifetimeTerms": [
    "Pay once, keep Plus for life. No subscription, no renewal.",
    "Pague una vez y Plus es suyo de por vida. Sin suscripción ni renovación.",
    "一次付款，Plus 终身归您所有。没有订阅，不会续订。",
    "한 번 결제하면 Plus를 평생 쓸 수 있어요. 구독도 갱신도 없어요."
  ],
  "buyLifetime": [
    "Keep everything for {price}, once ›",
    "Guardar todo por {price}, una sola vez ›",
    "一次性 {price}，全部保存 ›",
    "{price} 한 번 결제로 모두 보관하기 ›"
  ],
  "notNow": [
    "Not now",
    "Ahora no",
    "以后再说",
    "나중에"
  ],
  "storeConfirm": [
    "Your store shows the price in your currency and asks you to confirm.",
    "Su tienda muestra el precio en su moneda y le pide confirmar.",
    "应用商店会以您的货币显示价格，并请您确认。",
    "스토어에서 내 통화로 가격을 보여 주고 확인을 요청해요."
  ],
  "restorePurchases": [
    "Restore purchases ›",
    "Restaurar compras ›",
    "恢复购买 ›",
    "구매 복원 ›"
  ],
  "terms": [
    "Terms ›",
    "Términos ›",
    "条款 ›",
    "이용 약관 ›"
  ],
  "privacy": [
    "Privacy ›",
    "Privacidad ›",
    "隐私 ›",
    "개인정보 ›"
  ],
  "disclaimer": [
    "Disclaimer: not a lawyer or VA representative ›",
    "Aviso legal: no es abogado ni representante del VA ›",
    "免责声明：不是律师，也不是 VA 代表（英文） ›",
    "면책 고지: 변호사나 VA 대리인이 아닙니다(영어) ›"
  ],
  "mock": [
    "Purchases are not available in this preview. No payment will be taken.",
    "Las compras no están disponibles en esta versión de prueba. No se cobrará nada.",
    "这个预览版无法购买，不会收取任何费用。",
    "이 미리보기에서는 구매할 수 없어요. 결제되지 않아요."
  ],
  "foldersOnHome": [
    "Folders on Home",
    "Carpetas en Inicio",
    "主页上的文件夹",
    "홈에 보이는 폴더"
  ],
  "foldersOnHomeHint": [
    "Switch a folder off to hide it from Home. Everything in it stays in the app, and you can switch it back on here.",
    "Apague una carpeta para ocultarla en Inicio. Todo lo que contiene se queda en la app, y puede volver a encenderla aquí.",
    "关闭某个文件夹即可在主页上隐藏它。里面的内容都会留在应用中，您随时可以在这里重新打开。",
    "폴더를 끄면 홈에서 숨겨져요. 안에 있는 것은 모두 앱에 그대로 남고, 여기에서 언제든 다시 켤 수 있어요."
  ],
  "ownFolder": [
    "+ Create your own folder ›",
    "+ Crear su propia carpeta ›",
    "+ 建立自己的文件夹 ›",
    "+ 나만의 폴더 만들기 ›"
  ],
  "folderName": [
    "Folder name",
    "Nombre de la carpeta",
    "文件夹名称",
    "폴더 이름"
  ],
  "createFolder": [
    "Create folder ✓",
    "Crear carpeta ✓",
    "建立文件夹 ✓",
    "폴더 만들기 ✓"
  ],
  "tags": [
    "Tags (separated by commas)",
    "Etiquetas (separadas por comas)",
    "标签（用逗号隔开）",
    "태그 (쉼표로 구분)"
  ],
  "lockNow": [
    "Lock my vault ›",
    "Cerrar mi bóveda ›",
    "锁上我的保险箱 ›",
    "내 금고 잠그기 ›"
  ],
  "noAnalytics": [
    "No account. No ads. No analytics. Nothing in your vault is ever uploaded to us or to any AI service.",
    "Sin cuenta. Sin anuncios. Sin análisis de uso. Nada de su bóveda se sube nunca a nuestros servidores ni a ningún servicio de IA.",
    "无需账户。没有广告。没有使用分析。您保险箱里的内容绝不会上传给我们，也不会上传到任何 AI 服务。",
    "계정 없음. 광고 없음. 사용 분석 없음. 금고 안의 어떤 것도 저희에게도, 어떤 AI 서비스에도 절대 업로드되지 않아요."
  ],
  "error": [
    "That did not finish. Everything you kept is still here. Please try again.",
    "No se pudo terminar. Todo lo que guardó sigue aquí. Inténtelo de nuevo.",
    "操作没有完成。您保存的一切都还在。请再试一次。",
    "완료되지 않았어요. 보관한 것은 모두 그대로 있어요. 다시 시도해 주세요."
  ],
  "crashTitle": [
    "Something went wrong",
    "Algo salió mal",
    "出了点问题",
    "문제가 생겼어요"
  ],
  "crashBody": [
    "Everything you kept is still here, locked on this device.",
    "Todo lo que guardó sigue aquí, bajo llave en este dispositivo.",
    "您保存的一切都还在，锁在此设备上。",
    "보관한 것은 모두 그대로, 이 기기에 잠겨 있어요."
  ],
  "WAIT": [
    "Please wait before trying again. Wrong guesses never erase anything you kept.",
    "Espere antes de volver a intentarlo. Los intentos incorrectos nunca borran nada de lo que guardó.",
    "请稍等再试。输错密码绝不会删除您保存的任何内容。",
    "잠시 후 다시 시도하세요. 잘못 입력해도 보관한 것은 절대 지워지지 않아요."
  ],
  "PASSCODE_WRONG": [
    "That passcode did not match. Try again.",
    "Ese código no coincide. Vuelva a intentarlo.",
    "密码不正确。请再试一次。",
    "암호가 맞지 않아요. 다시 시도하세요."
  ],
  "PASSCODE_INVALID": [
    "Use six numbers and enter the same code twice.",
    "Use seis números y escriba el mismo código dos veces.",
    "请使用六位数字，并输入两次相同的密码。",
    "숫자 여섯 자리를 쓰고, 같은 암호를 두 번 입력하세요."
  ],
  "RECOVERY_INVALID": [
    "Those words did not match. Check all 12 words and their order.",
    "Esas palabras no coinciden. Revise las 12 palabras y su orden.",
    "这些单词不正确。请检查全部 12 个单词及其顺序。",
    "단어가 맞지 않아요. 12단어 모두와 순서를 확인하세요."
  ],
  "BIOMETRIC_FAILED": [
    "Opening with {bio} didn't work. Use your passcode or recovery phrase.",
    "No se pudo abrir con {bio}. Use su código o su frase de recuperación.",
    "用{bio}没能打开。请使用密码或恢复短语。",
    "{bio}(으)로 열지 못했어요. 암호나 복구 문구를 사용하세요."
  ],
  "BACKUP_OUTDATED": [
    "That backup does not contain your latest changes. Save a new backup and check it.",
    "Esa copia no contiene sus últimos cambios. Guarde una copia nueva y compruébela.",
    "这个备份不包含您最近的更改。请保存一个新备份并进行检查。",
    "이 백업에는 최근 변경 내용이 없어요. 새 백업을 저장하고 확인하세요."
  ],
  "RESTORE_CONFLICT": [
    "This backup has a different version of an item already here. Nothing was changed. Keep both backups.",
    "Esta copia tiene una versión distinta de un documento que ya está aquí. No se cambió nada. Conserve ambas copias.",
    "这个备份中有一项和设备上已有的项目版本不同。什么都没有更改。请保留两个备份。",
    "이 백업에는 기기에 이미 있는 항목과 다른 버전이 있어요. 아무것도 바뀌지 않았어요. 두 백업을 모두 보관하세요."
  ],
  "DEVICE_KEY_MISSING": [
    "This device cannot open the vault. Restore your encrypted backup with your 12 words on a fresh install.",
    "Este dispositivo no puede abrir la carpeta privada. Restaure su copia cifrada con sus 12 palabras en una instalación nueva.",
    "这台设备无法打开保险库。请在新安装的应用中，用您的 12 个单词恢复加密备份。",
    "이 기기에서 보관함을 열 수 없어요. 앱을 새로 설치한 뒤 12단어로 암호화된 백업을 복원하세요."
  ],
  "FILE_TOO_LARGE": [
    "Choose a file smaller than 25 MB for this version.",
    "Elija un archivo menor de 25 MB para esta versión.",
    "当前版本请选择小于 25 MB 的文件。",
    "이 버전에서는 25MB보다 작은 파일을 선택하세요."
  ],
  "fileRequired": [
    "Choose a file or photo and give it a name before saving.",
    "Elija un archivo o foto y póngale un nombre antes de guardar.",
    "保存前，请选择一个文件或照片并起个名称。",
    "저장하기 전에 파일이나 사진을 고르고 이름을 정하세요."
  ],
  "noteNameRequired": [
    "Give your note a name before saving.",
    "Póngale un nombre a su nota antes de guardar.",
    "保存前，请给您的笔记起个名称。",
    "저장하기 전에 메모에 이름을 정하세요."
  ],
  "tagsLocked": [
    "Tags (Plus) ›",
    "Etiquetas (Plus) ›",
    "标签（Plus）›",
    "태그 (Plus) ›"
  ],
  "invalidDate": [
    "Type the date as MM/DD/YYYY, for example 11/03/2026.",
    "Escriba la fecha como MM/DD/AAAA, por ejemplo 11/03/2026.",
    "请按 月/日/年 输入日期，例如 11/03/2026。",
    "날짜를 월/일/연도 순서로 입력하세요. 예: 11/03/2026"
  ],
  "working": [
    "Working…",
    "En proceso…",
    "处理中…",
    "처리 중…"
  ],
  "restoredPurchases": [
    "✓ Plus restored.",
    "✓ Plus restaurado.",
    "✓ 已恢复 Plus。",
    "✓ Plus를 복원했어요."
  ],
  "backupFailed": [
    "The backup check failed. Your vault on this device has not changed. Try checking the saved copy again.",
    "Falló la comprobación de la copia. Su bóveda en este dispositivo no cambió. Intente comprobar la copia guardada otra vez.",
    "备份检查失败。这台设备上的保险箱没有任何改变。请再次检查已保存的副本。",
    "백업 확인에 실패했어요. 이 기기의 금고는 바뀌지 않았어요. 저장한 사본을 다시 확인해 보세요."
  ],
  "language": [
    "Language",
    "Idioma",
    "语言",
    "언어"
  ],
  "heardTitle": [
    "How did you hear about KeepMyProof?",
    "¿Cómo supo de KeepMyProof?",
    "您是怎么知道 KeepMyProof 的？",
    "KeepMyProof를 어떻게 알게 되셨나요?"
  ],
  "heardOptional": [
    "Optional. Your answer stays on this device. It is sent only if you tap \"Send my answer\", from your own email.",
    "Opcional. Su respuesta se queda en este dispositivo. Solo se envía si toca \"Enviar mi respuesta\", desde su propio correo.",
    "可选。您的回答只保存在这台设备上。只有您点\"发送我的回答\"，才会从您自己的邮箱发出。",
    "선택 사항이에요. 답변은 이 기기에만 남아요. \"내 답변 보내기\"를 누를 때만 본인의 이메일로 보내져요."
  ],
  "heardGoogle": [
    "Google search",
    "Búsqueda en Google",
    "Google 搜索",
    "Google 검색"
  ],
  "heardAi": [
    "ChatGPT or another AI tool",
    "ChatGPT u otra herramienta de IA",
    "ChatGPT 或其他 AI 工具",
    "ChatGPT 또는 다른 AI 도구"
  ],
  "heardStore": [
    "{store} search",
    "Búsqueda en {store}",
    "{store} 搜索",
    "{store} 검색"
  ],
  "heardAdvocate": [
    "A lawyer, advocate or counselor",
    "Un abogado, defensor o consejero",
    "律师、维权人员或咨询师",
    "변호사, 옹호 활동가 또는 상담사"
  ],
  "heardFriend": [
    "A friend or family member",
    "Un amigo o familiar",
    "朋友或家人",
    "친구나 가족"
  ],
  "heardSocial": [
    "Social media",
    "Redes sociales",
    "社交媒体",
    "소셜 미디어"
  ],
  "heardOther": [
    "Other",
    "Otro",
    "其他",
    "기타"
  ],
  "heardSend": [
    "Send my answer ›",
    "Enviar mi respuesta ›",
    "发送我的回答 ›",
    "내 답변 보내기 ›"
  ],
  "heardSkip": [
    "Skip ›",
    "Omitir ›",
    "跳过 ›",
    "건너뛰기 ›"
  ],
  "heardDone": [
    "Done ›",
    "Listo ›",
    "完成 ›",
    "완료 ›"
  ],
  "friendTitle": [
    "Know someone who needs this?",
    "¿Conoce a alguien a quien le sirva?",
    "身边有人需要它吗？",
    "필요한 분이 주변에 있나요?"
  ],
  "friendShare": [
    "Tell a friend ›",
    "Contarle a alguien ›",
    "告诉朋友 ›",
    "친구에게 알리기 ›"
  ],
  "friendMessage": [
    "KeepMyProof keeps photos, papers and dated notes locked on your own device. No account needed.",
    "KeepMyProof guarda fotos, papeles y notas con fecha bajo llave en su propio dispositivo. Sin crear una cuenta.",
    "KeepMyProof 把照片、文件和带日期的记录锁在您自己的设备里，无需注册账号。",
    "KeepMyProof은 사진, 서류, 날짜가 적힌 기록을 내 기기에 잠가 보관합니다. 계정이 필요 없습니다."
  ],
  "heardSettings": [
    "How you found us",
    "Cómo nos encontró",
    "您是怎么找到我们的",
    "저희를 알게 된 경로"
  ],
  "heardNone": [
    "Not answered",
    "Sin responder",
    "未回答",
    "답하지 않음"
  ],
  "heardChange": [
    "Change ›",
    "Cambiar ›",
    "更改 ›",
    "변경 ›"
  ],
  "heardNoMail": [
    "No email app is set up on this device. Your answer is saved here.",
    "No hay una app de correo en este dispositivo. Su respuesta quedó guardada aquí.",
    "这台设备上没有设置邮件应用。您的回答已保存在这里。",
    "이 기기에 설정된 이메일 앱이 없어요. 답변은 여기에 저장됐어요."
  ],
  "step3": [
    "Step 3 of 4",
    "Paso 3 de 4",
    "第 3 步，共 4 步",
    "4단계 중 3단계"
  ],
  "step4": [
    "Step 4 of 4",
    "Paso 4 de 4",
    "第 4 步，共 4 步",
    "4단계 중 4단계"
  ],
  "bioFaceId": [
    "Face ID",
    "Face ID",
    "Face ID",
    "Face ID"
  ],
  "bioTouchId": [
    "Touch ID",
    "Touch ID",
    "Touch ID",
    "Touch ID"
  ],
  "bioFingerprint": [
    "fingerprint",
    "huella digital",
    "指纹",
    "지문"
  ],
  "bioFace": [
    "face unlock",
    "desbloqueo facial",
    "面部解锁",
    "얼굴 인식"
  ],
  "invalidTime": [
    "Type the time like 6:30 PM, or leave it empty.",
    "Escriba la hora como 6:30 PM, o déjela vacía.",
    "请按 6:30 PM 这样的格式输入时间，或留空。",
    "시간은 6:30 PM처럼 입력하거나 비워 두세요."
  ],
  "dateConflict": [
    "You typed a date and also ticked “I'm not sure of the date”. Untick it to keep your date, or clear the date.",
    "Escribió una fecha y también marcó “No estoy seguro de la fecha”. Desmárquelo para conservar su fecha, o borre la fecha.",
    "您输入了日期，同时又勾选了“我不确定日期”。取消勾选即可保留您的日期，或清空日期。",
    "날짜를 입력하고 '날짜를 잘 모르겠어요'도 골랐어요. 날짜를 남기려면 선택을 해제하고, 아니면 날짜를 지우세요."
  ],
  "timeNoDate": [
    "Add the day for that time, or clear the time.",
    "Agregue el día de esa hora, o borre la hora.",
    "请补上这个时间对应的日期，或清空时间。",
    "그 시간의 날짜를 넣거나 시간을 지우세요."
  ],
  "timeLabel": [
    "Time (optional)",
    "Hora (opcional)",
    "时间（可选）",
    "시간 (선택)"
  ],
  "timeFormat": [
    "e.g. 6:30 PM",
    "p. ej. 6:30 PM",
    "例如 6:30 PM",
    "예: 6:30 PM"
  ],
  "today": [
    "Today",
    "Hoy",
    "今天",
    "오늘"
  ],
  "whichFolder": [
    "Which folder?",
    "¿En qué carpeta?",
    "放在哪个文件夹？",
    "어느 폴더에 둘까요?"
  ],
  "photosChosen": [
    "{n} photos chosen. Each is saved as its own item, named by the day it was taken.",
    "{n} fotos elegidas. Cada una se guarda por separado, con el nombre del día en que se tomó.",
    "已选择 {n} 张照片。每张都单独保存，并以拍摄日期命名。",
    "사진 {n}장을 골랐어요. 한 장씩 따로 저장되고, 찍은 날짜로 이름이 붙어요."
  ],
  "stillHere": [
    "{n} photos are still here, not saved yet. Press Save to keep them.",
    "{n} fotos siguen aquí, sin guardar todavía. Pulse Guardar para conservarlas.",
    "{n} 张照片还在这里，尚未保存。请按保存。",
    "사진 {n}장이 아직 저장되지 않은 채 여기 있어요. 저장을 눌러 보관하세요."
  ],
  "stillHereOne": [
    "Your photo or file is still here, not saved yet. Press Save to keep it.",
    "Su foto o archivo sigue aquí, sin guardar todavía. Pulse Guardar para conservarlo.",
    "您的照片或文件还在这里，尚未保存。请按保存。",
    "사진이나 파일이 아직 저장되지 않은 채 여기 있어요. 저장을 눌러 보관하세요."
  ],
  "formBack": [
    "What you entered is still here, not saved yet. Press Save to keep it.",
    "Lo que escribió sigue aquí, sin guardar todavía. Pulse Guardar para conservarlo.",
    "您填写的内容还在这里，尚未保存。请按保存。",
    "입력하신 내용이 아직 저장되지 않은 채 여기 있어요. 저장을 눌러 보관하세요."
  ],
  "notStoredYet": [
    "Not stored on this device yet: if the app closes before you save, choose them again.",
    "Aún no está guardado en este dispositivo: si la app se cierra antes de guardar, elíjalos otra vez.",
    "尚未存储在此设备上：如果应用在保存前关闭，请重新选择。",
    "아직 이 기기에 저장되지 않았어요. 저장하기 전에 앱이 닫히면 다시 골라 주세요."
  ],
  "pickLost": [
    "What you chose before could not be brought back. It is not saved. Choose it again.",
    "No se pudo recuperar lo que eligió antes. No está guardado. Elíjalo otra vez.",
    "您之前选择的内容无法找回。该内容未保存，请重新选择。",
    "전에 고른 것을 다시 불러오지 못했어요. 저장되지 않았으니 다시 골라 주세요."
  ],
  "heldCheckFailed": [
    "Couldn't check for photos you chose before. Lock the app and unlock it to try again.",
    "No se pudo comprobar si había fotos elegidas antes. Bloquee la app y desbloquéela para intentarlo otra vez.",
    "无法检查您之前选择的照片。请锁定应用后再解锁重试。",
    "전에 고른 사진을 확인하지 못했어요. 앱을 잠갔다가 다시 잠금 해제해 주세요."
  ],
  "photosUnread": [
    "Not added: {list}. Choose again; a file over 25 MB has to be made smaller first.",
    "No se agregaron: {list}. Elíjalas otra vez; un archivo de más de 25 MB debe reducirse primero.",
    "未添加：{list}。请重新选择；超过 25 MB 的文件需先缩小。",
    "추가되지 않음: {list}. 다시 골라 주세요. 25MB가 넘는 파일은 먼저 줄여야 해요."
  ],
  "unreadPhoto": [
    "photo {n}",
    "foto {n}",
    "第 {n} 张照片",
    "{n}번째 사진"
  ],
  "overFree": [
    "Keep all {n} with Plus. Free holds {limit} items and you have {have}, so these do not all fit. Not saved yet: all {n} wait here until you save or cancel. You can also choose fewer.",
    "Guarde los {n} con Plus. La versión gratis guarda {limit} documentos y usted tiene {have}, así que no caben todos. Aún no se han guardado: los {n} esperan aquí hasta que guarde o cancele. También puede elegir menos.",
    "用 Plus 可保存全部 {n} 项。免费版可存 {limit} 项，您已有 {have} 项，放不下全部。目前尚未保存：这 {n} 项会留在这里，直到您保存或取消。您也可以少选一些。",
    "Plus로 {n}개를 모두 보관하세요. 무료는 {limit}개까지인데 {have}개가 있어 다 들어가지 않아요. 아직 저장되지 않았어요. 저장하거나 취소할 때까지 {n}개는 여기 남아요. 더 적게 골라도 돼요."
  ],
  "photoTaken": [
    "Photo {date}",
    "Foto {date}",
    "照片 {date}",
    "사진 {date}"
  ],
  "namesFromPhotos": [
    "Name (optional for several photos)",
    "Nombre (opcional si son varias fotos)",
    "名称（多张照片时可不填）",
    "이름 (사진이 여러 장이면 선택)"
  ],
  "replaceFile": [
    "Replace the file ›",
    "Reemplazar el archivo ›",
    "替换文件 ›",
    "파일 바꾸기 ›"
  ],
  "replaceKept": [
    "The earlier file's name stays in this item's history.",
    "El nombre del archivo anterior queda en el historial de este documento.",
    "之前文件的名称会保留在此项目的记录中。",
    "이전 파일 이름은 이 항목의 기록에 남아요."
  ],
  "wasIn": [
    "Was in: {folder}",
    "Estaba en: {folder}",
    "原来在：{folder}",
    "원래 폴더: {folder}"
  ],
  "wasFile": [
    "File was: {name}",
    "El archivo era: {name}",
    "原文件：{name}",
    "원래 파일: {name}"
  ],
  "includeHistory": [
    "Include earlier versions of each item",
    "Incluir versiones anteriores de cada documento",
    "包含每个项目的早期版本",
    "항목마다 이전 버전도 넣기"
  ],
  "pdfPick": [
    "Untick anything you don't want in this PDF.",
    "Desmarque lo que no quiera en este PDF.",
    "取消勾选不想放进这个 PDF 的内容。",
    "이 PDF에 넣고 싶지 않은 것은 선택을 해제하세요."
  ],
  "NOTHING_CHOSEN": [
    "Tick at least one item for the PDF.",
    "Marque al menos un documento para el PDF.",
    "请至少勾选一个项目放进 PDF。",
    "PDF에 넣을 항목을 하나 이상 고르세요."
  ],
  "search": [
    "Search your vault",
    "Buscar en su bóveda",
    "搜索您的保险箱",
    "금고 검색"
  ],
  "searchNone": [
    "Nothing matches.",
    "No hay coincidencias.",
    "没有匹配的内容。",
    "맞는 항목이 없어요."
  ],
  "tagsShown": [
    "Tags",
    "Etiquetas",
    "标签",
    "태그"
  ],
  "tagFilter": [
    "Show only a tag",
    "Mostrar solo una etiqueta",
    "只看某个标签",
    "태그 하나만 보기"
  ],
  "eraseOpen": [
    "Erase everything on this device…",
    "Borrar todo en este dispositivo…",
    "清除这台设备上的所有内容…",
    "이 기기의 모든 것 지우기…"
  ],
  "eraseTitle": [
    "Erase everything on this device",
    "Borrar todo en este dispositivo",
    "清除这台设备上的所有内容",
    "이 기기의 모든 것 지우기"
  ],
  "eraseWarn": [
    "This deletes every paper, photo and note in KeepMyProof on this device, with the passcode and settings. A backup file you saved yourself is not touched. Anything not in a backup is gone for good.",
    "Esto elimina todos los documentos, fotos y notas de KeepMyProof en este dispositivo, junto con el código y los ajustes. Una copia de seguridad que usted guardó no se toca. Lo que no esté en una copia de seguridad se pierde para siempre.",
    "这会删除这台设备上 KeepMyProof 里的所有文件、照片和笔记，以及密码和设置。您自己保存的备份文件不受影响。不在备份里的内容将永久删除。",
    "이 기기의 KeepMyProof에 있는 모든 서류, 사진, 메모와 암호, 설정이 지워져요. 직접 저장한 백업 파일은 그대로 남아요. 백업에 없는 것은 영구히 지워져요."
  ],
  "eraseCode": [
    "Type your passcode to erase",
    "Escriba su código para borrar",
    "输入密码以清除",
    "지우려면 암호를 입력하세요"
  ],
  "eraseNow": [
    "Erase everything",
    "Borrar todo",
    "全部清除",
    "모두 지우기"
  ],
  "erased": [
    "Everything on this device was erased.",
    "Se borró todo en este dispositivo.",
    "这台设备上的所有内容都已清除。",
    "이 기기의 모든 것을 지웠어요."
  ],
  "changeCode": [
    "Change passcode ›",
    "Cambiar el código ›",
    "更改密码 ›",
    "암호 바꾸기 ›"
  ],
  "currentCode": [
    "Current passcode",
    "Código actual",
    "当前密码",
    "현재 암호"
  ],
  "codeChanged": [
    "Your new passcode is set.",
    "Su nuevo código está listo.",
    "新密码已设置。",
    "새 암호를 설정했어요."
  ],
  "renewWords": [
    "Make new recovery words ›",
    "Crear nuevas palabras de recuperación ›",
    "生成新的恢复短语 ›",
    "새 복구 문구 만들기 ›"
  ],
  "renewWhy": [
    "Lost the paper with your 12 words? Make new ones here. Backups made before still open only with the old words, so make a new backup afterwards.",
    "¿Perdió el papel con sus 12 palabras? Cree otras aquí. Las copias de seguridad anteriores solo se abren con las palabras viejas, así que haga una copia nueva después.",
    "写有 12 个词的纸丢了？可以在这里生成新的。之前的备份仍然只能用旧短语打开，所以之后请重新备份。",
    "12개 단어를 적은 종이를 잃어버렸나요? 여기서 새로 만드세요. 이전 백업은 예전 단어로만 열리니, 그다음 새로 백업하세요."
  ],
  "renewCode": [
    "Your passcode, to make new words",
    "Su código, para crear palabras nuevas",
    "输入密码以生成新短语",
    "새 문구를 만들려면 암호를 입력하세요"
  ],
  "continue": [
    "Continue ›",
    "Continuar ›",
    "继续 ›",
    "계속 ›"
  ],
  "wordsRenewed": [
    "New words saved. Now make a new backup with them.",
    "Palabras nuevas guardadas. Ahora haga una copia de seguridad nueva con ellas.",
    "新短语已保存。现在请用它重新备份。",
    "새 문구를 저장했어요. 이제 새 문구로 다시 백업하세요."
  ],
  "checkNow": [
    "Saved it? Now check it: choose the backup file you just saved.",
    "¿La guardó? Ahora compruébela: elija el archivo de copia que acaba de guardar.",
    "保存好了吗？现在检查一下：选择刚才保存的备份文件。",
    "저장했나요? 이제 확인하세요: 방금 저장한 백업 파일을 고르세요."
  ],
  "cannotShow": [
    "This kind of file can't be shown here. “Also save the original files” gives you the file itself.",
    "Este tipo de archivo no se puede mostrar aquí. “Guardar también los originales” le da el archivo.",
    "这类文件无法在这里显示。“同时保存原始文件”可以取得文件本身。",
    "이런 종류의 파일은 여기서 보여 줄 수 없어요. '원본 파일도 저장'으로 파일을 받을 수 있어요."
  ],
  "waitSeconds": [
    "Too many wrong tries. You can try again in {n} seconds. Wrong guesses never erase anything you kept.",
    "Demasiados intentos incorrectos. Puede volver a intentarlo en {n} segundos. Los intentos incorrectos nunca borran nada de lo que guardó.",
    "输错次数过多。{n} 秒后可以再试。输错密码绝不会删除您保存的任何内容。",
    "잘못 입력한 횟수가 많아요. {n}초 뒤에 다시 시도할 수 있어요. 잘못 입력해도 보관한 것은 절대 지워지지 않아요."
  ],
  "waitMinutes": [
    "Too many wrong tries. You can try again in {n} minutes. Wrong guesses never erase anything you kept.",
    "Demasiados intentos incorrectos. Puede volver a intentarlo en {n} minutos. Los intentos incorrectos nunca borran nada de lo que guardó.",
    "输错次数过多。{n} 分钟后可以再试。输错密码绝不会删除您保存的任何内容。",
    "잘못 입력한 횟수가 많아요. {n}분 뒤에 다시 시도할 수 있어요. 잘못 입력해도 보관한 것은 절대 지워지지 않아요."
  ],
  "storeLoading": [
    "Getting the prices from {store}…",
    "Obteniendo los precios de {store}…",
    "正在从 {store} 获取价格…",
    "{store}에서 가격을 불러오는 중이에요…"
  ],
  "storeMissing": [
    "{store} didn't send the Plus prices this time. Try again in a moment. Nothing was charged.",
    "{store} no envió los precios de Plus esta vez. Vuelva a intentarlo en un momento. No se cobró nada.",
    "{store} 这次没有返回 Plus 的价格。请稍后再试。没有扣任何费用。",
    "{store}에서 이번에는 Plus 가격을 보내지 않았어요. 잠시 후 다시 시도하세요. 요금은 청구되지 않았어요."
  ],
  "storeFailed": [
    "Couldn't reach {store}. Check your connection and try again. Nothing was charged.",
    "No se pudo conectar con {store}. Revise su conexión y vuelva a intentarlo. No se cobró nada.",
    "无法连接 {store}。请检查网络连接后再试。没有扣任何费用。",
    "{store}에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 시도하세요. 요금은 청구되지 않았어요."
  ],
  "retry": [
    "Try again ↻",
    "Intentar de nuevo ↻",
    "再试一次 ↻",
    "다시 시도 ↻"
  ],
  "copyWords": [
    "Copy or share the words ›",
    "Copiar o compartir las palabras ›",
    "复制或分享这些单词 ›",
    "단어 복사 또는 공유 ›"
  ],
  "copyWordsHint": [
    "Other apps can read what you copy. Writing the words on paper is the safest.",
    "Otras apps pueden leer lo que copia. Escribir las palabras en papel es lo más seguro.",
    "其他应用可以读取您复制的内容。把单词写在纸上最安全。",
    "복사한 내용은 다른 앱이 읽을 수 있어요. 종이에 적어 두는 것이 가장 안전해요."
  ],
  "addNote": [
    "+ Add a note",
    "+ Agregar una nota",
    "+ 添加备注",
    "+ 메모 추가"
  ],
  "closeView": [
    "✕ Close",
    "✕ Cerrar",
    "✕ 关闭",
    "✕ 닫기"
  ],
  "photoZoom": [
    "Tap the photo to see it full screen. Pinch to zoom.",
    "Toque la foto para verla en pantalla completa. Pellizque para ampliar.",
    "点按照片可全屏查看，双指可缩放。",
    "사진을 누르면 전체 화면으로 보여요. 두 손가락으로 확대할 수 있어요."
  ],
  "photoFullScreen": [
    "Tap the photo to see it full screen.",
    "Toque la foto para verla en pantalla completa.",
    "点按照片可全屏查看。",
    "사진을 누르면 전체 화면으로 보여요."
  ],
  "workingCheck": [
    "Checking your passcode and opening your vault…",
    "Comprobando su código y abriendo su bóveda…",
    "正在核对密码并打开您的保险箱…",
    "암호를 확인하고 금고를 여는 중이에요…"
  ],
  "photoCamera": [
    "Taken with the camera and kept only in KeepMyProof. It is not in your Photos or Gallery app.",
    "Tomada con la cámara y guardada solo en KeepMyProof. No está en su app Fotos ni en la Galería.",
    "用相机拍摄，只保存在 KeepMyProof 中，不在您的“照片”或图库应用里。",
    "카메라로 찍어 KeepMyProof에만 보관돼요. 사진 앱이나 갤러리에는 없어요."
  ],
  "takePhoto": [
    "Take a photo ›",
    "Tomar una foto ›",
    "拍照 ›",
    "사진 찍기 ›"
  ],
  "workingCamera": [
    "Opening the camera…",
    "Abriendo la cámara…",
    "正在打开相机…",
    "카메라를 여는 중이에요…"
  ],
  "cameraOff": [
    "The camera is off for KeepMyProof, so your photos opened instead. To take photos here, turn on Camera for KeepMyProof in Settings.",
    "La cámara está desactivada para KeepMyProof, así que se abrieron sus fotos. Para tomar fotos aquí, active la Cámara para KeepMyProof en Configuración.",
    "KeepMyProof 的相机权限已关闭，所以为您打开了照片。若要在这里拍照，请在“设置”中为 KeepMyProof 打开“相机”。",
    "KeepMyProof의 카메라 권한이 꺼져 있어 사진 보관함을 대신 열었어요. 여기서 사진을 찍으려면 설정에서 KeepMyProof의 카메라를 켜 주세요."
  ],
  "cameraNone": [
    "The camera did not open, so your photos opened instead.",
    "La cámara no se abrió, así que se abrieron sus fotos.",
    "相机没有打开，所以为您打开了照片。",
    "카메라가 열리지 않아 사진 보관함을 대신 열었어요."
  ],
  "tenantHow": [
    "Take photos of every room the day you move in and again the day you move out, and pick that room's line when you save. Keep the lease, receipts, repair requests and any letter about your deposit here too.",
    "Tome fotos de cada cuarto el día que se muda y otra vez el día que se va, y elija la línea de ese cuarto al guardar. Guarde aquí también el contrato, los recibos, las solicitudes de reparación y cualquier carta sobre su depósito.",
    "搬入当天和搬出当天都给每个房间拍照，保存时选择该房间那一行。租约、收据、维修请求和有关押金的信件也放在这里。",
    "입주하는 날과 퇴거하는 날에 방마다 사진을 찍고, 저장할 때 그 방의 줄을 고르세요. 임대 계약서, 영수증, 수리 요청, 보증금에 관한 편지도 여기에 보관하세요."
  ],
  "tenantFoot": [
    "Dated and organized, ready to share if you need to. Educational only. Not legal advice.",
    "Con fecha y en orden, listo para compartir si lo necesita. Solo para información. No es asesoría legal.",
    "注明日期、整理有序，需要时方便分享。仅供参考，不构成法律建议。",
    "날짜가 적혀 있고 정리되어 있어 필요할 때 공유하기 쉬워요. 정보 제공용입니다. 법률 자문이 아닙니다."
  ],
  "inventoryHow": [
    "One item per entry: a photo of the thing, its name, the room's line, and the purchase date as the date. Add the receipt as a second item on the same line, and write the price or serial number in the note.",
    "Una cosa por entrada: una foto del objeto, su nombre, la línea del cuarto y la fecha de compra como fecha. Agregue el recibo como otra entrada en la misma línea y escriba el precio o el número de serie en la nota.",
    "每件物品记一条：物品照片、名称、所在房间那一行，日期填购买日期。把收据作为同一行的另一条加入，在备注里写上价格或序列号。",
    "물건 하나에 항목 하나: 물건 사진, 이름, 방의 줄, 날짜에는 구입한 날을 넣으세요. 영수증은 같은 줄에 항목을 하나 더 만들어 넣고, 가격이나 일련번호는 메모에 적으세요."
  ],
  "inventoryFoot": [
    "Dated and organized, ready to share with your insurer if you need to. Educational only. Not insurance or legal advice.",
    "Con fecha y en orden, listo para compartir con su aseguradora si lo necesita. Solo para información. No es asesoría de seguros ni legal.",
    "注明日期、整理有序，需要时方便与保险公司分享。仅供参考，不构成保险或法律建议。",
    "날짜가 적혀 있고 정리되어 있어 필요할 때 보험사와 공유하기 쉬워요. 정보 제공용입니다. 보험 또는 법률 자문이 아닙니다."
  ],
  "workingPhotos": [
    "Reading your photos…",
    "Leyendo sus fotos…",
    "正在读取您的照片…",
    "사진을 읽는 중이에요…"
  ],
  "workingSave": [
    "Locking and saving on this device…",
    "Protegiendo y guardando en este dispositivo…",
    "正在加密并保存到这台设备…",
    "암호화해서 이 기기에 저장하는 중이에요…"
  ],
  "workingFile": [
    "Opening the file…",
    "Abriendo el archivo…",
    "正在打开文件…",
    "파일을 여는 중이에요…"
  ],
  "workingPdf": [
    "Making the PDF…",
    "Creando el PDF…",
    "正在生成 PDF…",
    "PDF를 만드는 중이에요…"
  ],
  "plusOn": [
    "✓ Plus is on, yours for life.",
    "✓ Plus está activo, suyo de por vida.",
    "✓ Plus 已开启，终身归您所有。",
    "✓ Plus가 켜져 있어요. 평생 내 것이에요."
  ],
  "plusLines": [
    "Your own lines on any checklist (+ Add a line in a folder)",
    "Sus propias líneas en cualquier lista (+ Agregar una línea en una carpeta)",
    "在任何清单上添加您自己的项目（在文件夹里点“+ 添加一行”）",
    "어느 체크리스트에나 나만의 줄 추가 (폴더에서 + 줄 추가)"
  ],
  "plusTags": [
    "Tags on any item, and a tag filter in each folder",
    "Etiquetas en cualquier documento y un filtro por etiqueta en cada carpeta",
    "给任何项目加标签，每个文件夹都能按标签筛选",
    "항목마다 태그를 달고, 폴더마다 태그로 골라 보기"
  ],
  "photoCopyPlain": [
    "Keeps a private copy here. The original stays where it was.",
    "Guarda una copia privada aquí. El original se queda donde estaba.",
    "在这里保存一份私密副本。原件仍留在原来的位置。",
    "여기에 비공개 사본을 보관해요. 원본은 원래 있던 곳에 그대로 있어요."
  ],
  "itemPdf": [
    "Make a PDF of this item ›",
    "Hacer un PDF de este documento ›",
    "把这一项做成 PDF ›",
    "이 항목을 PDF로 만들기 ›"
  ],
  "ownFoot": [
    "Dated and organized, ready to share when you need to.",
    "Con fecha y en orden, listo para compartir cuando lo necesite.",
    "注明日期、整理有序，需要时随时可以分享。",
    "날짜가 적혀 있고 정리되어 있어 필요할 때 바로 공유할 수 있어요."
  ],
  "planFree": [
    "Free forever for 25 items. Plus keeps every photo, receipt and pay stub, for one payment.",
    "Gratis para siempre hasta 25 documentos. Plus guarda cada foto, recibo y talón de pago, con un solo pago.",
    "25 项以内永久免费。Plus 一次付款，保存每张照片、收据和工资单。",
    "25개 항목까지 평생 무료예요. Plus는 한 번 결제로 모든 사진, 영수증, 급여 명세서를 보관해요."
  ],
  "planNear": [
    "{left} free items left. Photos of one move-in can use them up. Plus has no limit.",
    "Le quedan {left} documentos gratis. Las fotos de una sola mudanza pueden agotarlos. Plus no tiene límite.",
    "还剩 {left} 个免费项目。一次入住拍的照片就可能用完。Plus 不限数量。",
    "무료 항목이 {left}개 남았어요. 입주 사진만으로도 다 쓸 수 있어요. Plus는 제한이 없어요."
  ],
  "planNearOne": [
    "1 free item left. Keep the rest of your proof with Plus: no limit, one payment.",
    "Le queda 1 documento gratis. Guarde el resto de sus pruebas con Plus: sin límite, un solo pago.",
    "还剩 1 个免费项目。用 Plus 保存其余证据：不限数量，一次付款。",
    "무료 항목이 1개 남았어요. 나머지 증거는 Plus로 보관하세요. 제한 없이, 한 번 결제로요."
  ],
  "planFull": [
    "All 25 free items are used. Plus keeps your next photo, receipt and pay stub. What you kept stays open, and PDFs, backup and restore stay free.",
    "Ya usó los 25 documentos gratis. Plus guarda su próxima foto, recibo y talón de pago. Lo que guardó sigue abierto, y los PDF, la copia y la restauración siguen gratis.",
    "25 个免费项目已用完。Plus 可保存您接下来的照片、收据和工资单。已保存的内容仍可打开，PDF、备份和恢复依然免费。",
    "무료 항목 25개를 모두 썼어요. 다음 사진, 영수증, 급여 명세서는 Plus로 보관하세요. 보관한 것은 계속 열 수 있고 PDF, 백업, 복원도 계속 무료예요."
  ],
  "planPlus": [
    "Yours for life: unlimited items, your own folders, tags and date-range PDFs.",
    "Suyo de por vida: documentos sin límite, sus propias carpetas, etiquetas y PDF por fechas.",
    "终身归您所有：不限数量的项目、您自己的文件夹、标签和按日期范围的 PDF。",
    "평생 내 것이에요: 무제한 항목, 나만의 폴더, 태그, 기간별 PDF."
  ],
  "getPlus": [
    "Get unlimited items · {price} once ›",
    "Documentos sin límite · {price} una vez ›",
    "获取不限数量 · 一次性 {price} ›",
    "무제한 항목 받기 · {price} 한 번 결제 ›"
  ],
  "getPlusNoPrice": [
    "Get unlimited items ›",
    "Obtener documentos sin límite ›",
    "获取不限数量的项目 ›",
    "무제한 항목 받기 ›"
  ],
  "plusThanks": [
    "Thank you. Plus is on, for life.",
    "Gracias. Plus está activo, de por vida.",
    "谢谢！Plus 已开启，终身有效。",
    "감사합니다. Plus가 켜졌어요. 평생 쓸 수 있어요."
  ],
  "buyCancelled": [
    "The purchase wasn't finished, so you were not charged. You can try again any time.",
    "La compra no se terminó, así que no se le cobró. Puede intentarlo de nuevo cuando quiera.",
    "购买没有完成，因此没有扣费。您可以随时再试。",
    "구매가 끝나지 않아서 요금이 청구되지 않았어요. 언제든 다시 시도할 수 있어요."
  ],
  "buyPending": [
    "Waiting for approval from {store}. Plus turns on once it is approved; tap Restore purchases to check.",
    "Esperando la aprobación de {store}. Plus se activa en cuanto se apruebe; toque Restaurar compras para comprobarlo.",
    "正在等待 {store} 批准。批准后 Plus 就会开启；点“恢复购买”即可查看。",
    "{store}의 승인을 기다리고 있어요. 승인되면 Plus가 켜져요. 구매 복원을 눌러 확인하세요."
  ],
  "buyFailed": [
    "{store} didn't finish the purchase (code {code}). Try again. If you were charged, tap Restore purchases.",
    "{store} no terminó la compra (código {code}). Inténtelo de nuevo. Si se le cobró, toque Restaurar compras.",
    "{store} 没有完成购买（代码 {code}）。请再试一次。如果已扣费，请点“恢复购买”。",
    "{store}에서 구매를 끝내지 못했어요(코드 {code}). 다시 시도하세요. 요금이 청구됐다면 구매 복원을 누르세요."
  ],
  "buyOwned": [
    "{store} says you already own Plus. Tap Restore purchases to turn it on.",
    "{store} indica que ya tiene Plus. Toque Restaurar compras para activarlo.",
    "{store} 显示您已拥有 Plus。点“恢复购买”即可开启。",
    "{store}에 따르면 이미 Plus를 갖고 있어요. 구매 복원을 눌러 켜세요."
  ],
  "buyNotPlus": [
    "{store} took the purchase, but Plus has not turned on yet. Tap Restore purchases.",
    "{store} registró la compra, pero Plus aún no se activó. Toque Restaurar compras.",
    "{store} 已收到购买，但 Plus 还没有开启。请点“恢复购买”。",
    "{store}에서 구매는 처리됐지만 Plus가 아직 켜지지 않았어요. 구매 복원을 누르세요."
  ],
  "noPurchaseApple": [
    "No Plus purchase found for this Apple ID. Nothing you kept has changed.",
    "No se encontró una compra de Plus para este ID de Apple. Nada de lo que guardó cambió.",
    "这个 Apple 账户没有 Plus 购买记录。您保存的内容没有任何改变。",
    "이 Apple 계정에서 Plus 구매 내역을 찾지 못했어요. 보관한 것은 바뀌지 않았어요."
  ],
  "noPurchaseGoogle": [
    "No Plus purchase found for this Google account. Nothing you kept has changed.",
    "No se encontró una compra de Plus para esta cuenta de Google. Nada de lo que guardó cambió.",
    "这个 Google 账号没有 Plus 购买记录。您保存的内容没有任何改变。",
    "이 Google 계정에서 Plus 구매 내역을 찾지 못했어요. 보관한 것은 바뀌지 않았어요."
  ],
  "storeDetails": [
    "Details ›",
    "Detalles ›",
    "详情 ›",
    "자세히 ›"
  ],
  "restoreFailed": [
    "Couldn't check purchases with {store} (code {code}). Nothing you kept has changed. Try again.",
    "No se pudieron comprobar las compras con {store} (código {code}). Nada de lo que guardó cambió. Inténtelo de nuevo.",
    "无法向 {store} 查询购买记录（代码 {code}）。您保存的内容没有任何改变。请再试一次。",
    "{store}에서 구매 내역을 확인하지 못했어요(코드 {code}). 보관한 것은 바뀌지 않았어요. 다시 시도하세요."
  ]
} as const satisfies Record<string, readonly [en: string, es: string, zh: string, ko: string]>;
export type StringKey = keyof typeof strings;
export function copy(lang: Lang) { return (key: StringKey, values: Record<string,string|number> = {}): string => {
  const at = LANGS.indexOf(lang);
  if (at < 0) throw Error(`LANG_UNKNOWN ${lang}`);
  let s: string = strings[key][at];
  for (const [name,value] of Object.entries(values)) s = s.replaceAll(`{${name}}`, String(value));
  return lang === 'ko' ? koParticles(s) : s;
}; }
/**
 * Korean "(으)로" after a filled-in word becomes the one form that word takes (video watch 28 Nov 2026, finding 10:
 * "Face ID(으)로도 열기" read as machine text). 으로 after a final consonant other than ㄹ (지문으로, 얼굴 인식으로);
 * 로 after a vowel or ㄹ, and after a Latin word, read as its last letter's Korean name (Face ID로, Touch ID로),
 * except M and N, whose names end in a consonant (엠, 엔).
 */
export function koParticles(text: string): string {
  return text.replace(/([^\s{}])\(으\)로/g, (_, last: string) => {
    const code = last.charCodeAt(0) - 0xAC00;
    const consonant = code >= 0 && code < 11172 ? code % 28 !== 0 && code % 28 !== 8 : /[mn]/i.test(last);
    return last + (consonant ? '으로' : '로');
  });
}
