(() => {
  'use strict';

  const STORAGE_KEY = 'planet_vhs_custom_movies_v1';

  // --- 効果音エンジン (Web Audio API) ---
  const SoundFX = {
    enabled: false,
    ctx: null,
    ensureCtx() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    },
    beep(freq = 440, duration = 0.08, type = 'square', gainVal = 0.06) {
      if (!this.enabled) return;
      this.ensureCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    },
    tick() {
      this.beep(620 + Math.random() * 180, 0.04, 'square', 0.04);
    },
    fanfare() {
      if (!this.enabled) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.beep(f, 0.16, 'sawtooth', 0.05), idx * 75);
      });
    },
    stamp() {
      this.beep(180, 0.12, 'triangle', 0.09);
      setTimeout(() => this.beep(320, 0.14, 'square', 0.06), 60);
    }
  };

  // --- ポスター用選択肢マスターデータ ---
  const MAKER_OPTIONS = {
    stage: {
      jungle: { label: 'アマゾン奥地', noun: '魔境ジャングル', category: 'jungle', mood: 'monster' },
      space: { label: '月面裏側', noun: '秘密基地', category: 'space', mood: 'explosion' },
      ocean: { label: 'マリアナ海溝', noun: '海底火山X', category: 'ocean', mood: 'monster' },
      underground: { label: '地下1000m', noun: '古代地底帝国', category: 'ocean', mood: 'nonsense' },
      desert: { label: '呪われた砂漠', noun: 'ハイウェイ666', category: 'jungle', mood: 'explosion' }
    },
    threat: {
      shark: { label: '空飛ぶ人食いサメ', short: 'スカイ・シャーク', mood: 'monster' },
      crab: { label: '巨大メカ・ザリガニ', short: 'メカ・ザリガニ', mood: 'explosion' },
      robot: { label: '暴走した掃除ロボ軍団', short: '掃除ロボ軍団', mood: 'nonsense' },
      slime: { label: '陽気な宇宙スライム', short: '宇宙スライム', mood: 'nonsense' },
      dino: { label: 'レーザーを撃つ恐竜', short: 'レーザー恐竜', mood: 'explosion' }
    },
    hero: {
      chef: { label: '元伝説のコック長', short: '伝説のコック長' },
      professor: { label: '借金まみれの考古学者', short: '借金考古学者' },
      trucker: { label: '寝不足のトラック野郎', short: '寝不足トラック野郎' },
      dog: { label: 'サングラスをかけた迷子の犬', short: 'グラサン迷子犬' },
      ninja: { label: 'タイムスリップした忍者', short: '時空忍者' }
    },
    twist: {
      budget: '制作費450ドルの奇跡！',
      shock: '全米が2秒だけ沈黙した！',
      boom: '脚本はないが爆発はある！',
      logic: '物理法則は今日お休みです。',
      sequel: '誰も頼んでいない続編決定！'
    }
  };

  // --- 初期収録B級冒険映画データ（実在作品＋店主の妄想作） ---
  const DEFAULT_MOVIES = [
    {
      id: 'real-01',
      title: 'トレマーズ',
      enTitle: 'TREMORS',
      year: 1990,
      real: true,
      stage: 'desert',
      threat: 'dino',
      mood: 'monster',
      catchcopy: '地面を歩いたら即アウト！砂漠の地下モンスターと戦う痛快作！',
      synopsis: 'ネバダの田舎町パーフェクションの地下から、音に反応して襲いかかる巨大生物グラボイズが出現！便利屋コンビと武器マニア夫婦が知恵と爆薬で立ち向かうB級モンスター冒険映画の金字塔。',
      budget: '実在名作 (1990)',
      director: 'ロン・アンダーウッド',
      critic: '「テンポ・キャラ・アイデアすべてが完璧なB級エンタメの教科書」',
      stats: { adventure: 96, nonsense: 70, explosion: 88, cheap: 55 },
      custom: false
    },
    {
      id: 'real-02',
      title: 'シャークネード',
      enTitle: 'SHARKNADO',
      year: 2013,
      real: true,
      stage: 'ocean',
      threat: 'shark',
      mood: 'nonsense',
      catchcopy: '竜巻がサメを運んでくる！チェーンソーで迎え撃て！',
      synopsis: 'ロサンゼルスに超巨大ハリケーンが上陸し、大量の人食いザメを巻き込んだ「シャークネード」が発生！空から降ってくるサメに対し、元サーファーのバーテンダーがチェーンソー片手に突撃する。',
      budget: '実在カルト (2013)',
      director: 'アンソニー・C・フェランテ',
      critic: '「考えるな、感じろ。サメと竜巻を混ぜた時点で勝利確定」',
      stats: { adventure: 85, nonsense: 100, explosion: 84, cheap: 92 },
      custom: false
    },
    {
      id: 'real-03',
      title: 'ゴースト・ハンターズ',
      enTitle: 'BIG TROUBLE IN LITTLE CHINA',
      year: 1986,
      real: true,
      stage: 'underground',
      threat: 'robot',
      mood: 'explosion',
      catchcopy: '陽気なトラック野郎がチャイナタウンの地下魔宮で大暴れ！',
      synopsis: 'お調子者のトラック運転手ジャックが、親友の婚約者を救うためサンフランシスコ地下に広がる妖魔とカンフーの世界へ！主人公より相棒の方が強いという斬新なB級冒険アクション。',
      budget: '実在カルト (1986)',
      director: 'ジョン・カーペンター',
      critic: '「ネオンと妖術とマシンガンが飛び交う最高の80年代アドベンチャー」',
      stats: { adventure: 98, nonsense: 82, explosion: 90, cheap: 48 },
      custom: false
    },
    {
      id: 'real-04',
      title: 'アタック・オブ・ザ・キラー・トマト',
      enTitle: 'ATTACK OF THE KILLER TOMATOES!',
      year: 1978,
      real: true,
      stage: 'jungle',
      threat: 'slime',
      mood: 'nonsense',
      catchcopy: '人類の新たな敵は……サラダの定番「トマト」だった！',
      synopsis: '突然変異で巨大化・凶暴化したトマトたちが街を転がり回り人々を襲う！政府の特殊部隊と変装の名人がトマト軍団に挑む、脱力系低予算カルトコメディの伝説。',
      budget: '実在カルト (1978)',
      director: 'ジョン・デ・ベロ',
      critic: '「ヘリコプターが本当に墜落したハプニングすら本編に使う豪快さ」',
      stats: { adventure: 68, nonsense: 99, explosion: 62, cheap: 98 },
      custom: false
    },
    {
      id: 'real-05',
      title: 'スパイダー・パニック！',
      enTitle: 'EIGHT LEGGED FREAKS',
      year: 2002,
      real: true,
      stage: 'desert',
      threat: 'crab',
      mood: 'monster',
      catchcopy: '8本足の巨大グモ軍団が田舎町を占拠！バイクで逃げ切れ！',
      synopsis: '産業廃棄物の流出によってトラック並みに巨大化した無数のクモが町を襲撃！保安官やバイク乗りたちがショッピングモールに立てこもり、大爆破バトルを繰り広げる痛快モンスター映画。',
      budget: '実在名作 (2002)',
      director: 'エロリー・エルカイェム',
      critic: '「50年代怪獣映画への愛と悪ノリが詰まった爽快パニック作」',
      stats: { adventure: 90, nonsense: 78, explosion: 89, cheap: 60 },
      custom: false
    },
    {
      id: 'real-06',
      title: 'ピラニア3D',
      enTitle: 'PIRANHA 3D',
      year: 2010,
      real: true,
      stage: 'ocean',
      threat: 'shark',
      mood: 'explosion',
      catchcopy: '地底湖の封印が解け、太古の殺人ピラニアがビーチを襲う！',
      synopsis: '湖底の地震で開いた裂け目から、200万年前に絶滅したはずの凶暴な古代ピラニアが大発生！春休みでにぎわうリゾート地が一瞬でサバイバル戦場へと変わる。',
      budget: '実在カルト (2010)',
      director: 'アレクサンドル・アジャ',
      critic: '「B級パニックの王道と潔すぎるサービス精神が炸裂」',
      stats: { adventure: 84, nonsense: 80, explosion: 85, cheap: 64 },
      custom: false
    },
    {
      id: 'b-01',
      title: 'アマゾン奥地のメカ・ザリガニ',
      enTitle: 'MECHA CRAWFISH OF THE AMAZON',
      stage: 'jungle',
      threat: 'crab',
      mood: 'explosion',
      catchcopy: '制作費の8割を火薬に使い切った伝説の怪作！',
      synopsis: '黄金の秘宝を探してアマゾンに突入した調査隊の前に、謎の博士が作った全長30メートルのメカ・ザリガニが立ちはだかる。なぜか弱点はマヨネーズだった！',
      budget: '$380',
      director: 'ロジャー・B・ジュニア',
      critic: '「ハサミが段ボール製に見えるのは気のせいだと思いたい」— 深夜映画新聞',
      stats: { adventure: 92, nonsense: 88, explosion: 96, cheap: 95 },
      custom: false
    },
    {
      id: 'b-02',
      title: '月面裏側のサメ・パニック',
      enTitle: 'LUNAR SHARK ATTACK 1999',
      stage: 'space',
      threat: 'shark',
      mood: 'monster',
      catchcopy: '宇宙に空気はない。でもサメは飛ぶ！',
      synopsis: '月面基地のトイレが詰まったことをきっかけに、古代の宇宙ザメが覚醒。無重力を泳ぎ回るサメに対し、修理工はモップ一本で立ち向かう！',
      budget: '$520',
      director: 'エド・スペース',
      critic: '「科学考証を捨てた瞬間、この映画は傑作に変わる」— 銀河タイムズ',
      stats: { adventure: 85, nonsense: 99, explosion: 78, cheap: 90 },
      custom: false
    },
    {
      id: 'b-03',
      title: '海底火山Xからの大脱出',
      enTitle: 'ESCAPE FROM VOLCANO X',
      stage: 'ocean',
      threat: 'dino',
      mood: 'explosion',
      catchcopy: '水深8000mでなぜか燃え盛る大爆発！',
      synopsis: '海底油田の掘削中に、目からレーザーを撃つ深海恐竜の巣を掘り当ててしまった！潜水艦のバッテリー残量は3%、脱出へのカウントダウンが始まる。',
      budget: '$1,200',
      director: 'サム・ディープ',
      critic: '「水中で火花が散る演出にスタッフの気合を感じた」— VHSマニア誌',
      stats: { adventure: 95, nonsense: 74, explosion: 98, cheap: 72 },
      custom: false
    },
    {
      id: 'b-04',
      title: '激突！暴走掃除ロボ対時空忍者',
      enTitle: 'ROBO-VACUUM VS TIME NINJA',
      stage: 'underground',
      threat: 'robot',
      mood: 'nonsense',
      catchcopy: '地底帝国のホコリも悪もまとめて吸い尽くす！',
      synopsis: '江戸時代から地底帝国へタイムスリップした忍者が目撃したのは、自我に目覚めた1000台の掃除ロボだった。手裏剣と吸引力の仁義なき戦いが幕を開ける！',
      budget: '$290',
      director: 'ケン・ミヤモト',
      critic: '「途中でラジコンのコントローラーが画面に映り込んでいるが最高」— 秘密基地レビュー',
      stats: { adventure: 80, nonsense: 97, explosion: 65, cheap: 99 },
      custom: false
    },
    {
      id: 'b-05',
      title: '陽気な宇宙スライムと迷子の犬',
      enTitle: 'HAPPY SPACE SLIME & THE GOOD BOY',
      stage: 'space',
      threat: 'slime',
      mood: 'nonsense',
      catchcopy: '人類が滅亡の危機！頼れるのはサングラスの犬だけ！',
      synopsis: '地球に飛来した踊る宇宙スライム。音楽に合わせて人類をゼリー状に変えていく中、偶然サングラスを拾った迷子の柴犬が宇宙船に乗り込む！',
      budget: '$410',
      director: 'アラン・スミシー',
      critic: '「犬の演技力が人間キャスト全員を上回っている」— ワンワン映画評',
      stats: { adventure: 88, nonsense: 94, explosion: 52, cheap: 86 },
      custom: false
    },
    {
      id: 'b-06',
      title: '呪われた砂漠のレーザー恐竜',
      enTitle: 'HIGHWAY 666: LASER RAPTOR',
      stage: 'desert',
      threat: 'dino',
      mood: 'explosion',
      catchcopy: '時速180km！トラック野郎VS太古のハンター！',
      synopsis: 'ネバダの砂漠を走る寝不足のトラック野郎が運んでいたのは、秘密裏に復活したレーザー恐竜だった。荷台を突き破った恐竜とのデスレースが始まる！',
      budget: '$680',
      director: 'マックス・ターボ',
      critic: '「爆発シーンを3回使い回しているのに毎回興奮する」— ドライブイン通信',
      stats: { adventure: 91, nonsense: 82, explosion: 94, cheap: 80 },
      custom: false
    }
  ];

  // --- SVGポスターアート生成 ---
  function generatePosterSVG(stage = 'jungle', threat = 'shark') {
    const palettes = {
      jungle: { sky1: '#143322', sky2: '#2d6a3e', sun: '#ffd000', ground: '#0b1e13' },
      space: { sky1: '#090717', sky2: '#2a124c', sun: '#ff2a4b', ground: '#1a152e' },
      ocean: { sky1: '#04192c', sky2: '#0b4f6c', sun: '#00f0ff', ground: '#03111c' },
      underground: { sky1: '#1e1018', sky2: '#542336', sun: '#ff9900', ground: '#12080d' },
      desert: { sky1: '#3b1510', sky2: '#a83c1b', sun: '#ffd000', ground: '#240f08' }
    };
    const p = palettes[stage] || palettes.jungle;

    let bgDecor = '';
    if (stage === 'space') {
      bgDecor = `
        <circle cx="45" cy="40" r="2" fill="#fff"/>
        <circle cx="110" cy="25" r="1.5" fill="#fff"/>
        <circle cx="270" cy="48" r="2.5" fill="#00f0ff"/>
        <circle cx="320" cy="80" r="2" fill="#fff"/>
        <ellipse cx="75" cy="65" rx="34" ry="8" fill="none" stroke="#ffd000" stroke-width="2" transform="rotate(-15 75 65)"/>
      `;
    } else if (stage === 'ocean') {
      bgDecor = `
        <circle cx="60" cy="180" r="7" fill="none" stroke="#00f0ff" stroke-width="2"/>
        <circle cx="80" cy="145" r="5" fill="none" stroke="#00f0ff" stroke-width="2"/>
        <circle cx="300" cy="150" r="8" fill="none" stroke="#00f0ff" stroke-width="2"/>
        <path d="M0 190 Q90 170 180 190 T360 190 L360 270 L0 270 Z" fill="#062c43"/>
      `;
    } else if (stage === 'underground') {
      bgDecor = `
        <polygon points="20,0 55,0 38,65" fill="#321420"/>
        <polygon points="280,0 325,0 302,75" fill="#321420"/>
        <polygon points="150,270 180,200 210,270" fill="#ff2a4b" opacity="0.6"/>
      `;
    } else if (stage === 'desert') {
      bgDecor = `
        <polygon points="30,220 95,125 160,220" fill="#4a1c11"/>
        <polygon points="220,220 285,140 350,220" fill="#3b160d"/>
      `;
    } else {
      bgDecor = `
        <path d="M20 220 Q40 130 15 80 Q50 110 65 95 Q45 140 55 220 Z" fill="#0e2918"/>
        <path d="M320 220 Q300 135 335 85 Q295 110 285 95 Q300 140 295 220 Z" fill="#0e2918"/>
      `;
    }

    let monsterSvg = '';
    if (threat === 'shark') {
      monsterSvg = `
        <g transform="translate(180,145) rotate(-12)">
          <path d="M-95,10 Q-30,-45 75,-10 L105,-35 L90,5 L108,32 L70,15 Q-20,45 -95,10 Z" fill="#6b7f99" stroke="#000" stroke-width="4"/>
          <path d="M-20,-24 L-5,-62 L18,-20 Z" fill="#52647c" stroke="#000" stroke-width="4"/>
          <polygon points="-75,8 -62,22 -52,6 -40,20 -30,4" fill="#fff" stroke="#000" stroke-width="2"/>
          <circle cx="-48" cy="-8" r="6" fill="#ff2a4b"/>
        </g>
      `;
    } else if (threat === 'crab') {
      monsterSvg = `
        <g transform="translate(180,150)">
          <ellipse cx="0" cy="10" rx="68" ry="42" fill="#ff2a4b" stroke="#000" stroke-width="4"/>
          <path d="M-65,-5 C-115,-45 -115,-85 -65,-75 C-45,-70 -50,-40 -75,-35" fill="#ffd000" stroke="#000" stroke-width="4"/>
          <path d="M65,-5 C115,-45 115,-85 65,-75 C45,-70 50,-40 75,-35" fill="#ffd000" stroke="#000" stroke-width="4"/>
          <circle cx="-22" cy="-12" r="9" fill="#00f0ff" stroke="#000" stroke-width="3"/>
          <circle cx="22" cy="-12" r="9" fill="#00f0ff" stroke="#000" stroke-width="3"/>
          <rect x="-30" y="15" width="60" height="12" fill="#222" stroke="#000" stroke-width="2"/>
        </g>
      `;
    } else if (threat === 'robot') {
      monsterSvg = `
        <g transform="translate(180,145)">
          <rect x="-55" y="-45" width="110" height="90" rx="14" fill="#9ea7b8" stroke="#000" stroke-width="4"/>
          <rect x="-40" y="-25" width="80" height="28" fill="#111" stroke="#000" stroke-width="3"/>
          <circle cx="-18" cy="-11" r="7" fill="#ff2a4b"/>
          <circle cx="18" cy="-11" r="7" fill="#ff2a4b"/>
          <line x1="0" y1="-45" x2="0" y2="-75" stroke="#ffd000" stroke-width="5"/>
          <circle cx="0" cy="-78" r="8" fill="#ff2a4b" stroke="#000" stroke-width="3"/>
          <rect x="-70" y="38" width="140" height="18" rx="6" fill="#ffd000" stroke="#000" stroke-width="3"/>
        </g>
      `;
    } else if (threat === 'slime') {
      monsterSvg = `
        <g transform="translate(180,155)">
          <path d="M-75,40 Q-85,-55 0,-60 Q85,-55 75,40 Q40,55 0,45 Q-40,55 -75,40 Z" fill="#39ff14" stroke="#000" stroke-width="4"/>
          <circle cx="-25" cy="-10" r="11" fill="#fff" stroke="#000" stroke-width="3"/>
          <circle cx="25" cy="-10" r="11" fill="#fff" stroke="#000" stroke-width="3"/>
          <circle cx="-23" cy="-10" r="5" fill="#000"/>
          <circle cx="27" cy="-10" r="5" fill="#000"/>
          <path d="M-20,14 Q0,30 20,14" fill="none" stroke="#000" stroke-width="4" stroke-linecap="round"/>
        </g>
      `;
    } else {
      monsterSvg = `
        <g transform="translate(180,145)">
          <path d="M-60,55 L-45,-15 Q-40,-60 15,-65 L65,-45 L60,-20 L20,-20 L25,55 Z" fill="#4cb944" stroke="#000" stroke-width="4"/>
          <circle cx="22" cy="-42" r="7" fill="#ff2a4b"/>
          <line x1="28" y1="-42" x2="155" y2="-15" stroke="#ff2a4b" stroke-width="6"/>
          <line x1="28" y1="-42" x2="155" y2="-15" stroke="#ffd000" stroke-width="2"/>
          <polygon points="35,-22 42,-12 49,-22 56,-12" fill="#fff"/>
        </g>
      `;
    }

    return `
      <svg viewBox="0 0 360 270" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg-${stage}-${threat}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${p.sky1}"/>
            <stop offset="100%" stop-color="${p.sky2}"/>
          </linearGradient>
        </defs>
        <rect width="360" height="270" fill="url(#bg-${stage}-${threat})"/>
        <circle cx="180" cy="120" r="78" fill="${p.sun}" opacity="0.88"/>
        ${bgDecor}
        <polygon points="300,30 312,55 340,50 320,70 335,95 308,82 290,102 292,74 268,62 294,55" fill="#ffd000" stroke="#000" stroke-width="2"/>
        <rect x="0" y="218" width="360" height="52" fill="${p.ground}"/>
        ${monsterSvg}
      </svg>
    `;
  }

  // --- 状態管理 ---
  let customMovies = [];
  let activeFilter = 'all';

  function loadCustomMovies() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      customMovies = raw ? JSON.parse(raw) : [];
    } catch {
      customMovies = [];
    }
  }

  function saveCustomMovies() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customMovies));
    } catch {
      // ストレージ制限時は無視
    }
  }

  function getAllMovies() {
    return [...customMovies, ...DEFAULT_MOVIES];
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- ヘッダートグル ---
  const toggleVhsBtn = document.getElementById('toggle-vhs');
  const vhsStatus = document.getElementById('vhs-status');
  toggleVhsBtn.addEventListener('click', () => {
    const isActive = document.body.classList.toggle('vhs-active');
    toggleVhsBtn.classList.toggle('active', isActive);
    vhsStatus.textContent = isActive ? 'ON' : 'OFF';
    SoundFX.beep(500, 0.05);
  });

  const toggleSoundBtn = document.getElementById('toggle-sound');
  const soundStatus = document.getElementById('sound-status');
  toggleSoundBtn.addEventListener('click', () => {
    SoundFX.enabled = !SoundFX.enabled;
    toggleSoundBtn.classList.toggle('active', SoundFX.enabled);
    soundStatus.textContent = SoundFX.enabled ? 'ON' : 'OFF';
    if (SoundFX.enabled) SoundFX.beep(660, 0.08);
  });

  // --- セクション1: 冒険ルーレット ---
  const pickStageEl = document.getElementById('pick-stage');
  const pickMoodEl = document.getElementById('pick-mood');
  const spinBtn = document.getElementById('spin-btn');
  const roulettePlaceholder = document.getElementById('roulette-placeholder');
  const rouletteResult = document.getElementById('roulette-result');

  function renderRouletteCard(movie, isSpinning = false) {
    roulettePlaceholder.classList.add('hidden');
    rouletteResult.classList.remove('hidden');
    rouletteResult.classList.toggle('spinning', isSpinning);

    rouletteResult.innerHTML = `
      <div class="modal-art">
        ${generatePosterSVG(movie.stage, movie.threat)}
      </div>
      <div>
        <div class="result-meta-badges">
          <span class="stamp stamp-red">BUDGET: ${escapeHtml(movie.budget)}</span>
          <span class="stamp stamp-yellow">${movie.custom ? '📼 あなたの新作' : movie.real ? `🎬 実在B級映画 (${movie.year}年)` : '🧪 店主の妄想作'}</span>
        </div>
        <h3 class="result-title">${escapeHtml(movie.title)}</h3>
        <p class="result-catch">「${escapeHtml(movie.catchcopy)}」</p>
        <p class="result-synopsis">${escapeHtml(movie.synopsis)}</p>
        <div class="stats-grid">
          ${renderStatBar('冒険指数', movie.stats.adventure)}
          ${renderStatBar('ツッコミ度', movie.stats.nonsense)}
          ${renderStatBar('爆発率', movie.stats.explosion)}
          ${renderStatBar('チープ感', movie.stats.cheap)}
        </div>
        <button class="btn btn-sm btn-accent" type="button" data-open-id="${escapeHtml(movie.id)}">
          🔍 パンフレット詳細を見る
        </button>
      </div>
    `;
  }

  function renderStatBar(label, val) {
    return `
      <div class="stat-item">
        <div class="stat-label-row">
          <span>${label}</span>
          <span>${val}%</span>
        </div>
        <div class="stat-bar">
          <div class="stat-fill" style="width: ${val}%"></div>
        </div>
      </div>
    `;
  }

  spinBtn.addEventListener('click', () => {
    const all = getAllMovies();
    const stageVal = pickStageEl.value;
    const moodVal = pickMoodEl.value;

    let candidates = all.filter((m) => {
      const stageMatch =
        stageVal === 'all' ||
        m.stage === stageVal ||
        (stageVal === 'jungle' && m.stage === 'desert') ||
        (stageVal === 'ocean' && m.stage === 'underground');
      const moodMatch = moodVal === 'all' || m.mood === moodVal;
      return stageMatch && moodMatch;
    });

    if (candidates.length === 0) {
      candidates = all;
    }

    spinBtn.disabled = true;
    let ticks = 0;
    const maxTicks = 10;
    const timer = setInterval(() => {
      const tempMovie = all[Math.floor(Math.random() * all.length)];
      renderRouletteCard(tempMovie, true);
      SoundFX.tick();
      ticks++;
      if (ticks >= maxTicks) {
        clearInterval(timer);
        const winner = candidates[Math.floor(Math.random() * candidates.length)];
        renderRouletteCard(winner, false);
        SoundFX.fanfare();
        spinBtn.disabled = false;
      }
    }, 85);
  });

  // --- セクション2: ポスターメーカー & 実在B級映画登録 ---
  let makerMode = 'fantasy';
  const modeTabFantasy = document.getElementById('mode-tab-fantasy');
  const modeTabReal = document.getElementById('mode-tab-real');
  const fantasyFormPanel = document.getElementById('fantasy-form-panel');
  const realFormPanel = document.getElementById('real-form-panel');

  const makerStageEl = document.getElementById('maker-stage');
  const makerThreatEl = document.getElementById('maker-threat');
  const makerHeroEl = document.getElementById('maker-hero');
  const makerTwistEl = document.getElementById('maker-twist');
  const makerCustomTitleEl = document.getElementById('maker-custom-title');
  const makerDirectorEl = document.getElementById('maker-director');
  const posterPreviewEl = document.getElementById('poster-preview');
  const randomMakerBtn = document.getElementById('random-maker-btn');
  const stockShelfBtn = document.getElementById('stock-shelf-btn');
  const stockFeedbackEl = document.getElementById('stock-feedback');

  // 実在映画登録フォーム要素
  const realTitleEl = document.getElementById('real-title');
  const realEnTitleEl = document.getElementById('real-en-title');
  const realYearEl = document.getElementById('real-year');
  const realDirectorEl = document.getElementById('real-director');
  const realMoodEl = document.getElementById('real-mood');
  const realStageEl = document.getElementById('real-stage');
  const realThreatEl = document.getElementById('real-threat');
  const realCatchcopyEl = document.getElementById('real-catchcopy');
  const realSynopsisEl = document.getElementById('real-synopsis');
  const realStatAdvEl = document.getElementById('real-stat-adventure');
  const realStatNonEl = document.getElementById('real-stat-nonsense');
  const realStatExpEl = document.getElementById('real-stat-explosion');
  const realStatChpEl = document.getElementById('real-stat-cheap');
  const valAdvEl = document.getElementById('val-adventure');
  const valNonEl = document.getElementById('val-nonsense');
  const valExpEl = document.getElementById('val-explosion');
  const valChpEl = document.getElementById('val-cheap');
  const stockRealBtn = document.getElementById('stock-real-btn');
  const realFeedbackEl = document.getElementById('real-feedback');

  function switchMakerMode(mode) {
    makerMode = mode;
    const isFantasy = mode === 'fantasy';
    modeTabFantasy.classList.toggle('active', isFantasy);
    modeTabReal.classList.toggle('active', !isFantasy);
    fantasyFormPanel.classList.toggle('hidden', !isFantasy);
    realFormPanel.classList.toggle('hidden', isFantasy);
    SoundFX.beep(520, 0.05);
    renderMakerPreview();
  }

  modeTabFantasy.addEventListener('click', () => switchMakerMode('fantasy'));
  modeTabReal.addEventListener('click', () => switchMakerMode('real'));

  function buildRealMovieFromForm(isPreview = false) {
    const rawTitle = realTitleEl.value.trim();
    const title = rawTitle || (isPreview ? 'ザ・グリード（入力プレビュー）' : '');
    const enTitle = realEnTitleEl.value.trim() || 'REAL B-MOVIE ARCHIVE';
    const yearNum = parseInt(realYearEl.value, 10);
    const year = Number.isFinite(yearNum) ? yearNum : null;
    const director = realDirectorEl.value.trim() || '監督未登録';
    const catchcopy = realCatchcopyEl.value.trim() || '深夜に観るとクセになる愛すべきB級映画！';
    const synopsis =
      realSynopsisEl.value.trim() ||
      'ユーザーによってVHS棚に登録された実在のB級冒険映画です。';

    return {
      id: 'real-user-' + Date.now(),
      title,
      enTitle,
      year: year || '----',
      real: true,
      stage: realStageEl.value,
      threat: realThreatEl.value,
      mood: realMoodEl.value,
      catchcopy,
      synopsis,
      budget: year ? `実在映画 (${year})` : '実在B級映画',
      director,
      critic: `「${catchcopy}」— ユーザー推薦コメント`,
      stats: {
        adventure: Number(realStatAdvEl.value),
        nonsense: Number(realStatNonEl.value),
        explosion: Number(realStatExpEl.value),
        cheap: Number(realStatChpEl.value)
      },
      custom: true
    };
  }

  function buildMovieFromMaker() {
    const stageKey = makerStageEl.value;
    const threatKey = makerThreatEl.value;
    const heroKey = makerHeroEl.value;
    const twistKey = makerTwistEl.value;

    const stageObj = MAKER_OPTIONS.stage[stageKey];
    const threatObj = MAKER_OPTIONS.threat[threatKey];
    const heroObj = MAKER_OPTIONS.hero[heroKey];
    const twistText = MAKER_OPTIONS.twist[twistKey];

    const customTitle = makerCustomTitleEl.value.trim();
    const autoTitle = `激突！${stageObj.label}の${threatObj.short}対${heroObj.short}`;
    const title = customTitle || autoTitle;
    const director = makerDirectorEl.value.trim() || 'アラン・スミシー';

    const seed = stageKey.length * 13 + threatKey.length * 17 + heroKey.length * 7;
    const budgetVal = 150 + ((seed * 37) % 800);

    return {
      id: 'custom-' + Date.now(),
      title,
      enTitle: 'SPECIAL B-SIDE PRODUCTION',
      stage: stageKey,
      threat: threatKey,
      mood: threatObj.mood,
      catchcopy: twistText,
      synopsis: `${stageObj.noun}に突如現れた${threatObj.label}！世界滅亡まであと5分という絶望的状況で立ち上がったのは、なんと${heroObj.label}だった。`,
      budget: `$${budgetVal}`,
      director,
      critic: `「${director}監督の頭の中を覗いてみたい迷作」— 深夜のドライブイン評`,
      stats: {
        adventure: 75 + (seed % 25),
        nonsense: 80 + ((seed * 3) % 20),
        explosion: 65 + ((seed * 5) % 35),
        cheap: 82 + ((seed * 2) % 18)
      },
      custom: true
    };
  }

  function renderMakerPreview() {
    const draft =
      makerMode === 'real' ? buildRealMovieFromForm(true) : buildMovieFromMaker();
    const topRightLabel =
      makerMode === 'real'
        ? `REAL B-MOVIE / ${draft.year}`
        : 'PG-99 / COLOR';

    posterPreviewEl.innerHTML = `
      <div class="poster-top-bar">
        <span>PLANET VHS PRESENTS</span>
        <span>${escapeHtml(topRightLabel)}</span>
      </div>
      <div class="poster-catch-banner">${escapeHtml(draft.catchcopy)}</div>
      <div class="poster-art-box">
        ${generatePosterSVG(draft.stage, draft.threat)}
      </div>
      <h3 class="poster-title-main">${escapeHtml(draft.title)}</h3>
      <div class="poster-credits">
        <span>監督: ${escapeHtml(draft.director)}</span>
        <span>${makerMode === 'real' ? escapeHtml(draft.budget) : `制作費: ${escapeHtml(draft.budget)}`}</span>
      </div>
      <div class="poster-critic">${escapeHtml(draft.critic)}</div>
    `;
  }

  [
    makerStageEl,
    makerThreatEl,
    makerHeroEl,
    makerTwistEl,
    makerCustomTitleEl,
    makerDirectorEl,
    realTitleEl,
    realEnTitleEl,
    realYearEl,
    realDirectorEl,
    realMoodEl,
    realStageEl,
    realThreatEl,
    realCatchcopyEl,
    realSynopsisEl
  ].forEach((el) => el.addEventListener('input', renderMakerPreview));

  [
    [realStatAdvEl, valAdvEl],
    [realStatNonEl, valNonEl],
    [realStatExpEl, valExpEl],
    [realStatChpEl, valChpEl]
  ].forEach(([rangeEl, valEl]) => {
    rangeEl.addEventListener('input', () => {
      valEl.textContent = rangeEl.value;
      renderMakerPreview();
    });
  });

  stockRealBtn.addEventListener('click', () => {
    const newMovie = buildRealMovieFromForm(false);
    if (!newMovie.title) {
      realFeedbackEl.style.color = 'var(--neon-red)';
      realFeedbackEl.textContent = '⚠ 邦題を入力してください！';
      realTitleEl.focus();
      SoundFX.beep(220, 0.1);
      return;
    }
    customMovies.unshift(newMovie);
    saveCustomMovies();
    SoundFX.stamp();
    renderCatalog();
    realFeedbackEl.style.color = 'var(--neon-green)';
    realFeedbackEl.textContent = `✅ 実在映画「${newMovie.title}」をVHS棚に登録しました！`;
    realTitleEl.value = '';
    realEnTitleEl.value = '';
    realCatchcopyEl.value = '';
    realSynopsisEl.value = '';
    renderMakerPreview();
    setTimeout(() => {
      realFeedbackEl.textContent = '';
    }, 4500);
  });

  randomMakerBtn.addEventListener('click', () => {
    const pickRandom = (selectEl) => {
      const idx = Math.floor(Math.random() * selectEl.options.length);
      selectEl.selectedIndex = idx;
    };
    pickRandom(makerStageEl);
    pickRandom(makerThreatEl);
    pickRandom(makerHeroEl);
    pickRandom(makerTwistEl);
    makerCustomTitleEl.value = '';
    SoundFX.tick();
    renderMakerPreview();
  });

  stockShelfBtn.addEventListener('click', () => {
    const newMovie = buildMovieFromMaker();
    customMovies.unshift(newMovie);
    saveCustomMovies();
    SoundFX.stamp();
    renderCatalog();
    stockFeedbackEl.textContent = `✅ 「${newMovie.title}」を下のVHS棚に入荷しました！`;
    setTimeout(() => {
      stockFeedbackEl.textContent = '';
    }, 4000);
  });

  // --- セクション3: カタログ棚 ---
  const vhsGridEl = document.getElementById('vhs-grid');
  const countAllEl = document.getElementById('count-all');
  const countRealEl = document.getElementById('count-real');
  const countCustomEl = document.getElementById('count-custom');
  const filterTabs = document.querySelectorAll('.filter-tab');

  function matchesFilter(movie, filter) {
    if (filter === 'all') return true;
    if (filter === 'real') return Boolean(movie.real);
    if (filter === 'custom') return movie.custom;
    if (filter === 'jungle') return movie.stage === 'jungle' || movie.stage === 'desert';
    if (filter === 'ocean') return movie.stage === 'ocean' || movie.stage === 'underground';
    return movie.stage === filter;
  }

  function renderCatalog() {
    const all = getAllMovies();
    countAllEl.textContent = all.length;
    countRealEl.textContent = all.filter((m) => m.real).length;
    countCustomEl.textContent = customMovies.length;

    const filtered = all.filter((m) => matchesFilter(m, activeFilter));

    if (filtered.length === 0) {
      vhsGridEl.innerHTML = `
        <p style="color: var(--text-muted); grid-column: 1 / -1;">
          この棚にはまだテープがありません。上の「映画メーカー」で新作を入荷しよう！
        </p>
      `;
      return;
    }

    vhsGridEl.innerHTML = filtered
      .map(
        (m) => `
      <article class="vhs-card" data-open-id="${escapeHtml(m.id)}" tabindex="0" role="button" aria-label="${escapeHtml(m.title)}の詳細を見る">
        <div class="vhs-card-art">
          ${generatePosterSVG(m.stage, m.threat)}
          ${m.real ? `<span class="vhs-badge-real">実在 ${m.year}</span>` : ''}
          ${m.custom ? '<span class="vhs-badge-custom">自作VHS</span>' : ''}
        </div>
        <h3 class="vhs-card-title">${escapeHtml(m.title)}</h3>
        <p class="vhs-card-catch">${escapeHtml(m.catchcopy)}</p>
        <div class="vhs-card-footer">
          <span>監督: ${escapeHtml(m.director)}</span>
          <span>${escapeHtml(m.budget)}</span>
        </div>
      </article>
    `
      )
      .join('');
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      filterTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeFilter = tab.dataset.filter;
      SoundFX.beep(540, 0.04);
      renderCatalog();
    });
  });

  // --- 詳細モーダル ---
  const modalBackdrop = document.getElementById('movie-modal');
  const modalBody = document.getElementById('modal-body');
  const modalCloseBtn = document.getElementById('modal-close');

  function openMovieModal(id) {
    const movie = getAllMovies().find((m) => m.id === id);
    if (!movie) return;

    SoundFX.beep(480, 0.06);
    modalBody.innerHTML = `
      <div class="modal-grid">
        <div>
          <div class="modal-art">${generatePosterSVG(movie.stage, movie.threat)}</div>
          <p style="margin-top:10px; font-family:var(--font-mono); font-size:0.78rem; color:var(--text-muted);">
            監督: ${escapeHtml(movie.director)}<br />
            制作費: ${escapeHtml(movie.budget)}
          </p>
        </div>
        <div>
          <div class="result-meta-badges">
            <span class="stamp stamp-red">${escapeHtml(movie.enTitle)}</span>
            ${movie.real ? `<span class="stamp stamp-yellow">🎬 実在B級映画 (${movie.year}年)</span>` : ''}
            ${movie.custom ? '<span class="stamp stamp-cyan">自作VHS</span>' : ''}
          </div>
          <h3 id="modal-title" class="result-title">${escapeHtml(movie.title)}</h3>
          <p class="result-catch">「${escapeHtml(movie.catchcopy)}」</p>
          <p class="result-synopsis">${escapeHtml(movie.synopsis)}</p>
          <div class="stats-grid">
            ${renderStatBar('冒険指数', movie.stats.adventure)}
            ${renderStatBar('ツッコミ度', movie.stats.nonsense)}
            ${renderStatBar('爆発率', movie.stats.explosion)}
            ${renderStatBar('チープ感', movie.stats.cheap)}
          </div>
          <p style="background:#100e14; padding:10px; border-left:4px solid var(--neon-yellow); font-size:0.85rem; margin-bottom:14px;">
            ${escapeHtml(movie.critic)}
          </p>
          ${
            movie.custom
              ? `<button class="btn btn-sm btn-danger" type="button" data-delete-id="${escapeHtml(movie.id)}">🗑️ この自作VHSを棚から撤去する</button>`
              : ''
          }
        </div>
      </div>
    `;
    modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    modalBackdrop.classList.add('hidden');
  }

  modalCloseBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) {
      closeModal();
    }
  });

  // イベント委譲（カードクリック＆削除）
  document.addEventListener('click', (e) => {
    const openTarget = e.target.closest('[data-open-id]');
    if (openTarget) {
      openMovieModal(openTarget.dataset.openId);
      return;
    }
    const delTarget = e.target.closest('[data-delete-id]');
    if (delTarget) {
      const delId = delTarget.dataset.deleteId;
      customMovies = customMovies.filter((m) => m.id !== delId);
      saveCustomMovies();
      renderCatalog();
      closeModal();
      SoundFX.beep(240, 0.1);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('.vhs-card[data-open-id]')) {
      openMovieModal(e.target.dataset.openId);
    }
  });

  // --- 初期化 ---
  loadCustomMovies();
  renderMakerPreview();
  renderCatalog();
})();
