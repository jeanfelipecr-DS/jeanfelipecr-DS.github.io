(()=>{'use strict';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu-button');
const panel = document.querySelector('.mobile-panel');
const concierge = document.querySelector('.floating-concierge');
let lastFocus = null;

/* Rolagem suave (Lenis). Desligada para quem pediu menos movimento; no toque o celular rola nativo. */
let lenis = null;
if(!reduce && typeof window.Lenis === 'function'){
  lenis = new window.Lenis({lerp: 0.1});
  panel?.setAttribute('data-lenis-prevent', '');
  document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const alvo = id.length > 1 && document.getElementById(decodeURIComponent(id.slice(1)));
    if(!alvo) return;
    e.preventDefault();
    lenis.scrollTo(alvo); /* o Lenis já desconta o scroll-padding-top do CSS */
    history.pushState(null, '', id);
  }));
}

function closeMenu(){
  if(!menu || !panel) return;
  panel.classList.remove('open');
  menu.setAttribute('aria-expanded','false');
  document.body.style.overflow = '';
  lenis?.start();
  if(lastFocus?.isConnected) lastFocus.focus();
}

if(menu && panel){
  menu.addEventListener('click', ()=>{
    const isOpen = panel.classList.contains('open');
    if(isOpen) closeMenu();
    else {
      lastFocus = document.activeElement;
      panel.classList.add('open');
      menu.setAttribute('aria-expanded','true');
      document.body.style.overflow = 'hidden';
      lenis?.stop();
      panel.querySelector('a')?.focus();
    }
  });
  panel.querySelectorAll('a').forEach(a => a.addEventListener('click', ()=>{
    panel.classList.remove('open');
    menu.setAttribute('aria-expanded','false');
    document.body.style.overflow = '';
    lenis?.start();
  }));
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && panel.classList.contains('open')) closeMenu();
    if(e.key === 'Tab' && panel.classList.contains('open')){
      const els = [...panel.querySelectorAll('a,button')].filter(el => !el.hasAttribute('disabled'));
      if(!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('resize', ()=>{ if(innerWidth > 820 && panel.classList.contains('open')) closeMenu(); });
}

let ticking = false;
function onScroll(){
  if(ticking) return;
  ticking = true;
  requestAnimationFrame(()=>{
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 25);
    if(header){
      const height = document.documentElement.scrollHeight - innerHeight;
      header.style.setProperty('--scroll', height > 0 ? `${Math.min(100, (y / height) * 100)}%` : '0%');
    }
    if(concierge){
      const ab = document.querySelector('[data-abertura]');
      concierge.classList.toggle('is-Ready', y > (ab ? ab.offsetHeight - innerHeight * .4 : 520));
    }
    ticking = false;
  });
}
addEventListener('scroll', onScroll, {passive: true});
onScroll();

/* Abertura da home: o logo no seco, depois a câmera mergulha no V.
   O V vira janela, a foto passa por dentro dele e toma a tela; aí entra a frase.
   p vai de 0 a 1 enquanto o palco fica preso. */
const lim = v => v < 0 ? 0 : v > 1 ? 1 : v;
const trecho = (p, a, b) => lim((p - a) / (b - a));
const saida = t => 1 - Math.pow(1 - t, 3);
const suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const abertura = document.querySelector('[data-abertura]');
let quadroAbertura = null;
if(abertura && !reduce){
  const palco = abertura.querySelector('.ab-palco');
  const logo = abertura.querySelector('.ab-logo');
  const cena = abertura.querySelector('.ab-cena');
  const camera = cena.querySelector('[data-camera]');
  const marca = cena.querySelector('[data-marca]');
  const quadro = abertura.querySelector('.ab-quadro');
  const retrato = abertura.querySelector('.ab-retrato');
  const linhas = [...abertura.querySelectorAll('.ab-titulo .ab-linha > span')];
  const sub = abertura.querySelector('.ab-sub'), acoes = abertura.querySelector('.ab-acoes');
  const dica = abertura.querySelector('.ab-dica');
  /* O V do símbolo, nas unidades do desenho, e o ponto onde a câmera mira (o meio da quina do V). */
  const V = [[0, 546.6], [243, 707], [536, 513.6], [536, 608.6], [243, 802], [0, 641.6]];
  const MU = 243, MV = 754.5;
  let W = 1, H = 1, k0 = 1, k1 = 1, kc = 1, F0x = 0, F0y = 0, curso = 1, rdx = 0, rdy = 0, visivel = true;
  /* No fundo claro o símbolo do cabeçalho troca para as cores reais (J preto, gema dourada). */
  const simboloTopo = header?.querySelector('.brand-lockup img');
  const SIMBOLO_ESCURO = simboloTopo?.getAttribute('src'), SIMBOLO_CLARO = '/assets/brand/simbolo-claro.svg';
  if(simboloTopo) new Image().src = SIMBOLO_CLARO;
  let topoClaro = null;
  const cabecalho = (sobre, claro) => {
    header?.classList.toggle('sobre-abertura', sobre);
    if(claro === topoClaro) return;
    topoClaro = claro;
    header?.classList.toggle('sobre-claro', claro);
    if(simboloTopo) simboloTopo.src = claro ? SIMBOLO_CLARO : SIMBOLO_ESCURO;
  };
  abertura.classList.add('is-ativa');
  const medir = () => {
    W = palco.clientWidth; H = palco.clientHeight;
    cena.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const rp = palco.getBoundingClientRect(), rl = logo.getBoundingClientRect();
    /* O logo-claro.svg tem viewBox 122 52 396 170; o símbolo fica em translate(133.6 64) scale(.1823). */
    const s = rl.width / 396, lx = rl.left - rp.left, ly = rl.top - rp.top;
    marca.setAttribute('transform', `translate(${lx} ${ly}) scale(${s}) translate(-122 -52)`);
    k0 = .1823 * s;
    F0x = lx + 11.6 * s + k0 * MU;
    F0y = ly + 12 * s + k0 * MV;
    /* Escala em que a faixa do V (95 unidades de espessura, lados com inclinação .66) cobre a tela toda. */
    kc = (H + .66 * W) / 95;
    k1 = kc * 1.35;
    curso = Math.max(1, abertura.offsetHeight - palco.offsetHeight);
    const antes = retrato.style.transform;
    retrato.style.transform = 'none';
    const rr = retrato.getBoundingClientRect();
    retrato.style.transform = antes;
    rdx = W / 2 - (rr.left - rp.left + rr.width / 2);
    rdy = H / 2 - (rr.top - rp.top + rr.height * .4);
  };
  medir();
  addEventListener('resize', medir);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      if(!visivel) cabecalho(false, false);
    }).observe(abertura);
  }
  quadroAbertura = () => {
    if(!visivel) return;
    const p = lim(-abertura.getBoundingClientRect().top / curso);
    const z = trecho(p, .04, .72);
    const k = k0 * Math.pow(k1 / k0, z * z * (3 - 2 * z));
    const c = suave(trecho(p, .02, .38));
    const Fx = F0x + (W / 2 - F0x) * c, Fy = F0y + (H / 2 - F0y) * c;
    camera.setAttribute('transform', `translate(${Fx.toFixed(2)} ${Fy.toFixed(2)}) scale(${k.toFixed(5)}) translate(${-MU} ${-MV})`);
    quadro.style.clipPath = 'polygon(' + V.map(([u, v]) => `${(Fx + (u - MU) * k).toFixed(1)}px ${(Fy + (v - MV) * k).toFixed(1)}px`).join(',') + ')';
    quadro.style.opacity = trecho(p, .03, .1);
    marca.style.opacity = 1 - trecho(p, .01, .08);
    dica.style.opacity = abertura.classList.contains('is-pronta') ? 1 - trecho(p, 0, .03) : '';
    const r = suave(trecho(p, .42, .8));
    retrato.style.transform = `translate3d(${(rdx * (1 - r)).toFixed(1)}px,${(rdy * (1 - r)).toFixed(1)}px,0) scale(${(1.16 - .16 * r).toFixed(4)})`;
    linhas.forEach((l, i) => {
      const t = saida(trecho(p, .72 + i * .045, .84 + i * .045));
      l.style.transform = `translate3d(0,${((1 - t) * 108).toFixed(2)}%,0)`;
    });
    sub.style.opacity = trecho(p, .84, .93);
    acoes.style.opacity = trecho(p, .87, .96);
    /* Texto do cabeçalho escuro enquanto a faixa dele ainda é fundo claro (menos de 3 de 5 pontos dentro do V). */
    let dentro = 0;
    for(let i = 0; i < 5; i++){
      const u = MU + ((W * (i + .5) / 5) - Fx) / k, v = MV + (36 - Fy) / k;
      const topo = u <= 243 ? 546.6 + 160.4 * u / 243 : 707 - 193.4 * (u - 243) / 293;
      if(u >= 0 && u <= 536 && v >= topo && v <= topo + 95) dentro++;
    }
    cabecalho(p < 1, dentro < 3);
  };
}

/* Carregamento da home: o J dourado se monta enquanto fontes e foto carregam.
   Fica no mínimo 1,5 s (para a montagem aparecer) e no máximo 7 s. */
const carregando = document.querySelector('[data-carregando]');
if(carregando && reduce) carregando.remove();
if(carregando && !reduce){
  const raiz = document.documentElement;
  raiz.classList.add('carregando-ativo');
  lenis?.stop();
  const camadas = [...carregando.querySelectorAll('[data-car]')];
  const num = carregando.querySelector('.car-num'), fio = carregando.querySelector('.car-trilho i');
  const foto = document.querySelector('.ab-retrato img');
  const tarefas = [
    document.fonts ? document.fonts.ready : null,
    foto && foto.decode ? foto.decode() : null,
    document.readyState === 'complete' ? null : new Promise(r => addEventListener('load', r, {once: true}))
  ];
  let feitas = 0;
  tarefas.forEach(t => Promise.resolve(t).catch(() => {}).then(() => { feitas++; }));
  const t0 = performance.now(), MIN = 1500, MAX = 7000;
  let mostrado = 0, acabou = false;
  const sair = () => {
    carregando.classList.add('saindo');
    abertura?.classList.add('is-pronta');
    const fim = () => {
      if(acabou) return;
      acabou = true;
      carregando.remove();
      raiz.classList.remove('carregando-ativo');
      lenis?.start();
    };
    carregando.addEventListener('transitionend', e => { if(e.target === carregando) fim(); });
    setTimeout(fim, 1300);
  };
  const passo = agora => {
    /* Anda com o tempo, mas só passa de cada degrau quando a tarefa dele termina; no fim, só com tudo pronto. */
    const teto = feitas >= tarefas.length ? 1 : .3 + .6 * feitas / tarefas.length;
    let meta = Math.min(teto, (agora - t0) / MIN);
    if(agora - t0 > MAX) meta = 1;
    mostrado += (meta - mostrado) * .12;
    if(meta >= 1 && mostrado > .985) mostrado = 1;
    const fases = [lim(mostrado / .4), lim((mostrado - .3) / .4), lim((mostrado - .6) / .4)];
    const sobe = [260, 200, 150];
    camadas.forEach((g, i) => {
      g.style.transform = `translateY(${((1 - saida(fases[i])) * sobe[i]).toFixed(1)}px)`;
      g.style.opacity = fases[i];
    });
    num.textContent = Math.round(mostrado * 100);
    fio.style.transform = `scaleX(${mostrado.toFixed(3)})`;
    if(mostrado >= 1){ setTimeout(sair, 280); return; }
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
} else {
  abertura?.classList.add('is-pronta');
}

/* Um só laço de quadros: rolagem suave + abertura */
if(lenis || quadroAbertura){
  const laco = t => { lenis?.raf(t); quadroAbertura?.(t); requestAnimationFrame(laco); };
  requestAnimationFrame(laco);
}

/* Cursor Spotlight Effect on Cards */
if(!reduce && window.matchMedia('(pointer: fine)').matches){
  document.querySelectorAll('.instrument, .truth-card, .pain-cell, .service-card, .project-tile, .article-card, .offer-sheet, .diag-card, .sim-shell').forEach(el => {
    el.classList.add('spotlight-surface');
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, {passive: true});
  });
}

/* Reveal Choreography */
if('IntersectionObserver' in window && !reduce){
  const io = new IntersectionObserver((entries, observer)=>{
    entries.forEach(e => {
      if(e.isIntersecting){
        e.target.classList.add('is-visible');
        observer.unobserve(e.target);
      }
    });
  }, {rootMargin: '0px 0px -35px 0px', threshold: 0.05});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
}

/* Hero Instrument 2.0: Multi-Scenario + 4-State Reconciliation Engine */
const inst = document.querySelector('.instrument');
if(inst){
  const scenarios = {
    vendas: {
      question: '“Quanto vendemos neste período?”',
      rows: [
        {label: 'CRM', rule: 'Pedidos criados no funil', divVal: 'R$ 248 mil', aliVal: 'R$ 248 mil (Bruto)', line: '56%'},
        {label: 'MÍDIA', rule: 'Conversões janela 28 dias', divVal: 'R$ 271 mil', aliVal: 'R$ 236 mil (Atrib. Estrita)', line: '66%'},
        {label: 'FINANCEIRO', rule: 'Receita efetivamente paga', divVal: 'R$ 236 mil', aliVal: 'R$ 236 mil (Líquido)', line: '46%'}
      ],
      bridge: 'Ponte: R$ 248k Pedidos − R$ 12k Cancelados = R$ 236k Receita Conciliada',
      headline: 'Regra única definida: Venda Líquida Faturada.',
      sub: 'Origem + período + exclusão de cancelados + dono da métrica'
    },
    cac: {
      question: '“Qual o CAC real e o retorno da mídia?”',
      rows: [
        {label: 'MÍDIA', rule: 'Custo por Lead plataforma', divVal: 'CAC R$ 142', aliVal: 'CAC R$ 310 (Reconciliado)', line: '64%'},
        {label: 'CRM', rule: 'Oportunidades ganhas por UTM', divVal: 'CAC R$ 285', aliVal: 'CAC R$ 310 (Por Contrato)', line: '52%'},
        {label: 'FINANCEIRO', rule: 'Investimento total / Novos clientes', divVal: 'CAC R$ 340', aliVal: 'CAC R$ 310 (Regime Competência)', line: '44%'}
      ],
      bridge: 'Ponte: Mídia (R$ 36,5k) ÷ 118 Contratos Pagos no CRM = CAC Real R$ 310',
      headline: 'Atribuição ligada ao contrato assinado.',
      sub: 'UTMs higienizadas + ID único + janela comercial auditada'
    },
    caixa: {
      question: '“Por que o lucro não reflete o recorde comercial?”',
      rows: [
        {label: 'COMERCIAL', rule: 'Contratos fechados (VGV)', divVal: 'R$ 410 mil', aliVal: 'R$ 410 mil (Safra Mês)', line: '68%'},
        {label: 'ERP', rule: 'Notas fiscais emitidas', divVal: 'R$ 365 mil', aliVal: 'R$ 365 mil (Faturado)', line: '54%'},
        {label: 'CAIXA', rule: 'Parcelas compensadas no banco', divVal: 'R$ 218 mil', aliVal: 'R$ 218 mil (Caixa Realizado)', line: '41%'}
      ],
      bridge: 'Ponte: VGV (R$ 410k) → Parcelado 3x → R$ 218k Caixa + R$ 192k A Receber',
      headline: 'Competência e Caixa separados na mesma régua.',
      sub: 'Fim do conflito entre meta comercial e fôlego financeiro'
    }
  };

  const stateLabels = {
    divergir: 'ESTADO 01 · DIVERGÊNCIA BRUTA',
    pausar: 'ESTADO 02 · PONTO DE INSPEÇÃO',
    alinhar: 'ESTADO 03 · REGRA COMUM APLICADA',
    explicar: 'ESTADO 04 · LEITURA EXPLICÁVEL'
  };

  let currentScenario = 'vendas';
  let currentState = 'divergir';
  const stateOrder = ['divergir', 'pausar', 'alinhar', 'explicar'];
  let autoTimer = null;

  function renderInstrument(){
    const sc = scenarios[currentScenario];
    inst.setAttribute('data-state', currentState);
    const qEl = inst.querySelector('[data-inst-question]');
    if(qEl) qEl.textContent = sc.question;
    const pillEl = inst.querySelector('[data-inst-pill]');
    if(pillEl) pillEl.textContent = stateLabels[currentState];

    const rowEls = inst.querySelectorAll('.source-row');
    const isAligned = currentState === 'alinhar' || currentState === 'explicar';
    sc.rows.forEach((r, idx) => {
      const el = rowEls[idx];
      if(!el) return;
      el.querySelector('.sr-label').textContent = r.label;
      el.querySelector('.sr-rule').textContent = r.rule;
      el.querySelector('.sr-val').textContent = isAligned ? r.aliVal : r.divVal;
      const dot = el.querySelector('.sr-dot');
      if(dot) dot.style.setProperty('--line', r.line);
    });

    const bridgeEl = inst.querySelector('[data-inst-bridge]');
    if(bridgeEl) bridgeEl.textContent = sc.bridge;
    const resStrong = inst.querySelector('.inst-result strong');
    const resSpan = inst.querySelector('.inst-result span');
    if(resStrong) resStrong.textContent = sc.headline;
    if(resSpan) resSpan.textContent = sc.sub;

    inst.querySelectorAll('[data-state-btn]').forEach(btn => {
      btn.setAttribute('data-active', String(btn.dataset.stateBtn === currentState));
    });
    inst.querySelectorAll('[data-scenario-btn]').forEach(btn => {
      btn.setAttribute('aria-selected', String(btn.dataset.scenarioBtn === currentScenario));
    });
  }

  inst.querySelectorAll('[data-state-btn]').forEach(btn => {
    btn.addEventListener('click', ()=>{
      if(autoTimer){ clearInterval(autoTimer); autoTimer = null; }
      currentState = btn.dataset.stateBtn;
      renderInstrument();
    });
  });

  inst.querySelectorAll('[data-scenario-btn]').forEach(btn => {
    btn.addEventListener('click', ()=>{
      if(autoTimer){ clearInterval(autoTimer); autoTimer = null; }
      currentScenario = btn.dataset.scenarioBtn;
      currentState = 'explicar';
      renderInstrument();
    });
  });

  if(!reduce){
    let idx = 0;
    autoTimer = setInterval(()=>{
      idx = (idx + 1) % stateOrder.length;
      currentState = stateOrder[idx];
      renderInstrument();
    }, 2800);
    inst.addEventListener('mouseenter', ()=>{ if(autoTimer){ clearInterval(autoTimer); autoTimer = null; } }, {once: true});
  }
  renderInstrument();
}

document.querySelector('[data-inst-toggle]')?.addEventListener('click', e => {
  if(!inst) return;
  let exp = inst.getAttribute('data-expanded') === 'true';
  inst.setAttribute('data-expanded', String(!exp));
  e.currentTarget.setAttribute('aria-expanded', String(!exp));
  e.currentTarget.textContent = exp ? 'Entender a diferença ↗' : 'Ocultar explicação ↑';
});

/* Interactive X-Ray Switcher (Caos vs Fundação) */
const xray = document.querySelector('[data-xray]');
if(xray){
  const modes = {
    caos: [
      {badge: 'ORIGEM FRAGMENTADA', title: 'Exportações manuais e cópia-e-cola', desc: 'Cada analista baixa um CSV em horário diferente, aplica filtros próprios no Excel e altera fórmulas sem registro de versão.'},
      {badge: 'CONFLITO DE REGRAS', title: 'Três nomes iguais para eventos distintos', desc: 'Marketing conta clique como venda, comercial conta proposta enviada e financeiro conta boleto compensado.'},
      {badge: 'DECISÃO TRAVADA', title: 'Reunião gasta auditando planilha', desc: 'A diretoria perde os primeiros 40 minutos discutindo qual número está certo em vez de decidir onde alocar orçamento.'}
    ],
    fundacao: [
      {badge: 'LINHAGEM AUTOMATIZADA', title: 'Ingestão diária com camadas RAW → SILVER → GOLD', desc: 'Pipelines estruturados coletam dados de CRM, ERP e mídia sem intervenção manual e com validação contra duplicidades.'},
      {badge: 'CONTRATO DE MÉTRICA', title: 'Critério único, documentado e com dono', desc: 'Cada indicador possui regra explícita de período, filtro e exclusão. As áreas falam a mesma língua operacional.'},
      {badge: 'DECISÃO EXPLICÁVEL', title: 'Do painel até o registro de origem em 1 clique', desc: 'Qualquer número apresentado em reunião pode ser aberto e explicado até a sua fonte, gerando confiança imediata para agir.'}
    ]
  };
  xray.querySelectorAll('[data-xray-mode]').forEach(btn => {
    btn.addEventListener('click', ()=>{
      const m = btn.dataset.xrayMode;
      xray.setAttribute('data-mode', m);
      xray.querySelectorAll('[data-xray-mode]').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
      const cards = xray.querySelectorAll('.xray-card');
      modes[m].forEach((item, i)=>{
        if(!cards[i]) return;
        cards[i].querySelector('.xray-badge').textContent = item.badge;
        cards[i].querySelector('h4').textContent = item.title;
        cards[i].querySelector('p').textContent = item.desc;
      });
    });
  });
}

/* 5-Layer Architecture Inspector */
const layers = [
  {
    name: 'Origem',
    desc: 'Identificar de quais sistemas, APIs e planilhas cada informação parte. Sem origem mapeada, não existe rastreabilidade.',
    fail: 'Quando falta, ninguém sabe qual registro ou sistema deve conferir quando o relatório diverge.',
    artifact: 'Mapa de Fontes & Linhagem de Entrada (Ingestion Schema)',
    sql: 'SOURCE: crm.deals (webhook) + meta.ads_insights (API diária 07h)'
  },
  {
    name: 'Qualidade',
    desc: 'Encontrar duplicidades, campos vazios, UTMs quebradas e inconsistências antes que virem números oficiais na mesa do gestor.',
    fail: 'Quando falta, um erro de preenchimento operacional se multiplica silenciosamente em todos os painéis.',
    artifact: 'Camada SILVER: Desduplicação por ID Único e Testes de Integridade',
    sql: 'QUALIFY ROW_NUMBER() OVER (PARTITION BY deal_id ORDER BY updated_at DESC) = 1'
  },
  {
    name: 'Regra',
    desc: 'Documentar período, filtro, regime (competência vs. caixa) e cálculo. Cada indicador precisa significar a mesma coisa para todos.',
    fail: 'Quando falta, comercial, marketing e financeiro respondem a perguntas diferentes usando o mesmo nome.',
    artifact: 'Dicionário & Contrato de Métricas (Camada GOLD)',
    sql: "WHERE status = 'WON' AND cancelado = FALSE AND dt_fechamento BETWEEN @ini AND @fim"
  },
  {
    name: 'Responsável',
    desc: 'Definir claramente quem valida, atualiza e responde pela evolução do indicador ao longo do tempo.',
    fail: 'Quando falta, a confiança nos dados depende da memória de uma única pessoa da operação.',
    artifact: 'Matriz de Governança, Donos de Dados (Data Owners) e SLA de Atualização',
    sql: 'OWNER: Diretoria Comercial · SLA: Atualizado diariamente às 07:15 BRT'
  },
  {
    name: 'Decisão',
    desc: 'Relacionar cada indicador a uma pergunta concreta da gestão, separando sinal acionável de vaidade analítica.',
    fail: 'Quando falta, a empresa acumula dezenas de telas bonitas, mas continua decidindo no improviso.',
    artifact: 'Painel Executivo Orientado a Perguntas & Alavancas de Ação',
    sql: 'DECISÃO: Realocar verba para campanhas com CAC Reconciliado < R$ 320'
  }
];

document.querySelectorAll('[data-layer]').forEach(btn => btn.addEventListener('click', ()=>{
  let ix = Number(btn.dataset.layer);
  document.querySelectorAll('[data-layer]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
  let target = document.querySelector('#layer-description');
  if(target && layers[ix]){
    target.querySelector('h3').textContent = layers[ix].name;
    target.querySelector('p').textContent = layers[ix].desc;
    target.querySelector('small').textContent = layers[ix].fail;
    target.querySelector('.tiny-code').textContent = 'CAMADA / ' + String(ix + 1).padStart(2, '0');
    const artEl = target.querySelector('[data-layer-artifact]');
    if(artEl) artEl.textContent = layers[ix].artifact;
    const sqlEl = target.querySelector('[data-layer-sql]');
    if(sqlEl) sqlEl.textContent = layers[ix].sql;
  }
}));

/* Scroll-reactive Method Stage */
const mv = document.querySelector('.method-visual');
const items = [...document.querySelectorAll('.method-item')];
if(mv && items.length && 'IntersectionObserver' in window){
  const mi = new IntersectionObserver(entries => {
    for(const e of entries){
      if(e.isIntersecting){
        mv.dataset.stage = e.target.dataset.step;
        items.forEach(i => i.dataset.active = String(i === e.target));
      }
    }
  }, {rootMargin: '-20% 0px -48% 0px', threshold: 0});
  items.forEach(i => mi.observe(i));
}

/* Interactive Operational Drag & Rework Simulator */
const sim = document.querySelector('[data-simulator]');
if(sim){
  const pInput = sim.querySelector('[data-sim-people]');
  const hInput = sim.querySelector('[data-sim-hours]');
  const pVal = sim.querySelector('[data-sim-people-val]');
  const hVal = sim.querySelector('[data-sim-hours-val]');
  const outHours = sim.querySelector('[data-sim-out-hours]');
  const outDays = sim.querySelector('[data-sim-out-days]');
  const outWa = sim.querySelector('[data-sim-wa]');

  function updateSim(){
    const p = Number(pInput?.value || 3);
    const h = Number(hInput?.value || 6);
    if(pVal) pVal.textContent = `${p} ${p === 1 ? 'pessoa' : 'pessoas'}`;
    if(hVal) hVal.textContent = `${h}h / semana`;
    const yearlyHours = p * h * 48;
    const workDays = Math.round(yearlyHours / 8);
    if(outHours) outHours.textContent = `${yearlyHours.toLocaleString('pt-BR')} h/ano`;
    if(outDays) outDays.textContent = `${workDays} dias úteis/ano`;
    if(outWa){
      const msg = `Olá, Jean. Simulei meu cenário no site: hoje temos cerca de ${p} pessoa(s) dedicando ~${h}h/semana (${yearlyHours}h/ano) em conferências e planilhas manuais. Quero conversar sobre o Diagnóstico da Fundação dos Dados.`;
      outWa.href = 'https://wa.me/5531997884757?text=' + encodeURIComponent(msg);
    }
  }
  pInput?.addEventListener('input', updateSim);
  hInput?.addEventListener('input', updateSim);
  updateSim();
}

/* 4-Step Progressive Diagnostic Flow */
const diag = document.querySelector('[data-diagnostic]');
if(diag){
  const panels = [...diag.querySelectorAll('.diag-panel')];
  const progress = [...diag.querySelectorAll('.diag-progress i')];
  const err = diag.querySelector('.diag-error');
  let step = 0;

  function current(){ return panels[step]; }
  function show(n){
    step = n;
    panels.forEach((p, i)=>{
      const yes = i === step;
      p.classList.toggle('active', yes);
      p.hidden = !yes;
      p.setAttribute('aria-hidden', String(!yes));
    });
    progress.forEach((p, i)=> p.classList.toggle('active', i <= step));
    diag.querySelector('[data-counter]').textContent = `${Math.min(step + 1, 5)} de 5`;
    diag.querySelector('[data-back]').hidden = step === 0;
    diag.querySelector('[data-next]').hidden = step === 4;
    diag.querySelector('[data-finish]').hidden = step !== 4;
    err.textContent = '';
    if(step === 4) compose();
    const heading = current().querySelector('h3');
    heading?.setAttribute('tabindex','-1');
    heading?.focus({preventScroll: true});
  }
  function getValues(){
    return {
      dor: diag.querySelector('input[name=dor]:checked')?.value || '',
      fontes: [...diag.querySelectorAll('input[name=fontes]:checked')].map(e => e.value),
      contexto: diag.querySelector('textarea[name=contexto]').value.trim(),
      prazo: diag.querySelector('input[name=prazo]:checked')?.value || ''
    };
  }
  function validate(){
    const v = getValues();
    if(step === 0 && !v.dor){ err.textContent = 'Selecione a situação que mais se aproxima da sua.'; return false; }
    if(step === 1 && !v.fontes.length){ err.textContent = 'Marque ao menos uma fonte, mesmo que seja “Ainda não sei”.'; return false; }
    if(step === 3 && !v.prazo){ err.textContent = 'Selecione um prazo para continuar.'; return false; }
    return true;
  }
  function compose(){
    let v = getValues();
    diag.querySelector('[data-summary]').innerHTML = '';
    const lines = [['Situação', v.dor], ['Fontes', v.fontes.join(', ')], ['Decisão afetada', v.contexto || 'Não informada'], ['Prazo', v.prazo]];
    lines.forEach(([k, val])=>{
      let p = document.createElement('p');
      let strong = document.createElement('strong');
      strong.textContent = k + ': ';
      p.append(strong, document.createTextNode(val));
      diag.querySelector('[data-summary]').appendChild(p);
    });
  }
  function utm(){
    const qs = new URLSearchParams(location.search);
    return ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].map(k => qs.get(k)).filter(Boolean).map(v => v.replace(/[\r\n]/g,' ').slice(0,60)).join(' / ');
  }
  const finish = diag.querySelector('[data-finish]');
  finish?.addEventListener('click', ()=>{
    const v = getValues();
    const parts = [
      'Olá, Jean. Vim pelo site e quero entender a Fundação dos Dados da minha empresa.',
      '',
      `Situação: ${v.dor}`,
      `Fontes atuais: ${v.fontes.join(', ')}`,
      `Decisão afetada: ${v.contexto || 'Não informada'}`,
      `Prazo: ${v.prazo}`
    ];
    const origin = utm();
    if(origin) parts.push(`Origem: ${origin}`);
    parts.push('', 'Quero conversar sobre o Diagnóstico da Fundação dos Dados.');
    const url = 'https://wa.me/5531997884757?text=' + encodeURIComponent(parts.join('\n'));
    window.open(url, '_blank', 'noopener,noreferrer');
  });
  diag.querySelector('[data-next]')?.addEventListener('click', ()=>{ if(validate()) show(step + 1); });
  diag.querySelector('[data-back]')?.addEventListener('click', ()=> show(Math.max(0, step - 1)));
  show(0);
}
})();
