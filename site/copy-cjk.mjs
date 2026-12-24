// Simplified Chinese (zh-Hans) and Korean (ko) for US residents (owner's yes, 2 Nov 2026): the five
// folder hubs and checklist PDFs in both, state pages in Chinese for divorce and in Korean for
// executor (the topics with US-specific search signal). Launched without a native reader, as Spanish
// is (owner ruling 2 Nov 2026). Same gate and banned words as every language (site/lib/gate.mjs).
import { folderCount } from './lib/folders.mjs';
import { storeLine } from './lib/stores.mjs';
export const LANG_NAME = { en: 'English', es: 'Español', zh: '中文', ko: '한국어' };
export const HREFLANG = { en: 'en', es: 'es', zh: 'zh-Hans', ko: 'ko' };

export const COPY_CJK = {
  zh: {
    lang: 'zh-Hans', locale: 'zh_CN', dateLocale: 'zh-CN',
    comingSoon: '即将登陆 App Store（iPhone）和 Google Play（Android）。',
    vaultBar: { badge: '照片和文件的私密保险箱', line: '您的照片和文件私密保险箱：用密码或 Face ID 锁住。您的副本不会出现在相册里；在 iPhone 上，如果您开启这个选项，它会提出删除原件，在 Android 上请您自己删除原件。',
      see: '查看私密保险箱 ›', nav: '私密保险箱', chips: ['密码或 Face ID 锁定', '副本不出现在相册里', '按日期整理文件、截图和短信的文件夹'],
      stores: ['App Store（iPhone）', 'Google Play（Android）'], soonTag: '即将推出' },
    getIt: '下载 KeepMyProof', appStore: '在 App Store 打开 ›', googlePlay: '在 Google Play 打开 ›',
    factSentence: (n) => `KeepMyProof 是一款私密手机应用，用来把离婚、子女监护、职场、VA 索赔、遗产执行和 IEP 文件的副本保存在带清单的文件夹里。文件加密保存在手机上，无需账户，没有广告。前 ${n} 项免费。应用界面有英文、西班牙文、中文和韩文。`,
    offer: (n, p) => `前 ${n} 项免费，之后一次性支付 $${p.lifetimeUSD}`,
    iphoneNotOut: 'KeepMyProof 的 iPhone 版尚未在 App Store 上架。Android 版现已在 Google Play 上架。',
    disclaimer: '仅供参考，不构成法律建议。KeepMyProof 不是律师事务所，与 VA、任何法院或学校均无关联。',
    vaNote: 'KeepMyProof 只保存您的文件，不准备、不提交、也不评估任何索赔，与 VA 无关联。', vaLink: '查找 VA 认可的免费代表 ›',
    madeBy: 'KeepMyProof 的制作方：', updated: '更新于', contactLine: '有问题请发邮件至', free: '免费', plus: 'KeepMyProof Plus',
    nav: { home: 'KeepMyProof 中文', about: '关于我们（英文）', terms: '使用条款（英文）', privacy: '隐私政策（英文）', disclaimer: '免责声明（英文）', support: '帮助（英文）', checklists: '免费清单', tools: '免费工具（英文）', guides: '指南（英文）', facts: 'KeepMyProof 简介（英文）', alternatives: '替代方案（英文）' },
  },
  ko: {
    lang: 'ko', locale: 'ko_KR', dateLocale: 'ko-KR',
    comingSoon: 'App Store(iPhone)와 Google Play(Android) 출시 예정입니다.',
    vaultBar: { badge: '사진과 문서를 위한 비공개 보관함', line: '사진과 서류를 위한 비공개 보관함: 암호나 Face ID로 잠급니다. 보관한 사본은 카메라 롤에 보이지 않으며, iPhone에서는 이 옵션을 켜 두면 원본 삭제를 제안하고 Android에서는 직접 원본을 지웁니다.',
      see: '비공개 보관함 보기 ›', nav: '비공개 보관함', chips: ['암호 또는 Face ID 잠금', '사본은 카메라 롤에 보이지 않음', '서류, 스크린샷, 문자를 날짜별 폴더에'],
      stores: ['App Store(iPhone)', 'Google Play(Android)'], soonTag: '출시 예정' },
    getIt: 'KeepMyProof 받기', appStore: 'App Store에서 열기 ›', googlePlay: 'Google Play에서 열기 ›',
    factSentence: (n) => `KeepMyProof는 이혼, 양육권, 직장, VA 보상 청구, 유언 집행, IEP 서류의 사본을 체크리스트가 있는 폴더에 보관하는 비공개 휴대폰 앱입니다. 서류는 휴대폰에 암호화되어 저장되며 계정도 광고도 없습니다. ${n}개 항목까지 무료입니다. 앱은 영어, 스페인어, 중국어, 한국어로 제공됩니다.`,
    offer: (n, p) => `${n}개 항목까지 무료, 이후 $${p.lifetimeUSD} 한 번 결제`,
    iphoneNotOut: 'KeepMyProof iPhone 앱은 아직 App Store에 없습니다. Android 앱은 지금 Google Play에 있습니다.',
    disclaimer: '교육용 정보일 뿐이며 법률 자문이 아닙니다. KeepMyProof는 법률 사무소가 아니며 VA, 법원, 학교와 관련이 없습니다.',
    vaNote: 'KeepMyProof는 서류만 보관합니다. 청구를 준비하거나 제출하거나 평가하지 않으며 VA와 관련이 없습니다.', vaLink: 'VA 공인 무료 대리인 찾기 ›',
    madeBy: 'KeepMyProof 제작:', updated: '업데이트', contactLine: '문의 이메일:', free: '무료', plus: 'KeepMyProof Plus',
    nav: { home: 'KeepMyProof 한국어', about: '만든 곳(영어)', terms: '이용 약관(영어)', privacy: '개인정보 처리방침(영어)', disclaimer: '면책 고지(영어)', support: '고객 지원(영어)', checklists: '무료 체크리스트', tools: '무료 도구(영어)', guides: '가이드(영어)', facts: 'KeepMyProof 소개(영어)', alternatives: '대안 비교(영어)' },
  },
};

export const CC_CJK = {
  zh: {
    usTag: ' · 美国',
    byState: (folder) => `${folder}：美国各州规定`,
    byStateDesc: (folder, n, dc) => `${folder}：来自美国 ${n} 个州${dc ? '和华盛顿特区' : ''}官方来源的信息，每条都附有来源链接。仅供参考，不构成法律建议。`,
    statesIntro: '每个页面列出来自官方来源的信息，附上每个来源的链接和我们核对的日期。请选择您所在的州。',
    allStates: '所有州', stateLabel: (folder, state) => `${folder} · 美国${state}`,
    sourcesH: '官方来源怎么说？', checked: (d) => `核对于 ${d}`, sourcesChecked: (d) => `来源核对于 ${d}。`, sourcesCheckedRange: (a, b) => `来源核对于 ${a} 至 ${b}。`, linksH: '官方链接在哪里？', sourcesList: '来源：',
    keepH: '如何保存这些文件？',
    keepBody: '把您已有文件的副本按日期集中保存，事情发生当天就记下日期。KeepMyProof 是一款为此设计的私密手机应用：带清单的文件夹，每项都记录事情发生的日期和保存的日期，需要时可把整个文件夹做成一个 PDF。应用界面有英文、西班牙文、中文和韩文。',
    checklistCta: '下载免费可打印清单（PDF）', checklistNote: '一页纸，无需填写邮箱。', hubLink: (h) => `${h}：完整指南`,
    moreHere: (state) => `${state}的更多信息`, nearby: '邻近的州',
    subH1: (label) => `美国各州：${label}`,
    subtopicIntro: (label, n, dc) => `${label}：来自美国 ${n} 个州${dc ? '和华盛顿特区' : ''}官方来源的信息。每个州的页面都链接到全部来源，并注明我们核对的日期。`,
    faqH: '大家还问什么？', notAdvice: '仅供参考，不构成法律建议。',
    tails: (state) => ['请把您自己文件的副本按日期集中保存。', '采取行动前，请打开下面的官方链接查看最新规定。', `规定可能变化，请核对下面的每个官方来源，并就您的情况咨询在${state}执业的律师。`],
    vaTail: 'VA.gov 列出了可以免费协助索赔的认可代表。',
    faq: ({ state, names, date, from = date, to = date, va }) => [
      [`这些关于${state}的信息从哪里来？`, `本页每条信息都来自官方来源：${names}。我们在 ${date || `${from} 至 ${to} 期间`} 核对过每个来源仍然这样写。规定和表格可能变化，依据之前请打开官方链接阅读最新版本。`],
      ['这是法律建议吗？', `不是。本页仅供参考，不构成法律建议。KeepMyProof 不是律师事务所${va ? '，与 VA 无关联，也不准备、提交或评估索赔' : ''}。关于您的具体情况，请咨询${va ? 'VA 认可的免费代表（VA.gov 按州列出）' : `在${state}执业的律师或法院的自助服务中心`}。`],
    ],
    storeLine: () => storeLine('zh'),
    checklistsTitle: '免费可打印清单：离婚、职场、VA、遗产执行、IEP、租房、家庭物品（美国）| KeepMyProof', checklistsH1: '免费可打印清单（美国）',
    checklistsDesc: `${folderCount('zh')}份免费的一页清单，适用于在美国生活的人：离婚文件、职场证据、VA 索赔文件、遗产执行人文件、IEP 文件夹、租客搬入搬出和家庭物品清单。中文版，无需邮箱。`,
    checklistsAnswer: `这${folderCount('zh')}份一页清单列出在美国办理离婚、处理职场问题、申请 VA 伤残索赔、处理父母遗产、孩子的 IEP、租房以及整理家庭物品时通常需要的文件。打印一份，勾出您已有的文件，并写下拿到每份文件的日期。完全免费，无需邮箱或账户。`,
    pdfLink: '可打印清单（PDF）', pdfIntro: '勾出您已有的文件，并写下拿到的日期。只保存您有权持有的文件副本。', pdfDate: '拿到日期',
  },
  ko: {
    usTag: ' · 미국',
    byState: (folder) => `${folder}: 미국 주별 규정`,
    byStateDesc: (folder, n, dc) => `${folder}: 미국 ${n}개 주${dc ? '와 워싱턴 DC' : ''}의 공식 출처에서 가져온 정보이며, 출처마다 링크가 있습니다. 교육용 정보일 뿐이며 법률 자문이 아닙니다.`,
    statesIntro: '각 페이지에는 공식 출처에서 가져온 정보와 출처 링크, 저희가 확인한 날짜가 있습니다. 거주하는 주를 고르세요.',
    allStates: '모든 주', stateLabel: (folder, state) => `${folder} · 미국 ${state}`,
    sourcesH: '공식 출처에는 무엇이 나와 있나요?', checked: (d) => `${d} 확인`, sourcesChecked: (d) => `출처 확인일: ${d}.`, sourcesCheckedRange: (a, b) => `출처 확인일: ${a}~${b}.`, linksH: '공식 링크는 어디에 있나요?', sourcesList: '출처:',
    keepH: '이 서류는 어떻게 보관하나요?',
    keepBody: '가지고 있는 서류의 사본을 날짜별로 한곳에 모으고, 일이 생긴 날에 바로 날짜를 적어 두세요. KeepMyProof는 이를 위한 비공개 휴대폰 앱입니다. 체크리스트가 있는 폴더, 일이 일어난 날과 저장한 날, 필요할 때 폴더 전체를 PDF 하나로 만드는 기능이 있습니다. 앱은 영어, 스페인어, 중국어, 한국어로 제공됩니다.',
    checklistCta: '무료 인쇄용 체크리스트 받기(PDF)', checklistNote: '한 페이지, 이메일 없이 받을 수 있습니다.', hubLink: (h) => `${h}: 전체 안내`,
    moreHere: (state) => `${state} 관련 정보 더 보기`, nearby: '인접한 주',
    subH1: (label) => `미국 주별 안내: ${label}`,
    subtopicIntro: (label, n, dc) => `${label}: 미국 ${n}개 주${dc ? '와 워싱턴 DC' : ''}의 공식 출처에서 가져온 정보입니다. 각 주 페이지에는 모든 출처 링크와 저희가 확인한 날짜가 있습니다.`,
    faqH: '사람들이 또 무엇을 묻나요?', notAdvice: '교육용 정보일 뿐이며 법률 자문이 아닙니다.',
    tails: (state) => ['내 서류의 사본은 날짜별로 한곳에 보관하세요.', '행동하기 전에 아래 공식 링크에서 현재 규정을 확인하세요.', `규정은 바뀔 수 있으니 아래 공식 출처를 모두 확인하고, 본인 상황은 ${state}에서 자격이 있는 변호사와 상담하세요.`],
    vaTail: 'VA.gov에는 청구를 무료로 도와주는 공인 대리인 목록이 있습니다.',
    faq: ({ state, names, date, from = date, to = date, va }) => [
      [`${state} 정보는 어디에서 왔나요?`, `이 페이지의 정보는 모두 공식 출처에서 가져왔습니다: ${names}. ${date ? `${date}에` : `${from}부터 ${to}까지`} 각 출처가 여전히 같은 내용을 담고 있는지 확인했습니다. 규정과 양식은 바뀔 수 있으니 판단하기 전에 공식 링크에서 최신 내용을 읽어 보세요.`],
      ['법률 자문인가요?', `아닙니다. 이 페이지는 교육용 정보일 뿐이며 법률 자문이 아닙니다. KeepMyProof는 법률 사무소가 아닙니다${va ? '. VA와 관련이 없으며 청구를 준비, 제출, 평가하지 않습니다' : ''}. 본인 상황에 대한 조언은 ${va ? 'VA 공인 무료 대리인(VA.gov에서 주별로 찾을 수 있습니다)' : `${state}에서 자격이 있는 변호사나 법원의 셀프 헬프 센터`}에 문의하세요.`],
    ],
    storeLine: () => storeLine('ko'),
    checklistsTitle: '무료 인쇄용 체크리스트: 이혼, 직장, VA, 유언 집행, IEP, 임대, 집 물품(미국) | KeepMyProof', checklistsH1: '무료 인쇄용 체크리스트(미국)',
    checklistsDesc: `미국에 사는 분을 위한 무료 한 페이지 체크리스트 ${folderCount('ko')} 가지: 이혼 서류, 직장 내 증거, VA 청구 서류, 유언 집행인 서류, IEP 바인더, 세입자 입주·퇴거, 집 물품 목록. 한국어, 이메일 불필요.`,
    checklistsAnswer: `이 ${folderCount('ko')} 가지 한 페이지 체크리스트는 미국에서 이혼, 직장 문제, VA 장애 보상 청구, 부모님의 유산 정리, 자녀의 IEP, 집 임대, 집 물품 목록을 준비할 때 흔히 모으는 서류를 정리한 것입니다. 인쇄해서 이미 가진 서류에 표시하고 받은 날짜를 적으세요. 이메일이나 계정 없이 무료입니다.`,
    pdfLink: '인쇄용 체크리스트(PDF)', pdfIntro: '이미 가진 서류에 표시하고 받은 날짜를 적으세요. 가질 권리가 있는 서류의 사본만 보관하세요.', pdfDate: '받은 날짜',
  },
};

// Folder names and checklist items in Chinese and Korean come from ../topics.json (the app's approved list).

export const STATES_CJK = {
  zh: { AL: '阿拉巴马州', AK: '阿拉斯加州', AZ: '亚利桑那州', AR: '阿肯色州', CA: '加利福尼亚州', CO: '科罗拉多州', CT: '康涅狄格州', DE: '特拉华州', DC: '华盛顿特区', FL: '佛罗里达州', GA: '佐治亚州', HI: '夏威夷州', ID: '爱达荷州', IL: '伊利诺伊州', IN: '印第安纳州', IA: '艾奥瓦州', KS: '堪萨斯州', KY: '肯塔基州', LA: '路易斯安那州', ME: '缅因州', MD: '马里兰州', MA: '马萨诸塞州', MI: '密歇根州', MN: '明尼苏达州', MS: '密西西比州', MO: '密苏里州', MT: '蒙大拿州', NE: '内布拉斯加州', NV: '内华达州', NH: '新罕布什尔州', NJ: '新泽西州', NM: '新墨西哥州', NY: '纽约州', NC: '北卡罗来纳州', ND: '北达科他州', OH: '俄亥俄州', OK: '俄克拉何马州', OR: '俄勒冈州', PA: '宾夕法尼亚州', RI: '罗得岛州', SC: '南卡罗来纳州', SD: '南达科他州', TN: '田纳西州', TX: '得克萨斯州', UT: '犹他州', VT: '佛蒙特州', VA: '弗吉尼亚州', WA: '华盛顿州', WV: '西弗吉尼亚州', WI: '威斯康星州', WY: '怀俄明州' },
  ko: { AL: '앨라배마주', AK: '알래스카주', AZ: '애리조나주', AR: '아칸소주', CA: '캘리포니아주', CO: '콜로라도주', CT: '코네티컷주', DE: '델라웨어주', DC: '워싱턴 DC', FL: '플로리다주', GA: '조지아주', HI: '하와이주', ID: '아이다호주', IL: '일리노이주', IN: '인디애나주', IA: '아이오와주', KS: '캔자스주', KY: '켄터키주', LA: '루이지애나주', ME: '메인주', MD: '메릴랜드주', MA: '매사추세츠주', MI: '미시간주', MN: '미네소타주', MS: '미시시피주', MO: '미주리주', MT: '몬태나주', NE: '네브래스카주', NV: '네바다주', NH: '뉴햄프셔주', NJ: '뉴저지주', NM: '뉴멕시코주', NY: '뉴욕주', NC: '노스캐롤라이나주', ND: '노스다코타주', OH: '오하이오주', OK: '오클라호마주', OR: '오리건주', PA: '펜실베이니아주', RI: '로드아일랜드주', SC: '사우스캐롤라이나주', SD: '사우스다코타주', TN: '테네시주', TX: '텍사스주', UT: '유타주', VT: '버몬트주', VA: '버지니아주', WA: '워싱턴주', WV: '웨스트버지니아주', WI: '위스콘신주', WY: '와이오밍주' },
};

// The five hubs in Chinese and Korean (answers sized for a quotable short answer; links official only).
export const HUBS_CJK = {
  'tenant-repairs-deposit': {
    zh: { slug: 'tenant-move-in-move-out-checklist', title: '美国租客搬入和搬出清单：要保存的照片和文件 | KeepMyProof', desc: '美国租客搬入和搬出时要保存什么：每个房间的照片、租约、押金收据、维修请求和押金信件，附免费可打印清单和各州押金退还期限。', h1: '美国租客搬入和搬出清单',
      answer: '搬入当天和搬出当天，都给每个房间拍照：地板、墙面、电器、门窗和水电表。保存租约、房东的检查表、押金和房租收据、维修请求和回复，以及有关押金的任何信件。在每份文件上写明日期，并把自己的副本与房东的应用分开保存。', statesH: '美国各州的押金退还期限',
      faq: [['搬入时应该拍什么？', '每个房间都先从门口拍全景，再拍细节：地板、墙面、天花板、窗户、门、橱柜、电器内外、设施和水电表。已经磨损或损坏的地方也要拍下来，并保存房东的入住检查表和您的备注。', null], ['房东必须在多长时间内退还押金？', '各州规定不同。这里的每个州页面都引用该州自己的法律，附上链接，并注明我们核对的日期。法律会变，行动前请阅读现行条文，或咨询租客援助机构或法律援助。', null], ['在哪里可以找到所在州的租客帮助？', '美国住房和城市发展部（HUD）按州列出租客的权利、法律和保护措施，并附有州政府机构和法律援助的链接（英文）。', { url: 'https://www.hud.gov/states', label: 'HUD: tenant rights by state' }], ['这是法律建议吗？', '不是。本页仅供参考，不构成法律建议。KeepMyProof 只保存您自己的照片和文件，不评判押金纠纷。如需建议，请咨询租客权益机构、法律援助或您所在州执业的律师。', null]] },
    ko: { slug: 'tenant-move-in-move-out-checklist', title: '미국 세입자 입주·퇴거 체크리스트: 보관할 사진과 서류 | KeepMyProof', desc: '미국 세입자가 입주와 퇴거 때 보관할 것: 방마다 찍은 사진, 임대 계약서, 보증금 영수증, 수리 요청, 보증금 편지. 무료 인쇄용 체크리스트와 주별 보증금 반환 기한.', h1: '미국 세입자 입주·퇴거 체크리스트',
      answer: '입주하는 날과 퇴거하는 날에 방마다 사진을 찍으세요. 바닥, 벽, 가전, 문, 창문, 계량기입니다. 임대 계약서, 집주인의 점검표, 보증금과 월세 영수증, 수리 요청과 답변, 보증금에 관한 편지를 보관하세요. 모든 것에 날짜를 적고, 내 사본은 집주인 앱과 따로 보관하세요.', statesH: '미국 주별 보증금 반환 기한',
      faq: [['입주할 때 무엇을 찍어야 하나요?', '방마다 먼저 문 앞에서 전체를 찍고, 그다음 가까이에서 바닥, 벽, 천장, 창문, 문, 수납장, 가전 안팎, 설비, 계량기를 찍으세요. 이미 닳거나 망가진 곳도 찍고, 집주인의 입주 점검표에 메모를 적어 함께 보관하세요.', null], ['집주인은 언제까지 보증금을 돌려줘야 하나요?', '주마다 다릅니다. 여기 있는 주별 페이지는 그 주의 법을 인용하고 링크와 확인한 날짜를 보여 줍니다. 법은 바뀌므로 행동하기 전에 현재 조문을 읽거나 세입자 지원 기관, 법률 구조 기관에 물어보세요.', null], ['우리 주의 세입자 도움은 어디서 찾나요?', '미국 주택도시개발부(HUD)는 주별로 세입자의 권리, 법, 보호 제도를 안내하고 주 정부 기관과 법률 지원 링크를 제공합니다(영어).', { url: 'https://www.hud.gov/states', label: 'HUD: tenant rights by state' }], ['이것은 법률 자문인가요?', '아닙니다. 이 페이지는 정보 제공용이며 법률 자문이 아닙니다. KeepMyProof는 내 사진과 서류를 보관할 뿐 보증금 분쟁을 판단하지 않습니다. 조언이 필요하면 세입자 권리 기관, 법률 구조 기관, 거주하는 주의 변호사에게 문의하세요.', null]] },
  },
  'home-inventory': {
    zh: { slug: 'home-inventory', title: '用于保险的家庭物品清单：按房间列出 | KeepMyProof', desc: '免费可打印的美国家庭物品清单，按房间整理：要拍什么、要保存的购买日期、收据和序列号，以及把副本放在火灾或水灾碰不到的地方。', h1: '用于保险的家庭物品清单',
      answer: '家庭物品清单按房间列出您拥有的东西：每件物品的照片、它是什么、什么时候买的、有收据就附上收据，电子产品记下序列号。在需要之前就做好，买了贵重物品就补上，并把副本放在火灾或水灾碰不到的地方。', statesH: '美国各州的家庭物品清单',
      faq: [['为什么要做家庭物品清单？', '发生火灾、水灾或失窃后，保险公司通常会要求提供损失物品清单。由各州保险监管机构组成的 NAIC 建议提前做好物品清单，以便选择合适的保险并提出理赔（英文）。', { url: 'https://content.naic.org/consumer/home-inventory', label: 'NAIC: home inventory' }], ['清单应该包括什么？', '每件物品：一张照片、简短说明、品牌和型号、电子产品和电器的序列号、大约购买时间和价格，以及保留的收据。先从每个房间最贵的东西开始。', null], ['清单应该放在哪里？', '放在家里的火灾、水灾或盗窃碰不到的地方：保存到您自己云盘的加密副本、交给信任的人的副本，或两者都有。只放在家里抽屉中的清单可能会和房子一起丢失。', null], ['这是保险建议吗？', '不是。本页仅供参考，不构成保险或法律建议。保单的保障范围和保险公司要求的材料取决于您的保单和所在州。请咨询您的保险代理人或所在州的保险监管部门。', null]] },
    ko: { slug: 'home-inventory', title: '보험용 집 물품 목록: 방마다 무엇을 적을까 | KeepMyProof', desc: '무료 인쇄용 미국 집 물품 목록, 방마다: 무엇을 찍을지, 보관할 구입 날짜, 영수증, 일련번호, 그리고 화재나 홍수에도 남는 곳에 사본을 두는 법.', h1: '보험용 집 물품 목록',
      answer: '집 물품 목록은 가진 물건을 방마다 적은 목록입니다. 물건마다 사진, 무엇인지, 언제 샀는지, 있으면 영수증, 전자제품은 일련번호를 남기세요. 필요해지기 전에 만들고, 비싼 물건을 사면 추가하고, 화재나 홍수가 닿지 않는 곳에 사본을 두세요.', statesH: '미국 주별 집 물품 목록',
      faq: [['집 물품 목록은 왜 만드나요?', '화재, 홍수, 도난 뒤에 보험사는 보통 잃어버린 물건의 목록을 요청합니다. 주 보험 감독 기관들의 모임인 NAIC는 알맞은 보험을 고르고 청구하기 위해 미리 목록을 만들어 두라고 권합니다(영어).', { url: 'https://content.naic.org/consumer/home-inventory', label: 'NAIC: home inventory' }], ['목록에는 무엇이 들어가야 하나요?', '물건마다 사진, 짧은 설명, 브랜드와 모델, 전자제품과 가전의 일련번호, 대략 산 시기와 가격, 남아 있는 영수증입니다. 방마다 가장 비싼 물건부터 시작하세요.', null], ['목록은 어디에 보관하나요?', '집의 화재, 홍수, 도난이 닿지 않는 곳입니다. 내 클라우드 드라이브에 저장한 암호화 사본, 믿는 사람에게 맡긴 사본, 또는 둘 다입니다. 집 서랍에만 둔 목록은 집과 함께 잃을 수 있습니다.', null], ['이것은 보험 자문인가요?', '아닙니다. 이 페이지는 정보 제공용이며 보험이나 법률 자문이 아닙니다. 보장 범위와 보험사가 요구하는 서류는 보험 증권과 거주하는 주에 따라 다릅니다. 보험 설계사나 주 보험국에 문의하세요.', null]] },
  },
  'divorce-prep': {
    zh: { slug: 'divorce-document-checklist', title: '美国离婚文件清单：离婚前要准备哪些文件 | KeepMyProof', desc: '在美国办理离婚前需要整理哪些文件：银行和退休金对账单、报税表、账单、财产文件和信息记录，附免费可打印清单。仅供参考。', h1: '美国离婚文件清单',
      answer: '在美国办理离婚前，先整理您已有文件的副本：银行、退休金和债务对账单，工资单和报税表，家庭账单，房屋、汽车和其他财产文件，已有的协议或法院文件，别人发给您的信息，以及注明日期的共同育儿记录。只保存您有权持有的文件，并请律师告诉您需要带什么。', statesH: '美国各州的离婚规定',
      faq: [['离婚前应该整理哪些文件？', '大多数人从过去几年的银行、退休金和信用卡对账单，工资单和报税表，家庭账单，房产证、车辆所有权和贷款文件，以及已有的协议或法院文件开始。您的律师或所在州法院的自助网站可以告诉您法院需要什么。', null], ['离婚会影响报税吗？', '您的报税身份取决于您在当年最后一天是否已婚。美国国税局（IRS）第 504 号出版物说明了分居和离婚人士的报税身份、赡养费和受抚养人规定（英文）。', { url: 'https://www.irs.gov/publications/p504', label: 'IRS Publication 504' }], ['可以保存配偶的信息或账户吗？', '保存别人发给您的信息。不要登录配偶的手机、邮箱或账户。复制不属于您的任何东西之前，请先咨询律师。', null]] },
    ko: { slug: 'divorce-document-checklist', title: '미국 이혼 서류 체크리스트: 이혼 전에 모을 서류 | KeepMyProof', desc: '미국에서 이혼하기 전에 모아 둘 서류: 은행·퇴직연금 명세서, 세금 신고서, 청구서, 재산 서류, 메시지. 무료 인쇄용 체크리스트 포함. 교육용 정보입니다.', h1: '미국 이혼 서류 체크리스트',
      answer: '미국에서 이혼하기 전에는 이미 가진 서류의 사본을 모아 두세요. 은행·퇴직연금·부채 명세서, 급여 명세서와 세금 신고서, 가계 청구서, 주택·자동차·재산 서류, 가지고 있는 합의서나 법원 서류, 받은 메시지, 날짜를 적은 공동 양육 기록입니다. 가질 권리가 있는 서류만 보관하고, 무엇을 가져갈지는 변호사에게 물어보세요.', statesH: '미국 주별 이혼 규정',
      faq: [['이혼 전에 어떤 서류를 모아야 하나요?', '대부분 최근 몇 년간의 은행·퇴직연금·신용카드 명세서, 급여 명세서와 세금 신고서, 가계 청구서, 부동산 등기·자동차 소유권·대출 서류, 이미 가진 합의서나 법원 서류부터 시작합니다. 변호사나 거주하는 주 법원의 셀프 헬프 사이트에서 법원이 요구하는 서류를 알려 줍니다.', null], ['이혼하면 세금이 달라지나요?', '세금 신고 자격은 그해 마지막 날에 결혼한 상태인지에 따라 정해집니다. 미국 국세청(IRS) Publication 504에 별거·이혼한 사람의 신고 자격, 위자료, 부양가족 규정이 나와 있습니다(영어).', { url: 'https://www.irs.gov/publications/p504', label: 'IRS Publication 504' }], ['배우자의 메시지나 계정을 저장해도 되나요?', '나에게 온 메시지는 보관하세요. 배우자의 휴대폰, 이메일, 계정에는 로그인하지 마세요. 내 것이 아닌 것을 복사하기 전에는 변호사와 상의하세요.', null]] },
  },
  'workplace-evidence': {
    zh: { slug: 'workplace-evidence', title: '如何记录职场问题：美国职场证据清单 | KeepMyProof', desc: '在美国工作时如何记录骚扰、报复或欠薪：要写下什么、保存什么，以及 EEOC 在哪里说明期限。附免费可打印清单。', h1: '如何记录职场问题（美国）',
      answer: '事情发生当天就写下经过：日期、时间、地点、在场的人和说过的话。保存别人发给您的材料副本，例如工资单、排班表、工作评估、信息、您的投诉和对方的回复。不要偷偷录音，也不要复制公司系统里的资料。美国平等就业机会委员会（EEOC）网站说明了投诉期限。', statesH: '美国各州的职场规定',
      faq: [['提出歧视投诉有期限吗？', '有。EEOC 表示，投诉一般须在事件发生后 180 个日历日内提出；如果州或地方机构执行类似法律，可延长到 300 天。详情见其关于期限的页面（英文）。', { url: 'https://www.eeoc.gov/time-limits-filing-charge', label: 'EEOC: Time Limits For Filing A Charge' }], ['事件记录应该包括什么？', '日期和时间、地点、在场的人、尽量准确地记下对方说的话，以及您之后做了什么，例如告诉了主管。当天写好，不要修改旧记录；需要补充时另写一条。', null], ['可以把公司文件带回家吗？', '保存发给您的材料，例如您的工资单、排班表和发给您的信息。不要复制公司系统或您无权带走的他人记录，也不要偷偷录音。律师可以告诉您哪些规定适用于您。', null]] },
    ko: { slug: 'workplace-evidence', title: '직장 문제 기록하는 법: 미국 직장 내 증거 체크리스트 | KeepMyProof', desc: '미국 직장에서 괴롭힘, 보복, 임금 체불을 기록하는 법: 무엇을 적고 무엇을 보관할지, EEOC가 기한을 어디서 설명하는지. 무료 체크리스트 포함.', h1: '직장 문제 기록하는 법(미국)',
      answer: '일이 생긴 날 바로 적으세요. 날짜, 시간, 장소, 그 자리에 있던 사람, 오간 말입니다. 급여 명세서, 근무 일정, 평가, 메시지, 내가 낸 불만과 답변처럼 나에게 온 자료의 사본을 보관하세요. 몰래 녹음하거나 회사 시스템을 복사하지 마세요. 미국 고용기회균등위원회(EEOC) 웹사이트에 제기 기한이 나와 있습니다.', statesH: '미국 주별 직장 규정',
      faq: [['차별 진정에 기한이 있나요?', '있습니다. EEOC에 따르면 진정은 보통 사건 발생 후 180일(달력 기준) 안에 제기해야 하며, 주나 지방 기관이 비슷한 법을 집행하는 곳에서는 300일까지 늘어납니다. 자세한 내용은 기한 안내 페이지(영어)에 있습니다.', { url: 'https://www.eeoc.gov/time-limits-filing-charge', label: 'EEOC: Time Limits For Filing A Charge' }], ['사건 메모에는 무엇을 적어야 하나요?', '날짜와 시간, 장소, 그 자리에 있던 사람, 기억나는 대로 정확한 말, 그 뒤에 한 일(예: 관리자에게 알림)을 적으세요. 그날 바로 쓰고 예전 메모는 고치지 말고 새 메모를 추가하세요.', null], ['회사 파일을 집에 가져가도 되나요?', '급여 명세서, 근무 일정, 나에게 온 메시지처럼 내가 받은 자료는 보관하세요. 회사 시스템이나 가져갈 수 없는 다른 사람의 기록은 복사하지 말고, 몰래 녹음하지 마세요. 변호사가 내 상황에 맞는 규정을 알려 줄 수 있습니다.', null]] },
  },
  'va-disability-papers': {
    zh: { slug: 'va-claim-papers', title: '如何整理 VA 伤残索赔文件：美国退伍军人清单 | KeepMyProof', desc: '如何整理美国 VA 伤残索赔文件：DD-214、医疗记录、证人陈述和与 VA 的往来信件。KeepMyProof 与 VA 无关联，不准备或提交索赔。', h1: '如何整理 VA 索赔文件',
      answer: '先按每个病症分类，再按日期排序。保存您的 DD-214、手头的医疗记录、了解您情况的人写的陈述、您寄给 VA 的所有文件副本，以及 VA 的每封回信。VA.gov 列出了可以免费协助您提交索赔的认可代表。KeepMyProof 与 VA 无关联，不准备也不提交索赔。', statesH: '美国各州的退伍军人信息',
      faq: [['谁可以免费帮我提交 VA 索赔？', 'VA 认可的代表，例如退伍军人服务组织的代表，可以免费帮助您。VA.gov 提供按地区查找认可代表的工具（英文）。', { url: 'https://www.va.gov/get-help-from-accredited-representative/', label: 'VA.gov: accredited representatives' }], ['应该怎样排列文件？', '每个病症一个部分，每部分按日期排列：医疗记录、证人陈述、您寄出的文件和 VA 的回信。在每份文件上写明收到或寄出的日期。', null], ['KeepMyProof 会帮我提交索赔吗？', '不会。KeepMyProof 只在您的手机上保存您已有的文件。它不准备、不提交、也不评估索赔，与 VA 无关联。', null]] },
    ko: { slug: 'va-claim-papers', title: 'VA 장애 보상 청구 서류 정리법: 미국 참전용사 체크리스트 | KeepMyProof', desc: '미국 VA 장애 보상 청구 서류 정리법: DD-214, 의료 기록, 지인 진술서, VA와 주고받은 편지. KeepMyProof는 VA와 관련이 없으며 청구를 준비하거나 제출하지 않습니다.', h1: 'VA 청구 서류 정리법',
      answer: '먼저 질환별로 나누고, 그 안에서 날짜순으로 정리하세요. DD-214, 가지고 있는 의료 기록, 나를 아는 사람들의 진술서, VA에 보낸 모든 서류의 사본, VA에서 받은 편지를 보관하세요. VA.gov에는 청구를 무료로 도와주는 공인 대리인 목록이 있습니다. KeepMyProof는 VA와 관련이 없으며 청구를 준비하거나 제출하지 않습니다.', statesH: '미국 주별 참전용사 정보',
      faq: [['VA 청구를 무료로 도와줄 사람은 누구인가요?', '참전용사 단체 대리인처럼 VA가 공인한 대리인이 무료로 도와줄 수 있습니다. VA.gov에서 지역별로 공인 대리인을 찾을 수 있습니다(영어).', { url: 'https://www.va.gov/get-help-from-accredited-representative/', label: 'VA.gov: accredited representatives' }], ['서류는 어떻게 정리하나요?', '질환마다 한 부분씩 만들고 그 안에서 날짜순으로 의료 기록, 진술서, 보낸 서류, VA의 답장을 정리하세요. 서류마다 받거나 보낸 날짜를 적어 두세요.', null], ['KeepMyProof가 청구를 대신 제출하나요?', '아닙니다. KeepMyProof는 이미 가진 서류를 휴대폰에 보관할 뿐입니다. 청구를 준비, 제출, 평가하지 않으며 VA와 관련이 없습니다.', null]] },
  },
  'executor-papers': {
    zh: { slug: 'executor-checklist', title: '遗产执行人清单：在美国父母去世后需要的文件 | KeepMyProof', desc: '在美国担任遗产执行人通常需要的文件：遗嘱或信托、死亡证明、法院文件、账户和财产文件，附免费可打印清单。仅供参考，不构成法律建议。', h1: '遗产执行人清单（美国）',
      answer: '在美国，遗产执行人通常需要：遗嘱或信托的副本、几份经认证的死亡证明、指定执行人的法院文件、账户和财产文件，以及需要结清的账单和信件。各州规定不同，您所在县的遗嘱认证法院网站会列出所需表格。请先把这些文件的副本按日期集中保存。', statesH: '美国各州的遗产规定',
      faq: [['需要几份死亡证明？', '银行、保险公司和政府机构往往各要一份经认证的副本，所以很多家庭会一次申请好几份。具体份数和费用由各州的生命记录办公室规定。', null], ['什么是遗嘱认证？', '遗嘱认证是法院确认遗嘱、指定执行人并监督遗产处理的程序。很多州对小额遗产有简化程序。您所在县的遗嘱认证法院网站会说明。', null], ['什么是“继承人共有财产”？', '如果土地在没有遗嘱的情况下传给多位家人，就可能成为继承人共同拥有的财产。保存好地契、税单和家谱信息，有助于日后理清产权。', null]] },
    ko: { slug: 'executor-checklist', title: '미국 프로베이트 서류 체크리스트: 부모님이 돌아가신 후 유언 집행인에게 필요한 서류 | KeepMyProof', desc: '미국 프로베이트(유언검인)에서 유언 집행인에게 보통 필요한 서류: 유언장이나 리빙트러스트, 사망증명서, 법원 서류, 계좌와 재산 서류. 무료 인쇄용 체크리스트 포함. 교육용 정보입니다.', h1: '유언 집행인 체크리스트(미국)',
      answer: '미국에서 유언 집행인에게는 보통 유언장이나 리빙트러스트 사본, 공인된 사망증명서 여러 부, 집행인을 지정한 법원 서류, 계좌와 재산 서류, 정리해야 할 청구서와 편지가 필요합니다. 규정은 주마다 다르며, 거주하는 카운티의 프로베이트(유언검인) 법원 웹사이트에 필요한 양식이 나와 있습니다. 이 서류의 사본을 날짜별로 한곳에 보관하세요.', statesH: '미국 주별 유산 정리 규정',
      faq: [['사망증명서는 몇 부가 필요한가요?', '은행, 보험사, 정부 기관마다 공인 사본을 한 부씩 요구하는 경우가 많아 여러 부를 한꺼번에 신청하는 가족이 많습니다. 발급 방법과 수수료는 각 주의 인구동태 기록 사무소가 정합니다.', null], ['프로베이트(probate)란 무엇인가요?', '프로베이트는 법원이 유언장을 확인하고 집행인을 지정하며 유산 정리를 감독하는 절차로, 우리말로는 유언검인이라고 합니다. 리빙트러스트에 넣은 재산은 프로베이트 밖에서 넘어가는 경우가 많고, 많은 주에는 소액 유산을 위한 간단한 절차가 있습니다. 거주하는 카운티의 프로베이트 법원 웹사이트에서 안내합니다.', null], ['상속인 공유 재산(heirs\' property)이란?', '유언 없이 토지가 여러 가족에게 넘어가면 상속인이 함께 소유하는 재산이 될 수 있습니다. 등기, 재산세 고지서, 가계 정보를 보관하면 나중에 소유 관계를 정리하는 데 도움이 됩니다.', null]] },
  },
  'iep-binder': {
    zh: { slug: 'iep-binder', title: '家长 IEP 文件夹：美国特殊教育会议准备清单 | KeepMyProof', desc: '美国家长如何准备 IEP 文件夹：现行 IEP、评估报告、进度报告、学校信息和会议笔记。附免费可打印清单，每个州都有免费的家长培训中心。', h1: '家长 IEP 文件夹（美国）',
      answer: 'IEP 文件夹按日期顺序保存：现行的 IEP、评估和测试报告、进度报告和成绩单、学校发来的信息、注明日期的会议笔记，以及任何纪律处分记录。每次开会都带上它。美国每个州都有免费的家长培训和信息中心，可以帮助您了解特殊教育程序。孩子的记录只保存在您自己手里。', statesH: '美国各州的特殊教育信息',
      faq: [['IEP 是什么？', 'IEP（个别化教育计划）是美国公立学校为符合特殊教育资格的学生制定的书面计划，依据联邦《残障人士教育法》（IDEA）。', null], ['哪里可以找到免费的家长帮助？', '每个州至少有一个由联邦资助的家长培训和信息中心。家长中心网络网站按州列出这些中心（英文）。', { url: 'https://www.parentcenterhub.org/find-your-center/', label: 'Center for Parent Information and Resources' }], ['会议笔记应该怎么写？', '写下日期、在场的人、讨论的内容和商定的事项。会后尽快写好，并把笔记和会议文件放在一起。', null]] },
    ko: { slug: 'iep-binder', title: '부모를 위한 IEP 바인더: 미국 특수교육 회의 준비 체크리스트 | KeepMyProof', desc: '미국 부모가 IEP 바인더를 준비하는 법: 현재 IEP, 평가 보고서, 진도 보고서, 학교 메시지, 회의 메모. 무료 체크리스트 포함. 주마다 무료 부모 훈련 센터가 있습니다.', h1: '부모를 위한 IEP 바인더(미국)',
      answer: 'IEP 바인더에는 날짜순으로 현재 IEP, 평가 및 검사 보고서, 진도 보고서와 성적표, 학교에서 받은 메시지, 날짜를 적은 회의 메모, 징계 기록을 보관합니다. 회의 때마다 가져가세요. 미국의 모든 주에는 특수교육 절차를 알려 주는 무료 부모 훈련 및 정보 센터가 있습니다. 자녀의 기록은 부모만 보관하세요.', statesH: '미국 주별 특수교육 정보',
      faq: [['IEP란 무엇인가요?', 'IEP(개별화 교육 프로그램)는 미국 공립학교가 연방 장애인교육법(IDEA)에 따라 특수교육 대상 학생을 위해 만드는 서면 계획입니다.', null], ['무료로 도움을 받을 수 있는 곳은?', '모든 주에는 연방 지원을 받는 부모 훈련 및 정보 센터가 하나 이상 있습니다. 부모 센터 네트워크 웹사이트에서 주별로 찾을 수 있습니다(영어).', { url: 'https://www.parentcenterhub.org/find-your-center/', label: 'Center for Parent Information and Resources' }], ['회의 메모는 어떻게 쓰나요?', '날짜, 참석자, 논의한 내용, 합의한 사항을 적으세요. 회의가 끝나면 바로 쓰고 회의 서류와 함께 보관하세요.', null]] },
  },
};

/**
 * The words Korean Americans type for estate papers (research 21 Nov 2026: 프로베이트, 사망증명서; the
 * model translations say 유언검인 and 사망 증명서). Applied to translated Korean facts where they are read
 * (site/build.mjs clusterModel); the particle after the word follows its new last sound (검인을 → 프로베이트를).
 * The formal 유언검인 stays once per page: in the title, or beside the first 프로베이트 when the title lacks it.
 */
const KO_PARTICLE = { 을: '를', 은: '는', 이: '가', 과: '와', 으로: '로' };
export function koSearchWords(t) {
  return String(t).replace(/유언\s?검인등기/g, '프로베이트 등기소')
    .replace(/유언\s?검인(으로|을|은|과|이(?=[\s,.]))?/g, (m, p) => `프로베이트${p ? KO_PARTICLE[p] : ''}`)
    .replace(/사망 증명서/g, '사망증명서');
}
export function koFormalOnce(claims, title) {
  if (/유언검인/.test(title)) return claims;
  let done = false;
  return claims.map((c) => (done || !c.includes('프로베이트') ? c : ((done = true), c.replace('프로베이트', '프로베이트(유언검인)'))));
}
