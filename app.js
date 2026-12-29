(() => {
  const key='playbook-navigation-v1';
  const fresh=()=>({subs:{trilhaA:'a0',trilhaB:'b0'},positions:{},scenario:'',sent:[],last:''});
  let state={tab:'abertura',...fresh()};
  try {const saved=JSON.parse(localStorage.getItem(key));if(saved)state={...state,...saved,subs:{...state.subs,...saved.subs},positions:saved.positions||{},sent:Array.isArray(saved.sent)?saved.sent:[]};}catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
  const positionKey=()=>state.tab+':'+(state.subs[state.tab]||'')+':'+(state.tab==='trilhaB'&&state.subs.trilhaB==='b1'?state.scenario:'');
  const remember=()=>{state.positions[positionKey()]=scrollY;save();};
  const restore=()=>requestAnimationFrame(()=>scrollTo({top:state.positions[positionKey()]||0,behavior:'instant'}));
  const toTop=()=>{delete state.positions[positionKey()];save();requestAnimationFrame(()=>scrollTo({top:0,behavior:'instant'}));};
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const norm=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

  // Replace old listeners with a single navigation owner.
  document.querySelectorAll('.tab,.subtab,.bbl-copy').forEach(e=>e.replaceWith(e.cloneNode(true)));
  const labels={abertura:'Abertura',trilhaA:'Trilha A',trilhaB:'Trilha B',rapidas:'Respostas',regras:'Regras'};
  const tabOrder=Object.keys(labels);
  document.querySelectorAll('.tab').forEach(button=>{button.textContent=labels[button.dataset.tab];button.addEventListener('click',()=>window.goTab(button.dataset.tab));});

  const toast=el('div','app-toast');toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.append(toast);let timer;
  const notify=(text,ms=3500)=>{clearTimeout(timer);toast.textContent=text;timer=setTimeout(()=>toast.textContent='',ms);};

  // ---------- B1: cenário escolhido por select ----------
  const b1=document.getElementById('sub-b1'),cards=[...b1.children].filter(e=>e.classList.contains('card')),routes=cards.slice(2);
  const picker=el('label','route-picker','Depois das respostas, escolha o cenário deste lead');
  const scenarioSelect=el('select');scenarioSelect.add(new Option('Selecione o cenário do lead',''));
  routes.forEach((card,i)=>scenarioSelect.add(new Option(card.querySelector('.card-tag').textContent.replace('B1 · ',''),String(i))));
  picker.append(scenarioSelect);cards[1].after(picker);
  const routeHelp=routes.at(-1)?.querySelector('.whybody')?.parentElement;
  // Keep the shared explanation available even when its original scenario is hidden.
  if(routeHelp){const why=routeHelp.querySelector('.whybody'),toggle=routeHelp.querySelector('.whytoggle');if(toggle&&why){const box=el('div','card');box.append(toggle,why);b1.append(box);}}
  function scenario(){routes.forEach((card,i)=>card.classList.toggle('route-hidden',state.scenario!==String(i)));scenarioSelect.value=state.scenario;}
  scenarioSelect.addEventListener('change',()=>{remember();state.scenario=scenarioSelect.value;scenario();save();});

  function showSub(tab,sub){
    const panel=document.getElementById('panel-'+tab);if(!panel?.querySelector('#sub-'+sub))return;
    state.subs[tab]=sub;
    panel.querySelectorAll('.subpanel').forEach(e=>e.classList.toggle('active',e.id==='sub-'+sub));
    panel.querySelectorAll('.subtab').forEach(e=>{e.classList.toggle('active',e.dataset.sub===sub);e.setAttribute('aria-pressed',e.dataset.sub===sub);});
    const select=panel.querySelector('.mobile-picker select');if(select)select.value=sub;
  }
  // Trocar de sub-aba. Entrar no B1 vindo de outra etapa (menos do Fechamento) zera o cenário: evita reaproveitar o do lead anterior.
  function goSub(tab,sub){
    remember();
    if(tab==='trilhaB'&&sub==='b1'&&!['b1','bf'].includes(state.subs.trilhaB)){state.scenario='';scenario();}
    showSub(tab,sub);save();restore();
  }
  // Abrir uma etapa sempre do topo.
  function openAt(tab,sub){remember();state.tab=tab;if(sub)showSub(tab,sub);render();toTop();}
  window.goTab=tab=>{if(!document.getElementById('panel-'+tab))return;remember();state.tab=tab;render();save();restore();};
  function render(){
    document.querySelectorAll('.tab').forEach(e=>{e.classList.toggle('active',e.dataset.tab===state.tab);e.setAttribute('aria-pressed',e.dataset.tab===state.tab);});
    document.querySelectorAll('.panel').forEach(e=>e.classList.toggle('active',e.id==='panel-'+state.tab));
    Object.entries(state.subs).forEach(([tab,sub])=>showSub(tab,sub));
  }

  for(const tab of ['trilhaA','trilhaB']){
    const panel=document.getElementById('panel-'+tab),tabs=panel.querySelector('.subtabs');
    const label=el('label','route-picker mobile-picker','Etapa da conversa');
    const select=el('select');label.append(select);tabs.after(label);
    tabs.querySelectorAll('.subtab').forEach(button=>{select.add(new Option(button.textContent,button.dataset.sub));button.addEventListener('click',()=>goSub(tab,button.dataset.sub));});
    select.addEventListener('change',()=>goSub(tab,select.value));
  }
  // Separar etapas em sequência das rotas alternativas.
  const sep=(before,text,cls='')=>{const b=document.querySelector(before);if(b)b.before(el('span','subtab-sep '+cls,text));};
  sep('#subtabsA [data-sub="a0"]','Comece aqui');
  sep('#subtabsA [data-sub="anovo"]','Depois, uma rota');
  sep('#subtabsB [data-sub="b0"]','Comece aqui');
  sep('#subtabsB [data-sub="b1"]','Depois, uma área');
  sep('#subtabsB [data-sub="bf"]','No fim, para todas as áreas','break');

  // Fechamento: atalhos para cada etapa, sem rolar 3 telas até o telefone.
  {const bf=document.getElementById('sub-bf');if(bf){const nav=el('nav','step-jumps');nav.setAttribute('aria-label','Etapas do fechamento');nav.append(el('span','step-jumps-label','Ir para'));
    bf.querySelectorAll(':scope > .card').forEach(card=>{const tag=card.querySelector('.card-tag');if(!tag)return;const [code,name]=tag.textContent.split(' · ');const b=el('button','step-jump');b.type='button';b.title=tag.textContent;b.append(el('b','',code),document.createTextNode(name?' '+({'reação à ponte':'reação','recapitulação com prioridade':'recapitulação','captura do telefone':'telefone'}[name]||name):''));
      b.addEventListener('click',()=>{card.scrollIntoView({block:'start',behavior:'instant'});card.classList.remove('flash');void card.offsetWidth;card.classList.add('flash');});nav.append(b);});
    bf.prepend(nav);}}

  // A0: botões de rota no próprio card.
  {
    const box=el('div','route-buttons');
    [['anovo','Primeira vez · ir para Nunca atuou'],['aretorno','Já tentou antes · ir para Já atuou antes']].forEach(([sub,text])=>{
      const b=el('button','next-step',text);b.addEventListener('click',()=>openAt('trilhaA',sub));box.append(b);
    });
    document.getElementById('sub-a0').append(box);
  }
  for(const sub of ['b1','b2','b3','b4','b5']){
    const button=el('button','next-step','Continuar para o fechamento (B6)');
    button.addEventListener('click',()=>openAt('trilhaB','bf'));document.getElementById('sub-'+sub).append(button);
  }
  // "ir → Trilha A/B" sempre abre o começo da trilha.
  document.querySelectorAll('.fk').forEach(e=>{
    const tab=e.classList.contains('a')?'trilhaA':'trilhaB',first=tab==='trilhaA'?'a0':'b0';
    e.removeAttribute('onclick');e.tabIndex=0;e.setAttribute('role','button');
    e.addEventListener('click',()=>{if(tab==='trilhaB'){state.scenario='';scenario();}openAt(tab,first);});
    e.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();e.click();}});
  });

  // ---------- Variação da abertura ----------
  let pickVar=()=>{},pickQr=()=>{};
  {
    const vcards=[...document.querySelectorAll('#panel-abertura .card')].filter(c=>c.querySelector('.card-tag')?.textContent.includes('variação'));
    if(vcards.length>1){
      const bar=el('div','vartabs');
      pickVar=i=>{state.variacao=i;save();vcards.forEach((c,k)=>c.classList.toggle('route-hidden',k!==i));bar.querySelectorAll('.subtab').forEach((b,k)=>{b.classList.toggle('active',k===i);b.setAttribute('aria-pressed',k===i);});};
      vcards.forEach((c,i)=>{const b=el('button','subtab','Variação '+(i+1));b.addEventListener('click',()=>pickVar(i));bar.append(b);c.dataset.variacao=i;});
      vcards[0].before(bar);
      pickVar(Number.isInteger(state.variacao)&&state.variacao<vcards.length?state.variacao:0);
    }
  }

  // ---------- Levar a qualquer card (busca, último copiado, links) ----------
  function reveal(target){
    const panel=target.closest('.panel'),sub=target.closest('.subpanel');if(!panel)return;
    remember();state.tab=panel.id.replace('panel-','');
    if(sub)showSub(state.tab,sub.id.replace('sub-',''));
    const card=target.closest('.card,.qr')||target;
    const r=routes.indexOf(card);if(r>=0){state.scenario=String(r);scenario();}
    if(card.dataset.variacao!=null)pickVar(Number(card.dataset.variacao));
    if(card.classList.contains('qr'))pickQr(card);
    render();save();
    requestAnimationFrame(()=>{target.scrollIntoView({block:'center',behavior:'instant'});card.classList.remove('flash');void card.offsetWidth;card.classList.add('flash');});
  }

  // ---------- Copiar, colchetes e marcas de enviado ----------
  const copyButtons=[...document.querySelectorAll('.bbl-copy')];
  const sentKey=(btn,i)=>i+'|'+btn.dataset.copy;
  const escapeHtml=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  document.querySelectorAll('.bbl').forEach(b=>{if(b.children.length===0&&b.textContent.includes('['))b.innerHTML=escapeHtml(b.textContent).replace(/\[([^\]]+)\]/g,'<span class="ph">[$1]</span>');});
  const markSent=(btn,on)=>{btn.classList.toggle('sent',on);btn.closest('.bblrow')?.classList.toggle('sent',on);};
  copyButtons.forEach((btn,i)=>{
    btn.setAttribute('aria-label','Copiar mensagem');
    if(state.sent.includes(sentKey(btn,i)))markSent(btn,true);
    btn.addEventListener('click',async()=>{let ok=false;const text=btn.dataset.copy;
      try{await navigator.clipboard.writeText(text);ok=true;}catch{ok=fallbackCopy(text);}
      if(!ok){notify('Não foi possível copiar. Selecione o texto e copie manualmente.');return;}
      btn.classList.add('copied');setTimeout(()=>btn.classList.remove('copied'),1500);
      const k=sentKey(btn,i);if(!state.sent.includes(k))state.sent.push(k);state.last=k;markSent(btn,true);save();updateLast();
      if(text.includes('['))notify('Copiada. Troque o texto entre colchetes antes de enviar.',6000);else notify('Mensagem copiada');
    });
  });

  // ---------- Ferramentas: busca, nova conversa, último copiado ----------
  const items=[...document.querySelectorAll('.card,.qr')].map(card=>{
    const tag=card.querySelector('.card-tag,.q');if(!tag)return null;
    const bubbles=[...card.querySelectorAll('.bbl')].map(b=>b.textContent.trim());
    const extra=[...card.querySelectorAll('.bridgelabel')].map(b=>b.textContent.trim());
    const panel=card.closest('.panel'),sub=card.closest('.subpanel');
    const where=(sub&&document.querySelector(`.subtab[data-sub="${sub.id.replace('sub-','')}"]`)?.textContent)||labels[panel.id.replace('panel-','')];
    return {card,label:tag.textContent.trim(),bubbles,where,hay:norm([tag.textContent,...bubbles,...extra].join(' '))};
  }).filter(Boolean);
  const lastButtons=[];
  function updateLast(){lastButtons.forEach(b=>b.hidden=!state.last);}
  function goLast(){const i=copyButtons.findIndex((b,k)=>sentKey(b,k)===state.last);if(i>=0)reveal(copyButtons[i]);}
  function newConversation(){
    const variacao=state.variacao;state={tab:'abertura',...fresh(),variacao};
    copyButtons.forEach(b=>markSent(b,false));scenario();render();save();updateLast();
    document.querySelectorAll('.tool-search input').forEach(inp=>{inp.value='';inp.dispatchEvent(new Event('input'));});
    requestAnimationFrame(()=>scrollTo({top:0,behavior:'instant'}));notify('Nova conversa. Marcas de copiado zeradas.');
  }
  function buildTools(cls){
    const wrap=el('div','tools '+cls);
    const search=el('div','tool-search');
    const input=el('input');input.type='search';input.placeholder=cls==='mobile-tools'?'Buscar mensagem ou etapa':'Buscar (tecla /)';input.setAttribute('aria-label','Buscar mensagem ou etapa');input.autocomplete='off';
    const list=el('div','search-results');list.setAttribute('role','listbox');
    search.append(input,list);
    const draw=()=>{
      list.replaceChildren();const q=norm(input.value.trim());if(q.length<2)return;
      const terms=q.split(/\s+/);const inLabel=it=>terms.every(t=>norm(it.label).includes(t))?0:1;const found=items.filter(it=>terms.every(t=>it.hay.includes(t))).sort((x,y)=>inLabel(x)-inLabel(y)).slice(0,8);
      if(!found.length){list.append(el('div','search-empty','Nada encontrado. Tente outra palavra.'));return;}
      found.forEach(it=>{
        const b=el('button','search-hit');b.type='button';
        const hit=it.bubbles.find(x=>terms.every(t=>norm(x).includes(t)))||it.bubbles.find(x=>terms.some(t=>norm(x).includes(t)))||'';
        b.append(el('span','hit-where',it.where),el('span','hit-label',it.label));if(hit)b.append(el('span','hit-text',hit));
        b.addEventListener('click',()=>{input.value='';list.replaceChildren();reveal(it.card);});
        list.append(b);
      });
    };
    input.addEventListener('input',draw);
    input.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';draw();input.blur();}if(e.key==='Enter'){list.querySelector('.search-hit')?.click();}});
    const row=el('div','tool-buttons');
    const nova=el('button','tool-btn','Nova conversa');nova.type='button';nova.addEventListener('click',newConversation);
    const last=el('button','tool-btn','Ir ao último copiado');last.type='button';last.addEventListener('click',goLast);lastButtons.push(last);
    row.append(nova,last);wrap.append(search,row,buildTheme());return wrap;
  }
  /* Tema: Claro, Noturno ou Automático (segue o sistema). Salvo no aparelho. */
  const themeKey='playbook-tema',themeGroups=[];
  const getTheme=()=>{try{const t=localStorage.getItem(themeKey);return t==='light'||t==='dark'?t:'auto';}catch{return 'auto';}};
  function applyTheme(t){
    const root=document.documentElement;if(t==='auto'){delete root.dataset.theme;root.style.colorScheme='';}else{root.dataset.theme=t;root.style.colorScheme=t;}
    document.querySelectorAll('meta[name="theme-color"]').forEach(m=>{const light=(m.media||'').includes('light');m.content=t==='auto'?(light?'#f4f5ef':'#0c0c0a'):(t==='light'?'#f4f5ef':'#0c0c0a');});
    themeGroups.forEach(g=>g.querySelectorAll('button').forEach(b=>{const on=b.dataset.theme===t;b.classList.toggle('active',on);b.setAttribute('aria-checked',on);}));
  }
  function buildTheme(){
    const box=el('div','theme-pick');box.setAttribute('role','radiogroup');box.setAttribute('aria-label','Tema');
    box.append(el('span','theme-label','Tema'));
    const seg=el('div','theme-seg');
    [['light','Claro'],['dark','Noturno'],['auto','Automático']].forEach(([v,label])=>{
      const b=el('button','theme-opt',label);b.type='button';b.dataset.theme=v;b.setAttribute('role','radio');
      b.title=v==='auto'?'Segue o tema do sistema':'Sempre '+label.toLowerCase();
      b.addEventListener('click',()=>{try{v==='auto'?localStorage.removeItem(themeKey):localStorage.setItem(themeKey,v);}catch{}applyTheme(v);});
      seg.append(b);
    });
    box.append(seg);themeGroups.push(box);return box;
  }
  document.querySelector('.topbar')?.append(buildTools('side-tools'));
  document.querySelector('main')?.prepend(buildTools('mobile-tools'));
  updateLast();
  applyTheme(getTheme());

  // ---------- Respostas rápidas: grupos e índice ----------
  {
    const groups=[
      ['Dinheiro',['Lead pergunta quanto precisa ter pra começar','Lead pergunta o preço e quanto precisa investir','Lead tem R$ 2 mil de caixa ou menos','Lead diz que não tem caixa','Lead quer pagar depois, dividir o lucro ou ser sócio','Lead pergunta quanto dá pra ganhar e em quanto tempo']],
      ['Mentoria e call',['Lead não sabe o que é dropshipping','Lead quer saber como funciona a mentoria','Lead pergunta se tem curso','Lead pergunta como funciona a call']],
      ['Confiança e momento',['Lead desconfia, já caiu em golpe ou pede prova de resultado','Lead pergunta quem é o Mendes ou pede credibilidade','Lead diz que não é prioridade agora']],
      ["Operação e números",["Lead pergunta como estruturar Google Ads e Merchant Center em mais de uma loja","Lead pergunta a margem de lucro por venda depois de todos os custos","Lead pergunta o CPA médio e a taxa de conversão esperada","Lead pergunta qual gateway de pagamento usamos","Lead pergunta se garantimos que ele vai aprender a operação e começar a rodar"]],
      ["Fornecedores e logística",["Lead pergunta qual plataforma de fornecedores usamos","Lead pergunta quais empresas fazem a logística das entregas"]],
      ["Mercado europeu",["Lead pergunta em quais países da Europa a operação vende","Lead pergunta que tipos de produto vendemos nesses países"]],
      ["Investimento em tráfego",["Lead pergunta o orçamento diário ideal pra rodar uma campanha"]],
      ["Mentoria",["Lead pergunta como funciona a mentoria na prática"]],
    ];
    const grid=document.querySelector('#panel-rapidas .qr-grid');
    if(grid){
      const qrs=[...grid.querySelectorAll(':scope > .qr')],byLabel=new Map(qrs.map(q=>[q.querySelector('.q').textContent.trim(),q]));
      const used=new Set(),index=el('nav','qr-index');index.setAttribute('aria-label','Índice das respostas');
      const frag=document.createDocumentFragment(),panelR=document.getElementById('panel-rapidas');
      const qrPicker=el('label','route-picker qr-select','Escolha a resposta');const qrSelect=el('select');qrSelect.add(new Option('Todas as respostas',''));qrPicker.append(qrSelect);
      const showAll=el('button','tool-btn qr-all','Ver todas as respostas');showAll.type='button';
      // Mostrar só a resposta escolhida: o índice fica logo acima, sem rolar de volta.
      pickQr=q=>{const label=q?q.querySelector('.q').textContent.trim():'';state.qr=label;save();
        panelR.classList.toggle('qr-single',!!q);qrs.forEach(x=>x.classList.toggle('qr-picked',x===q));
        index.querySelectorAll('.qr-link').forEach(b=>b.classList.toggle('active',b.dataset.qr===label));qrSelect.value=label;showAll.hidden=!q;};
      const openQr=q=>{remember();state.tab='rapidas';render();pickQr(q);toTop();};
      qrSelect.addEventListener('change',()=>{const q=byLabel.get(qrSelect.value);if(q)openQr(q);else{pickQr(null);toTop();}});
      showAll.addEventListener('click',()=>{pickQr(null);toTop();});
      const addGroup=(name,list)=>{
        if(!list.length)return;
        const col=el('div','qr-index-group');col.append(el('div','qr-index-title',name));
        const head=el('h3','qr-group',name),g=el('div','qr-grid');
        const og=document.createElement('optgroup');og.label=name;
        list.forEach(q=>{used.add(q);g.append(q);const label=q.querySelector('.q').textContent.trim();const b=el('button','qr-link',label);b.type='button';b.dataset.qr=label;b.addEventListener('click',()=>openQr(q));col.append(b);og.append(new Option(label,label));});
        index.append(col);qrSelect.append(og);frag.append(head,g);
      };
      groups.forEach(([name,labelsList])=>addGroup(name,labelsList.map(l=>byLabel.get(l)).filter(Boolean)));
      addGroup('Outras',qrs.filter(q=>!used.has(q)));
      qrs.forEach(q=>{const back=el('button','tool-btn qr-back','Escolher outra resposta');back.type='button';back.addEventListener('click',()=>{scrollTo({top:0,behavior:'instant'});(index.offsetParent?index.querySelector('.qr-link.active'):qrSelect)?.focus();});q.append(back);});
      grid.replaceWith(index,qrPicker,showAll,frag);
      pickQr(byLabel.get(state.qr)||null);
      // Menções a uma resposta rápida no "Por quê" viram link.
      document.querySelectorAll('.whybody').forEach(w=>{
        if(!/Resposta Rápida "/.test(w.innerHTML))return;
        w.innerHTML=w.innerHTML.replace(/Resposta Rápida "([^"]+)"/g,(m,label)=>byLabel.has(label)?`Resposta Rápida <button type="button" class="inline-link" data-qr="${escapeHtml(label)}">"${label}"</button>`:m);
      });
      document.addEventListener('click',e=>{const b=e.target.closest('.inline-link');if(b&&byLabel.get(b.dataset.qr))reveal(byLabel.get(b.dataset.qr));});
    }
  }

  // "Por quê" anuncia se está aberto.
  document.querySelectorAll('.whytoggle').forEach(b=>{b.setAttribute('aria-expanded','false');b.addEventListener('click',()=>b.setAttribute('aria-expanded',String(b.classList.contains('open'))));});

  // Atalhos: 1 a 5 trocam de aba, / abre a busca.
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.target.closest('input,select,textarea'))return;
    const n=Number(e.key);if(n>=1&&n<=tabOrder.length){e.preventDefault();window.goTab(tabOrder[n-1]);return;}
    if(e.key==='/'){const inp=[...document.querySelectorAll('.tool-search input')].find(i=>i.offsetParent);if(inp){e.preventDefault();inp.focus();}}
  });

  let scrollTimer;addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(remember,200);},{passive:true});
  addEventListener('pagehide',remember);document.addEventListener('visibilitychange',()=>{if(document.hidden)remember();});
  scenario();
  if(!document.getElementById('panel-'+state.tab))state.tab='abertura';render();restore();
  if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
