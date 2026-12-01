'use strict';

const {companies, models, sources, prices, channels, mapLinks} = chinaResearch;
const el = id => document.getElementById(id);
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
};
function link(text, href, external = false) {
  const a = node('a', text);
  a.href = href;
  if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  return a;
}
function references(ids) {
  const list = node('ul');
  for (const id of ids) {
    const source = sources[id];
    const item = node('li');
    item.append(link(id + ' · ' + source.publisher + ' — ' + source.title, source.url, true));
    list.append(item);
  }
  return list;
}
function facts(pairs) {
  const list = node('dl');
  for (const [label, value] of pairs) {
    if (value) list.append(node('dt',label),node('dd',value));
  }
  return list;
}
const companyText = id => [companies[id].ko, companies[id].en, companies[id].zh, companies[id].place].join(' ');
const modelPrices = new Map();
for (const p of prices) {
  if (!modelPrices.has(p.model)) modelPrices.set(p.model, []);
  modelPrices.get(p.model).push(p);
}
const mapByModel = new Map();
for (const [mapId, ids] of Object.entries(mapLinks)) {
  for (const id of ids) mapByModel.set(id, mapId);
}
const number = new Intl.NumberFormat('ko-KR',{maximumFractionDigits:3});
function priceDescription(price) {
  return [price.currency + ' ' + number.format(price.amount), price.region, price.type, price.date].filter(Boolean).join(' · ');
}
function modelBody(id, model) {
  const body = node('div',null,'body');
  const company = companies[model.company];
  body.append(facts([
    ['기업·기관', [company.ko,company.en,company.zh].join(' · ')],
    ['본거지',company.place], ['사건 기준일', model.date], ['공개 기록',model.event],
    ['원장 단계 표기',model.stage], ['사양',model.spec], ['손 구성',model.hand],
    ['가격 공개 상태',model.priceStatus]
  ]));
  const observed = modelPrices.get(id) || [];
  if (observed.length) {
    const priceBlock = node('section',null,'prices');
    priceBlock.append(node('h3','가격 관측 ' + observed.length + '건'));
    const list = node('ul');
    for (const p of observed) {
      const item = node('li',priceDescription(p));
      if (p.config) item.append(node('small',' · ' + p.config));
      list.append(item);
    }
    priceBlock.append(list);
    body.append(priceBlock);
  }
  body.append(node('h3','연결 출처'), references(model.refs));
  const nav = node('nav');
  nav.append(link('이 기업의 전체 구성', '?company=' + model.company));
  if (mapByModel.has(id)) nav.append(link('세계 지도에서 제품 보기','../index.html#' + mapByModel.get(id)));
  nav.append(link('이 구성의 고정 링크','#' + id));
  body.append(nav);
  return body;
}
function modelCard(row) {
  const {id, model} = row;
  const card = node('details',null,'card');
  card.id = id;
  const summary = node('summary');
  summary.append(node('span',id,'id'), node('span',model.name,'model-name'));
  if (modelPrices.has(id)) summary.append(node('span','가격 관측 ' + modelPrices.get(id).length,'prices-chip'));
  summary.append(node('p',[companies[model.company].ko,model.form,model.date].filter(Boolean).join(' · '),'meta'));
  card.append(summary);
  function fill() { if (card.open && card.children.length === 1) card.append(modelBody(id, model)); }
  card.addEventListener('toggle', fill);
  if (location.hash.slice(1) === id) { card.open = true; fill(); }
  return card;
}
function priceCard(row) {
  const p = row.data;
  const card = node('article',null,'card');
  card.append(link(models[p.model].name,'#' + p.model),node('p',priceDescription(p)),
    node('p',[companies[models[p.model].company].ko,p.config].filter(Boolean).join(' · '),'source-meta'));
  const details = node('details');
  details.append(node('summary','가격 근거 ' + p.refs.length + '개'),references(p.refs));
  card.append(details);
  return card;
}
function channelCard(row) {
  const d = row.data;
  const card = node('article',null,'card');
  card.append(node('b',d.company + ' · ' + d.name),node('p', d.market + ' · ' + d.channel),
    node('p',d.event),node('p',[d.date,d.terms].filter(Boolean).join(' · '),'source-meta'),
    link('유통 근거 보기 · ' + d.refs.join(', '),d.url,true));
  return card;
}
function sourceCard(row) {
  const s = row.data;
  const card = node('article',null,'card');
  card.append(node('span',row.id,'id'),link(s.title,s.url,true),
    node('p',[s.publisher,s.date,new URL(s.url).hostname].filter(Boolean).join(' · '),'source-meta'));
  return card;
}
const normalize = item => String(item ?? '').normalize('NFKC').toLowerCase();
const indexText = parts => normalize(parts.flat().join(' '));
const dataset = {
  models: Object.entries(models).map(([id,m])=>({id,model:m,company:m.company,
    search:indexText([id,m.company,companyText(m.company),m.name,m.form,m.spec,m.stage,m.date,m.event,m.hand,m.priceStatus,m.refs])})),
  prices: prices.map(p=>({data:p,company:models[p.model].company,
    search:indexText([p.model,models[p.model].name,companyText(models[p.model].company),p.currency,p.amount,p.region,p.type,p.config,p.refs,p.date])})),
  channels: channels.map(d=>({data:d,search:indexText(Object.values(d))})),
  sources: Object.entries(sources).map(([id,s])=>({id,data:s,search:indexText([id,...Object.values(s)])}))
};
const renderCard = {models:modelCard,prices:priceCard,channels:channelCard,sources:sourceCard};
const scope = {
  models:'이족·휠형·고정 상체와 교육·연구용 구성이 함께 수록되어 있습니다. 항목을 열면 사양과 근거를 볼 수 있습니다.',
  prices:'74개 구성에서 확인한 금액 106건입니다. 같은 모델에도 예약가, 유통가, 낙찰가, 가격 구간 상·하한이 별도 기록으로 남아 있습니다.',
  channels:'한국·미국 등에서 확인한 전시·판매·유통 사례입니다. 행사 출품과 실제 판매·인도를 각 기록의 사건으로 구분했습니다.',
  sources:'제조사 자료, 정부 공고, 조달 문서, 언론 보도와 유통 페이지를 포함합니다. 출처 링크는 새 창에서 열립니다.'
};
const limit = 20;
let view = 'models', page = 0, current = [];
for (const [id,c] of Object.entries(companies).sort(([,a],[,b])=>a.ko.localeCompare(b.ko,'ko'))) {
  el('company').add(new Option(c.ko + ' · ' + c.en,id));
}
function showPage(moveFocus = false) {
  const pages = Math.max(1,Math.ceil(current.length / limit));
  page = Math.min(Math.max(0,page),pages - 1);
  const start = page * limit;
  const end = Math.min(start + limit,current.length);
  el('count').textContent = '검색 결과 ' + current.length + '건';
  el('range').textContent = current.length ? (start + 1) + '–' + end + '번째' : '';
  el('page').textContent = (page + 1) + ' / ' + pages;
  el('prev').disabled = page === 0;
  el('next').disabled = page === pages - 1;
  const cards = current.slice(start,end).map(renderCard[view]);
  el('results').replaceChildren(...(cards.length ? cards : [node('p','검색 결과가 없습니다.','none')]));
  if (moveFocus) {
    el('count').setAttribute('tabindex','-1');
    el('count').focus({preventScroll:true});
    el('count').scrollIntoView({block:'start'});
  }
}
function refresh() {
  const terms = normalize(el('query').value.trim()).split(/\s+/).filter(Boolean);
  const hasCompany = view === 'models' || view === 'prices';
  el('company-field').hidden = !hasCompany;
  const company = hasCompany ? el('company').value : '';
  current = dataset[view].filter(r=>(!company || r.company === company) && terms.every(t=>r.search.includes(t)));
  el('scope').textContent = scope[view];
  for (const button of document.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  page = 0;
  showPage();
}
function clearHash() {
  if (location.hash) history.replaceState(null,'',location.pathname + location.search);
}
function updateURL() {
  const query = new URLSearchParams();
  if (view !== 'models') query.set('view',view);
  if (!el('company-field').hidden && el('company').value) query.set('company',el('company').value);
  if (el('query').value.trim()) query.set('q',el('query').value.trim());
  const params = query.toString();
  history.replaceState(null,'',location.pathname + (params ? '?' + params : ''));
}
function readLocation() {
  const query = new URLSearchParams(location.search);
  const ref = location.hash.slice(1);
  const selectedModel = Object.hasOwn(models,ref);
  const requestedView = query.get('view');
  view = selectedModel || !Object.hasOwn(dataset,requestedView) ? 'models' : requestedView;
  const company = query.get('company');
  el('company').value = !selectedModel && Object.hasOwn(companies,company) ? company : '';
  el('query').value = selectedModel ? '' : query.get('q') || '';
  refresh();
  if (selectedModel) {
    page = Math.floor(current.findIndex(r=>r.id === ref) / limit);
    showPage();
    requestAnimationFrame(()=>el(ref)?.scrollIntoView({block:'start'}));
  }
}
for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click',()=>{
    clearHash();view=button.dataset.view;
    el('query').value=''; el('company').value='';refresh();updateURL();
  });
}
for (const [id,event] of [['company','change'],['query','input']]) {
  el(id).addEventListener(event,()=>{clearHash();refresh();updateURL();});
}
el('clear').addEventListener('click',()=>{clearHash();el('query').value='';el('company').value='';refresh();updateURL();el('query').focus();});
el('next').addEventListener('click',()=>{page++;showPage(true);});
el('prev').addEventListener('click',()=>{page--;showPage(true);});
window.addEventListener('hashchange', readLocation);
window.addEventListener('popstate', readLocation);
readLocation();
