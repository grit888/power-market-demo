(function app() {
  'use strict';
  const {days,run}=window.PowerSim;
  const $=s=>document.querySelector(s);
  const main=$('main'), modal=$('dialog');
  const pages={market:'市场总览',reports:'研究报告',library:'材料库',storage:'储能回测',ask:'研究问答'};
  const types=['收盘日报','盘前晨报','七日周报'];
  const paths={
    arrow:'M4 12h16m-6-6 6 6-6 6', date:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',
    curve:'M2 15h5l3-11 4 16 3-10 2 5h3', rise:'M3 18l7-8 4 4 7-9m-7 0h7v7',
    fall:'M3 6l7 8 4-4 7 9m-7 0h7v-7', gap:'M8 21V3M4 7l4-4 4 4m4-4v18m-4-4 4 4 4-4',
    file:'M5 3h10l4 4v14H5zM14 3v6h5M9 12h6m-6 4h6', cell:'M3 6h16v12H3zM22 10v4M12 9l-3 3h4l-3 3',
    sun:'M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 3v4M3 8l2 2m16-2-2 2',
    bars:'M4 20h16M6 16v-4m6 4V4m6 12V8', down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    search:'M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0', prev:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7',
    book:'M3 4h6l3 2 3-2h6v15h-6l-3 2-3-2H3zM12 6v14', play:'M6 4l13 8-13 8z'
  };
  const icon=k=>`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
  const sum=a=>a.reduce((s,x)=>s+x,0);
  const mean=a=>sum(a)/a.length;
  const f=(x,d=2)=>x.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
  const clock=h=>String(h).padStart(2,'0')+':00';
  const md=i=>days[i].date.slice(5).replace('-','/');
  const label=i=>'6 月 '+(i+1)+' 日';
  const short=i=>days[i].date.slice(5);
  const money=x=>f(x/1e4)+' 万元';
  const windowText=hours=>hours.length?clock(hours[0])+'–'+clock(hours.at(-1)+1):'未排程';
  const change=x=>Math.abs(x)<0.005?'持平':`${x>0?'上升':'下降'} ${f(Math.abs(x))}`;
  const calc=prices=>{
    const hi=Math.max(...prices),lo=Math.min(...prices);
    return {avg:mean(prices),hi,lo,gap:hi-lo,peak:prices.indexOf(hi),valley:prices.indexOf(lo)};
  };
  const stats=days.map(d=>calc(d.prices));
  const model=i=>days[i].prices.map((_,h)=>mean(days.slice(i-10,i).map(d=>d.prices[h])));
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link=(key,title)=>`<button class="link" data-page="${key}">${title} ${icon('arrow')}</button>`;
  const source=i=>`<button class="source" data-doc="${i}">${icon('file')} ${md(i)} 分时电价</button>`;
  const defaultConfig={power:100,duration:2,efficiency:.88};
  let config={...defaultConfig},results=run(config);
  let idx=29, page='market', compare='prev', filter=0, topic='', mode='forecast';
  const answers=[];
  const total=key=>sum(results.map(r=>r[key].margin));
  const tab=(a,values,selected)=>`<div class="segments">${values.map(([v,t])=>`<button data-${a}="${v}" aria-pressed="${v==selected}">${t}</button>`).join('')}</div>`;
  const head=(name,action='')=>`<div class="cap"><h2>${name}</h2>${action}</div>`;
  function picker(){
    return `<div class="date"><button data-shift="-1" aria-label="前一天" ${idx===10?'disabled':''}>${icon('prev')}</button>
      <label>${icon('date')}<select aria-label="研究日期" id="date">${days.map((d,i)=>i>=10?`<option value="${i}" ${i===idx?'selected':''}>${d.date}</option>`:'').reverse().join('')}</select></label>
      <button data-shift="1" aria-label="后一天" ${idx===29?'disabled':''}>${icon('next')}</button></div>`;
  }
  function spark(key){
    const a=stats.slice(idx-9,idx+1).map(s=>s[key]),low=Math.min(...a),span=Math.max(...a)-low||1;
    const line=a.map((n,i)=>`${i*10},${32-(n-low)*27/span}`).join(' ');
    return `<svg viewBox="0 0 90 40" class="spark" aria-hidden="true"><defs><linearGradient id="${key}" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
      <polygon points="0,40 ${line} 90,40" fill="url(#${key})"/><polyline points="${line}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  }
  function metrics(){
    const s=stats[idx];
    return `<div class="metrics">${[['avg','日均电价','curve'],['hi','最高电价','rise'],['lo','最低电价','fall'],['gap','峰谷价差','gap']].map(([k,t,ic],j)=>{
      const diff=s[k]-stats[idx-1][k];
      const note=j===1?clock(s.peak)+' 达峰':j===2?clock(s.valley)+' 触底':`较昨日 <span class="${diff<0?'mint':'orange'}">${diff>0?'+':''}${f(diff)}</span>`;
      return `<section class="card metric color${j}"><div class="caption">${icon(ic)} ${t}</div><strong>${f(s[k])}</strong><small>${note}</small>${spark(k)}</section>`;
    }).join('')}</div>`;
  }
  function chart(){
    const a=days[idx].prices,b=compare==='prev'?days[idx-1].prices:model(idx);
    const ref=compare==='prev'?'前一日':'滚动预测';
    const top=Math.ceil((Math.max(...a,...b)+45)/200)*200;
    const W=Math.max(270,Math.round($('#chart').clientWidth)),H=W<490?218:245;
    const x=h=>32+h*(W-48)/23, y=p=>H-28-p*(H-48)/top;
    const points=arr=>arr.map((v,i)=>[x(i),y(v)].join(',')).join(' ');
    const tick=W<450?[0,6,12,18,23]:[0,3,6,9,12,15,18,21,23];
    const s=stats[idx];
    $('#chart').innerHTML=`<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label(idx)}分时电价，最高 ${f(s.hi)}，最低 ${f(s.lo)}。可从分时明细查看全部数据。">
      <defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#44dfc4" stop-opacity=".32"/><stop offset="1" stop-color="#44dfc4" stop-opacity=".01"/></linearGradient></defs>
      ${Array.from({length:5},(_,i)=>`<path d="M32 ${y(i*top/4)}H${W-16}" stroke="#2a3a4e" stroke-dasharray="3 4"/><text x="0" y="${y(i*top/4)+4}">${i*top/4}</text>`).join('')}
      ${tick.map(h=>`<text x="${x(h)}" y="${H-4}" text-anchor="${h===23?'end':h===0?'start':'middle'}">${clock(h)}</text>`).join('')}
      <polygon points="${x(0)},${y(0)} ${points(a)} ${x(23)},${y(0)}" fill="url(#wash)"/>
      <polyline points="${points(b)}" class="other"/><polyline points="${points(a)}" class="line"/>
      ${[s.peak,s.valley].map(h=>`<circle cx="${x(h)}" cy="${y(a[h])}" r="4" fill="#0c232d" stroke="#50e4c8" stroke-width="2"/><text x="${Math.max(56,Math.min(W-38,x(h)))}" y="${y(a[h])+(h===s.peak?-12:20)}" class="point" text-anchor="middle">${f(a[h])}</text>`).join('')}
      <g id="focus" visibility="hidden"><path d="M0 16V${y(0)}" stroke="#aac7ce" stroke-dasharray="3 3"/><circle r="5" fill="#58f2d4" stroke="#102637" stroke-width="2"/></g>
      </svg><div id="tip" hidden></div>`;
    const el=$('#chart');
    el.onpointermove=el.onpointerdown=e=>{
      const h=Math.min(23,Math.max(0,Math.round((e.clientX-el.getBoundingClientRect().left-32)*23/(W-48))));
      const tip=$('#tip');
      tip.hidden=false;tip.style.left=Math.min(W-150,Math.max(0,x(h)+(h<12?10:-157)))+'px';
      tip.innerHTML=`<b>${clock(h)}</b><br>当日 <b class="mint">${f(a[h])}</b><br>${ref} ${f(b[h])}`;
      $('#focus').setAttribute('transform',`translate(${x(h)} 0)`);
      $('#focus').setAttribute('visibility','visible');$('#focus circle').setAttribute('cy',y(a[h]));
    };
    el.onpointerleave=()=>{$('#tip').hidden=true;$('#focus').setAttribute('visibility','hidden');};
  }
  function panorama(){
    function tower(x,y,scale){
      return `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#7bd9e3" stroke-width="1.1" fill="#15394a">
        <path d="M-20 120 -5 57 -3 10 0 0 3 10 5 57 20 120ZM-20 120 12 89 -7 67 5 56 -4 37 4 18M20 120 -12 89 7 67 -5 56 4 37 -4 18" fill="none"/>
        ${[18,37,56].map((h,n)=>{const w=20+5*n;return `<path d="M${-w} ${h}l${w} -8 ${w} 8ZM${-w} ${h}v5M${w} ${h}v5"/>`;}).join('')}
      </g>`;
    }
    return `<svg class="scenery" aria-hidden="true" viewBox="0 0 400 146" preserveAspectRatio="xMaxYMax slice">
      <defs><linearGradient id="sky" x1="0" y1="0" x2=".97" y2=".35"><stop stop-color="#142d42"/><stop offset="1" stop-color="#1d5866"/></linearGradient><radialGradient id="glow">
      <stop stop-color="#80f8d5" stop-opacity=".44"/><stop offset="1" stop-color="#80f8d5" stop-opacity="0"/></radialGradient></defs>
      <path d="M0 0H400V146H0Z" fill="url(#sky)"/><circle cx="294" cy="89" r="86" fill="url(#glow)"/><circle cx="294" cy="89" r="26" fill="#b6fce2" opacity=".81"/>
      <path fill="#286772" d="M0 138 115 88 150 105 214 84 241 99 263 94 289 104 350 80 372 86 400 70V146H0Z"/>
      <path fill="#205263" d="M0 117 80 99 150 113 202 91 278 118 326 102 359 109 400 96V146H0Z"/>
      <g fill="none" stroke="#96dee3" stroke-width=".75" opacity=".76">${[0,1,2].map(n=>`<path d="M138 ${91+n*6} Q194 ${138+n*4} 228 ${83+n*10} Q288 ${125+n*8} ${321-n*5} ${32+n*19}Q370 ${61+n*18} 420 ${41+n*19} M${361+n*5} ${32+n*19} Q390 ${55+n*16} 423 ${54+n*16}"/>`).join('')}</g>
      ${tower(341,9,1)}${tower(238,71,.52)}${tower(144,84,.31)}
      <path fill="#123646" d="M0 118 88 109 150 123 181 114 252 132 306 127 342 121 400 111V146H0Z"/>
      <path fill="#101e2e" d="M0 110Q85 113 141 126T274 138Q321 136 400 122V146H0Z"/></svg>`;
  }
  function reportRow(j){
    return `<button class="row" data-report="${j}"><span class="square color${[0,1,3][j]}">${icon(['file','sun','bars'][j])}</span>
      <span><b>${['电力市场收盘日报','日前价格晨报','电力市场七日回顾'][j]}</b><small>${['分时价格与储能复盘','根据前十日价格预测',idx<13?'最近七日价格统计':'前后两周均价对照'][j]}</small></span>
      <span class="when">${j===2?md(idx-6)+' – ':''}${md(idx)}</span>${icon('next')}</button>`;
  }
  function comparison(){
    const forecast=total('forecast'), perfect=total('perfect');
    return `<div class="scenario"><span>${config.power} MW · ${config.duration} h · 效率 ${f(config.efficiency*100,0)}%</span> <span>6 月 11–30 日</span></div>
      ${[['滚动预测',forecast],['完美预见上限',perfect]].map(([t,v],j)=>`<div class="barline">${t}<b>${money(v)}</b></div><div class="track"><div class="bar b${j}" style="width:${Math.max(0,v/perfect*100)}%"></div></div>`).join('')}
      <p class="capture">毛收益捕获率 <b>${f(forecast/perfect*100)}%</b> · 未计折旧、税费等成本</p>`;
  }
  function market(){
    const s=stats[idx], diff=s.gap-stats[idx-1].gap;
    return `${metrics()}<div class="grid">
      <section class="card graph">${head('日前电价走势',tab('compare',[['prev','对比昨日'],['model','对比预测']],compare))}
      <div class="legend"><span>当日</span><span>${compare==='prev'?'前一日':'滚动预测'}</span><button class="link" data-doc="${idx}">分时明细 ${icon('arrow')}</button></div>
      <div id="chart"></div></section>
      <section class="card lead"><div class="cover">${panorama()}<div><span>收盘日报 &nbsp; / &nbsp; ${md(idx)}</span>
      <h2>峰谷价差${diff>0?'扩大':'收窄'}<br><b>${f(Math.abs(diff))}</b> 元/MWh</h2></div></div>
      <div class="insight"><p>${clock(s.valley)} 出现全天最低价，${clock(s.peak)} 达到峰值。日均价较前一日${change(s.avg-stats[idx-1].avg)} 元/MWh。</p>
      <button class="primary" data-report="0">阅读完整日报 ${icon('arrow')}</button></div></section>
      <section class="card">${head('研究报告',link('reports','全部报告'))}${types.map((_,j)=>reportRow(j)).join('')}</section>
      <section class="card">${head('储能策略对比',link('storage','调整参数'))}${comparison()}</section>
    </div>`;
  }
  function open(title,html){
    $('#dialog-title').textContent=title;$('#dialog-body').innerHTML=html;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  const method=`<p>每天空仓开始，至多完成一次先充后放的循环。整点开始连续充电，最后一小时按所需电量折算。放电连续且满功率，日终清空，不跨日。</p>
    <p>以可放电量为容量。购电量等于放电量除以往返效率。毛收益为售电收入减购电成本，不含折旧、税费、交易费用或其他收入。</p>
    <p>滚动预测仅使用前 10 天同一小时的算术平均价排程，按当日合成价结算。预测不盈利时不交易，实际亏损照计。完美预见提前知道当天所有价格，仅代表同一组约束下的上限。</p>`;
  function report(j){
    const s=stats[idx], prev=stats[idx-1], row=results[idx-10], est=calc(model(idx));
    const a=stats.slice(idx-6,idx+1), b=stats.slice(Math.max(0,idx-13),idx-6);
    const full=b.length===7;
    const weekly=arr=>mean(arr.map(v=>v.avg));
    const widest=idx-6+a.findIndex(v=>v.gap===Math.max(...a.map(x=>x.gap)));
    const details=[
      `日均价 ${f(s.avg)} 元/MWh，较前一日${change(s.avg-prev.avg)} 元/MWh。峰谷价差为 ${f(s.gap)} 元/MWh。`,
      `按此前 10 天的同小时电价估算，预计日均价为 ${f(est.avg)} 元/MWh，峰值出现在 ${clock(est.peak)}，低谷出现在 ${clock(est.valley)}。`,
      `${label(idx-6)}至${label(idx)}的日均价均值为 ${f(weekly(a))} 元/MWh。`+(full?`较前七天${change(weekly(a)-weekly(b))} 元/MWh。`:'前期样本不足七天，暂不计算周环比。')
    ];
    const detail=[
      `${clock(s.valley)} 价格最低，为 ${f(s.lo)} 元/MWh。${clock(s.peak)} 价格最高，为 ${f(s.hi)} 元/MWh。${s.valley>s.peak?'峰值早于谷值，当天无法先在最低点购电再于最高点放电。':'两个时点之间相隔 '+(s.peak-s.valley)+' 小时。'}`,
      `预测峰谷价差为 ${f(est.gap)} 元/MWh。按当前参数，计划充电时段为 ${windowText(row.forecast.charge)}，放电时段为 ${windowText(row.forecast.discharge)}。`,
      (full?`本期有 ${a.filter(v=>v.avg>weekly(b)).length} 天日均价高于前七天均值。`:'')+`${label(widest)}的价差最大，为 ${f(stats[widest].gap)} 元/MWh。`
    ];
    const close=[
      `按下方参数，滚动预测策略当日毛收益为 ${f(row.forecast.margin)} 元，完美预见上限为 ${f(row.perfect.margin)} 元。两个单点之间的价差没有计入连续充放电和往返损耗。`,
      `晨报只使用 ${label(idx-10)}至${label(idx-1)}的模拟数据。高价时段若发生偏移，即使日均价接近预测值，也会改变实际售电均价。`,
      `本期日均峰谷价差为 ${f(mean(a.map(x=>x.gap)))} 元/MWh。`+(full?`比较期为 ${label(idx-13)}至${label(idx-7)}。`:'')+'电价序列只能用来描述价格变化，无法单独解释供需原因。'
    ];
    const start=[idx-1,idx-10,idx-(full?13:6)][j],end=j===1?idx-1:idx;
    open(types[j]+' · '+days[idx].date,`<article><span class="over">示例市场 · 规则生成</span><h3>${details[j]}</h3>
      <h4>${['分时观察','模拟排程','样本对照'][j]}</h4><p>${detail[j]}</p>
      <h4>${['储能复盘','预测边界','解读边界'][j]}</h4><p>${close[j]}</p>
      ${j!==2?`<p class="quiet">${config.power} MW · ${config.duration} h · 往返效率 ${f(config.efficiency*100,0)}% · 未扣折旧及税费</p>`:''}
      <h4>核对材料</h4><div class="sources">${Array.from({length:end-start+1},(_,i)=>source(end-i)).join('')}</div>
      <div class="actions">${link('storage','查看储能回测')}${link('ask','研究问答')}</div></article>`);
  }
  function doc(i){
    open(`${days[i].date} 分时电价`,`<p>合成日前电价 · 24 个小时起点 · 单位为元/MWh</p>
      <div class="hours">${days[i].prices.map((p,h)=>`<div>${clock(h)} <b class="${p===stats[i].hi?'orange':p===stats[i].lo?'mint':''}">${f(p)}</b></div>`).join('')}</div>
      <div class="actions"><button class="link" data-action="csv" data-day="${i}">${icon('down')} 导出当天 CSV</button>
      ${i>=10?`<button class="link" data-for="${i}">查看当天日报 ${icon('arrow')}</button>`:'<span>预测预热期</span>'}</div>`);
  }
  function csv(i){
    const d=i===undefined?days:[days[Number(i)]];
    const text=['date,hour,synthetic_price_cny_per_mwh',...d.flatMap(({date,prices})=>prices.map((p,h)=>`${date},${clock(h)},${p.toFixed(2)}`))].join('\r\n');
    const file=document.createElement('a');file.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
    file.download='synthetic-power-'+(d.length===1?d[0].date:'2026-06')+'.csv';file.click();setTimeout(()=>URL.revokeObjectURL(file.href),1000);
  }
  function reports(){
    return `<section class="card">${head(label(idx)+' · 研究档案',tab('filter',[[0,'全部'],[1,'日报'],[2,'晨报'],[3,'周报']],filter))}
      ${types.map((_,j)=>!filter||filter===j+1?reportRow(j):'').join('')}
      <p class="quiet">切换右上角的日期可查阅其他报告。晨报采用前十日的价格，周报比较连续两个七天区间。</p></section>`;
  }
  const docList=()=>days.map((d,i)=>[d,i]).reverse().filter(([d,i])=>[d.date,short(i),md(i),label(i).replaceAll(' ',''),'示例市场 日前电价 分时电价 '+(i<10?'预热':'结算')].join(' ').includes(topic.trim()))
    .map(([d,i])=>`<button class="row" data-doc="${i}"><span class="square color0">${icon('file')}</span>
      <span><b>${d.date} · 分时电价</b><small>${i<10?'预热期':'结算期'} · 24 个小时价</small></span><span class="when">均价 ${f(stats[i].avg)}</span>${icon('next')}</button>`).join('')||'<p>没有匹配的材料。可搜索日期、预热或结算。</p>';
  function library(){
    return `<section class="card"><div class="search"><label>${icon('search')}<input id="search" aria-label="检索材料" type="search" value="${esc(topic)}" placeholder="搜索日期或阶段，例如 06-28、预热"></label><button class="soft" data-action="csv">${icon('down')} 导出 30 天 CSV</button></div>
      <div id="list">${docList()}</div></section>`;
  }
  function detailRow(i){
    const row=results[i-10],a=row.forecast,b=row.perfect;
    const bill=(title,r)=>`<h4>${title} · ${f(r.margin)} 元</h4><p>充电 ${windowText(r.charge)}，加权买价 ${f(r.buy)} 元/MWh。<br>放电 ${windowText(r.discharge)}，均价 ${f(r.sell)} 元/MWh。</p>`;
    open(label(i)+' · 调度复盘',`<article><span class="over">${config.power} MW · ${config.duration} h · 效率 ${f(config.efficiency*100,0)}%</span>
      <h3>滚动预测比上限少 ${f(b.margin-a.margin)} 元</h3>${bill('滚动预测',a)}${bill('完美预见上限',b)}
      <p>每次循环放电 ${f(config.power*config.duration)} MWh，需购电 ${f(config.power*config.duration/config.efficiency)} MWh。最后一个充电小时按剩余电量折算。展示值四舍五入，结算使用未舍入值。</p>${source(i)}</article>`);
  }
  function ledger(){
    return `<div class="scroll"><table><thead><tr><th>日期</th><th>充电时段</th><th>放电时段</th><th>买价 / 卖价</th><th>毛收益（元）</th><th>操作</th></tr></thead>
      <tbody>${results.slice().reverse().map((r,j)=>{
        const a=r[mode];return `<tr><td>${md(29-j)}</td><td>${windowText(a.charge)}</td><td>${windowText(a.discharge)}</td><td>${f(a.buy)} / ${f(a.sell)}</td><td class="mint">${f(a.margin)}</td><td><button class="link" data-detail="${29-j}">复盘</button></td></tr>`;
      }).join('')}</tbody></table></div>`;
  }
  function storage(){
    const gap=results.map(r=>r.perfect.margin-r.forecast.margin),worst=gap.indexOf(Math.max(...gap))+10;
    return `<div class="grid equal"><section class="card">${head('电站参数','<button class="link" data-action="reset">恢复默认</button>')}
      <form id="simulation"><div class="inputs">
      <label>功率 (MW)<input type="number" name="power" value="${config.power}" required min="1" max="500"></label>
      <label>时长 (h)<select name="duration">${[1,2,3,4].map(n=>`<option ${config.duration===n?'selected':''}>${n}</option>`).join('')}</select></label>
      <label>往返效率 (%)<input type="number" name="efficiency" value="${Math.round(config.efficiency*100)}" required min="70" max="100"></label></div>
      <div class="actions"><button type="submit" class="primary">${icon('play')} 运行回测</button><button class="link" data-action="method" type="button">计算方法</button></div></form>
      <p class="quiet" role="status" id="sim-status">6 月 1–10 日预热，后 20 天逐日结算。每天至多一轮充放电。</p></section>
      <section class="card">${head('20 天累计毛收益')}${comparison()}</section></div>
      <section class="card below">${head('逐日结算',tab('mode',[['forecast','滚动预测'],['perfect','完美预见']],mode))}
      <div class="actions note"><button class="link" data-detail="${worst}">${label(worst)}与上限相差最多，查看复盘 ${icon('arrow')}</button><small>买卖价单位为元/MWh</small></div>
      <div id="ledger">${ledger()}</div></section>`;
  }
  const prompts=['当天峰谷价差是多少？','预测和上限差多少？','如何计算储能毛收益？'];
  function answer(q){
    const s=stats[idx], r=results[idx-10];
    if(/真实|政策|原因|股|明天|地区|省|广东|山东|其他|周|月|昨天|昨日|[0-9]/.test(q))return '当前只支持所选日的模拟电价、预测差额和回测方法。可切换顶部日期，或点击示例问题。';
    if(/计算|方法|效率|公式|怎么|原理/.test(q))return `每天按“售电收入减购电成本”计算毛收益。当前每轮放电 ${f(config.power*config.duration)} MWh，购电 ${f(config.power*config.duration/config.efficiency)} MWh。${link('storage','查看回测')}`;
    if(/预测|上限|回测|收益|策略|储能/.test(q))return `滚动预测毛收益 ${f(r.forecast.margin)} 元，完美预见上限 ${f(r.perfect.margin)} 元，差额 ${f(r.perfect.margin-r.forecast.margin)} 元。<button class="source" data-detail="${idx}">查看调度复盘</button>`;
    if(/电价|价格|价差|峰|谷|最高价|最低价|均价/.test(q))return `日均价 ${f(s.avg)} 元/MWh，${clock(s.peak)} 最高 ${f(s.hi)}，${clock(s.valley)} 最低 ${f(s.lo)}，峰谷价差 ${f(s.gap)} 元/MWh。${source(idx)}`;
    return '样本中没有能回答这个问题的材料。请试试上面的示例问题。';
  }
  function ask(){
    return `<section class="card chat">${head('查询所选日的样本')}<p class="quiet">本地规则问答 · 只查询合成电价和回测结果，无模型调用。输入内容仅保留在当前页面。</p>
      <div class="sources">${prompts.map((q,i)=>`<button class="soft" data-ask="${i}">${q}</button>`).join('')}</div>
      <div id="answers" aria-live="polite">${answers.join('')}</div>
      <form id="ask"><input type="text" aria-label="输入研究问题" placeholder="例如，今天的最高价是多少？" required maxlength="150" autocomplete="off"><button class="primary">查询 ${icon('arrow')}</button></form></section>`;
  }
  function reply(q){
    if(!q.trim())return;
    answers.push(`<div class="qa"><small>${days[idx].date} · ${config.power} MW / ${config.duration} h / ${Math.round(config.efficiency*100)}%</small><h4>${esc(q)}</h4><div>${answer(q)}</div></div>`);
    if(answers.length>5)answers.shift();
    $('#answers').innerHTML=answers.join('');$('#ask input').value='';$('#ask').scrollIntoView({block:'nearest'});
  }
  const views={market,reports,library,storage,ask};
  const notes={market:'示例市场 · 日前电价（元/MWh）',reports:'合成材料 · 按日查阅',library:'2026 年 6 月 · 720 个小时价',storage:'单日循环 · 合成样本',ask:'合成材料 · 本地查询'};
  function render(){
    document.title=pages[page]+' · 电力市场研究 Agent';
    $('nav').innerHTML=Object.entries(pages).map(([k,t])=>`<button data-page="${k}" ${k===page?'aria-current="page"':''}>${t}</button>`).join('');
    main.innerHTML=`<div class="title"><div><h1>${pages[page]}</h1><span>${notes[page]}</span></div>${['market','reports','ask'].includes(page)?picker():''}</div>${views[page]()}`;
    if(page==='market') chart();
  }
  function route(){
    if(modal.open)modal.close();
    const hash=location.hash.slice(1);
    page=Object.hasOwn(pages,hash)?hash:'market';
    render();window.scrollTo(0,0);
  }
  function go(k){
    if(location.hash==='#'+k)route();else location.hash=k;
  }
  document.addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    const d=btn.dataset;
    if(d.page){if(d.page==='reports')filter=0;go(d.page);}
    if(d.shift){idx=Math.max(10,Math.min(29,idx+Number(d.shift)));render();}
    if(d.compare){compare=d.compare;render();}
    if(d.filter){filter=Number(d.filter);render();}
    if(d.mode){mode=d.mode;render();}
    if(d.doc)doc(Number(d.doc));
    if(d.report)report(Number(d.report));
    if(d.detail)detailRow(Number(d.detail));
    if(d.for){idx=Number(d.for);render();report(0);}
    if(d.ask)reply(prompts[Number(d.ask)]);
    switch(d.action){
      case 'reset': config={...defaultConfig};results=run(config);answers.length=0;mode='forecast';render();break;
      case 'csv': csv(d.day);break;
      case 'close': modal.close();break;
      case 'about': open('演示说明',`<article><h4>从一份日报开始</h4><p>选择 6 月 11–30 日中的一天，切换对比曲线。点击日报下方的分时电价，可逐小时核对并导出 CSV。</p><h4>比较两种储能排程</h4><p>修改功率、时长或效率后运行回测。回测始终比较同样的 20 天，日报和问答采用最近一次运行的参数。</p><h4>数据边界</h4><p>全部 720 个价格点由固定算法合成，无真实地区或企业对应关系。问答通过浏览器本地规则计算，不连接外部模型。样本收益仅用于演示计算方法。</p></article>`);break;
      case 'method': open('计算方法',`<article>${method}</article>`);break;
    }
  });
  document.addEventListener('input',e=>{if(e.target.id==='search'){topic=e.target.value;$('#list').innerHTML=docList();}});
  document.addEventListener('change',e=>{if(e.target.id==='date'){idx=Number(e.target.value);render();}});
  document.addEventListener('submit',e=>{
    e.preventDefault();
    if(e.target.id==='ask')reply($('#ask input').value.trim());
    if(e.target.id==='simulation'){
      const {power,duration,efficiency}=Object.fromEntries(new FormData(e.target));
      config={power:+power,duration:+duration,efficiency:+efficiency/100};
      results=run(config);answers.length=0;render();
      $('#sim-status').textContent=`已完成 20 天回测，滚动预测毛收益为 ${money(total('forecast'))}。`;
    }
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('resize',()=>{if(page==='market')chart();});
  route();
})();
