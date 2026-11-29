// Broadcast scorebugs: each network's bug is built from its own HTML, filled with the live game.
// The engine calls SBBugs.render(view) on every update when the chosen style is one of these.
window.SBBugs = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  // "1ST & 10" → 1<small>ST</small> & 10 (letters right after a number get small caps, like on TV)
  const sc = t => esc(t).replace(/(\d)(ST|ND|RD|TH)\b/gi, (m, d, s) => `${d}<small>${s.toUpperCase()}</small>`);
  const fx = t => (t.fx || t.ppTxt) ? `<div class="fx">${t.ppTxt ? `<b class="ppc">${esc(t.ppTxt)}</b>` : ''}${esc(t.fx).replace('BONUS', '<b class="bonus">BONUS</b>')}</div>` : '';
  const tos = (n, max = 3, cls = 'to') => n == null ? '' : `<div class="${cls}">${Array.from({ length: max }, (_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</div>`;
  const img = (src, cls = 'lg') => `<img class="${cls}" src="${esc(src)}" alt="" onerror="this.style.visibility='hidden'">`;
  const tm = (t, side, inner) => `<div class="tm ${side}${t.ball ? ' hb' : ''}" style="--c:${t.color};--ink:${t.ink};--c2:${t.color2}">${inner}</div>`;
  const rank = t => t.rank ? `<sup class="rk">${t.rank}</sup>` : '';
  const sco = (t, k) => `<div class="sc${t.bump ? ' bump' : ''}${String(t.score).length >= 3 ? ' wide' : ''}" data-k="${k}">${esc(t.score)}</div>`;

  const B = {
    cbs: v => `<div class="bug b-cbs">
      ${tm(v.a, 'a', `${img(v.a.logo)}<div class="col">${sco(v.a, 'a')}<div class="tofx">${tos(v.a.to, v.a.toMax)}${fx(v.a)}</div></div>`)}
      <div class="mid${v.dd ? '' : ' nodd'}"><div class="bdd">${sc(v.dd)}</div><div class="row"><span class="pd">${sc(v.period)}</span>${v.clock ? `<i class="sep"></i><span class="ck">${esc(v.clock)}</span>` : ''}</div></div>
      ${tm(v.h, 'h', `<div class="col">${sco(v.h, 'h')}<div class="tofx">${tos(v.h.to, v.h.toMax)}${fx(v.h)}</div></div>${img(v.h.logo)}`)}
    </div>`,

    fox: v => `<div class="bug b-fox">
      ${v.dd ? `<div class="bdd">${sc(v.dd)}</div>` : ''}
      ${img(v.a.logo, 'lg la')}<div class="sc-wrap sca">${sco(v.a, 'a')}<div class="tofx">${tos(v.a.to, v.a.toMax)}${fx(v.a)}</div></div>
      <div class="ck">${v.clock ? `<b>${esc(v.clock)}</b>` : ''}<span>${sc(v.period)}</span></div>
      <div class="sc-wrap scb">${sco(v.h, 'h')}<div class="tofx">${tos(v.h.to, v.h.toMax)}${fx(v.h)}</div></div>${img(v.h.logo, 'lg lb')}
    </div>`,

    espn: v => `<div class="bug b-espn">
      ${tm(v.a, 'a', `${img(v.a.logo)}<div class="col">${sco(v.a, 'a')}<div class="tofx">${tos(v.a.to, v.a.toMax)}${fx(v.a)}</div></div>`)}
      <div class="mid">${v.dd ? `<div class="bdd">${esc(v.dd)}</div>` : '<div class="bdd empty"></div>'}
        <div class="pill"><span class="pd">${sc(v.period)}</span>${v.clock ? `<span class="ck">${esc(v.clock)}</span>` : ''}</div></div>
      ${tm(v.h, 'h', `<div class="col">${sco(v.h, 'h')}<div class="tofx">${tos(v.h.to, v.h.toMax)}${fx(v.h)}</div></div>${img(v.h.logo)}`)}
    </div>`,

    netflix: v => `<div class="bug b-netflix">
      ${tm(v.a, 'a', `${img(v.a.logo)}<div class="nums"><span class="rc">${esc(v.a.rec)}</span>${sco(v.a, 'a')}<div class="tofx">${tos(v.a.to, v.a.toMax)}${fx(v.a)}</div></div>`)}
      <div class="mid${v.dd ? '' : ' nodd'}">${v.dd ? `<div class="top"><span class="bdd">${sc(v.dd)}</span></div>` : ''}
        <div class="row"><span class="pd">${sc(v.period)}</span><span class="ck">${esc(v.clock)}</span></div></div>
      ${tm(v.h, 'h', `<div class="nums">${sco(v.h, 'h')}<span class="rc">${esc(v.h.rec)}</span><div class="tofx">${tos(v.h.to, v.h.toMax)}${fx(v.h)}</div></div>${img(v.h.logo)}`)}
    </div>`,


    // Sportsnet-style (NHL in Canada): charcoal bar, team-color edges, clock tab, info strip under it
    sn: v => `<div class="bug b-sn">
      <div class="row">
        ${tm(v.a, 'a', `${img(v.a.logo)}<span class="ab">${esc(v.a.abbr)}</span>${sco(v.a, 'a')}`)}
        ${tm(v.h, 'h', `${img(v.h.logo)}<span class="ab">${esc(v.h.abbr)}</span>${sco(v.h, 'h')}`)}
        <div class="ckb"><span class="pd">${sc(v.period)}</span>${v.clock ? `<span class="ck">${esc(v.clock)}</span>` : ''}</div>
      </div>
      <div class="strip${v.dd || v.a.fx || v.h.fx || v.a.ppTxt || v.h.ppTxt || v.a.to != null ? '' : ' off'}">
        <span class="sa">${tos(v.a.to, v.a.toMax)}${fx(v.a)}</span><span class="sh">${tos(v.h.to, v.h.toMax)}${fx(v.h)}</span><span class="sd">${sc(v.dd)}</span>
      </div>
    </div>`,

    // Arena (TNT-style NBA): white plate, team-color names, black clock box, colored info tabs underneath
    arena: v => `<div class="bug b-arena">
      <div class="row">
        ${tm(v.a, 'a', `${img(v.a.logo)}<div class="nm"><b>${esc(v.a.abbr)}</b><i>${esc(v.a.rec)}</i></div>${sco(v.a, 'a')}`)}
        <div class="ckb">${v.clock ? `<b>${esc(v.clock)}</b>` : ''}<span>${sc(v.period)}</span></div>
        ${tm(v.h, 'h', `${sco(v.h, 'h')}<div class="nm"><b>${esc(v.h.abbr)}</b><i>${esc(v.h.rec)}</i></div>${img(v.h.logo)}`)}
      </div>
      <div class="tabs">
        <span class="ta${v.a.ppTxt ? ' pp' : ''}" style="--c:${v.a.color};--ink:${v.a.ink}">${tos(v.a.to, v.a.toMax)}${fx(v.a)}</span>
        <span class="td">${sc(v.dd)}</span>
        <span class="th${v.h.ppTxt ? ' pp' : ''}" style="--c:${v.h.color};--ink:${v.h.ink}">${tos(v.h.to, v.h.toMax)}${fx(v.h)}</span>
      </div>
    </div>`,

    // ----- NHL-only bugs -----
    // ESPN NHL: two stacked team rows top-left, period + clock column, PP tag sticks out of the team row
    enhl: v => {
      const row = (t, k) => `<div class="r ${k}${t.ppTxt ? ' pp' : ''}" style="--c:${t.color};--ink:${t.ink}">${img(t.logo)}<span class="ab">${esc(t.abbr)}</span><span class="sog">${esc(t.fx)}</span>${sco(t, k)}${t.ppTxt ? `<span class="tag">${esc(t.ppTxt)}</span>` : ''}</div>`;
      return `<div class="bug b-enhl"><div class="rows">${row(v.a, 'a')}${row(v.h, 'h')}</div>
        <div class="ckb"><span class="pd">${sc(v.period)}</span>${v.clock ? `<span class="ck">${esc(v.clock)}</span>` : ''}</div></div>`;
    },
    // CBC Hockey Night style: black bar, team-color name boxes, white score boxes, red period box, info line under
    cbc: v => {
      const t = (x, k) => `<div class="t ${k}" style="--c:${x.color};--ink:${x.ink}">${img(x.logo)}<span class="ab">${esc(x.abbr)}</span>${sco(x, k)}</div>`;
      const inf = x => x.ppTxt ? `<b class="ppc">${esc(x.ppTxt)}</b>` : esc(x.fx);
      return `<div class="bug b-cbc"><div class="cbar">${t(v.a, 'a')}${t(v.h, 'h')}<div class="ckb">${v.clock ? `<b>${esc(v.clock)}</b>` : ''}<span>${sc(v.period)}</span></div></div>
        <div class="cinfo${v.a.fx || v.h.fx || v.a.ppTxt || v.h.ppTxt ? '' : ' off'}"><span>${inf(v.a)}</span><span>${inf(v.h)}</span><span></span></div></div>`;
    },
    // TNT NHL style: angled team blocks, big italic scores, PP tab hangs under the team
    tnt: v => {
      const t = (x, k) => `<div class="t ${k}" style="--c:${x.color};--ink:${x.ink}"><div class="blk">${img(x.logo)}<span class="ab">${esc(x.abbr)}</span></div>${sco(x, k)}<div class="under${x.ppTxt ? ' pp' : ''}">${x.ppTxt ? esc(x.ppTxt) : esc(x.fx)}</div></div>`;
      return `<div class="bug b-tnt">${t(v.a, 'a')}<div class="ckb"><span class="pd">${sc(v.period)}</span>${v.clock ? `<b>${esc(v.clock)}</b>` : ''}</div>${t(v.h, 'h')}</div>`;
    },

    // ----- NBA-only bugs -----
    // ESPN / ABC: team-color slabs, white score boxes, black clock center, timeout bars + bonus under each team
    abc: v => {
      const t = (x, k) => `<div class="t ${k}" style="--c:${x.color};--ink:${x.ink}">
        <div class="top">${k === 'a' ? `${img(x.logo)}<span class="ab">${esc(x.abbr)}</span>${sco(x, k)}` : `${sco(x, k)}<span class="ab">${esc(x.abbr)}</span>${img(x.logo)}`}</div>
        <div class="sub">${tos(x.bto, 7, 'to')}${x.fouls != null ? `<span class="fo">FOULS ${esc(x.fouls)}</span>` : ''}${x.bonus ? '<span class="bn">BONUS</span>' : ''}</div></div>`;
      return `<div class="bug b-abc">${t(v.a, 'a')}<div class="ckb"><span class="pd">${sc(v.period)}</span>${v.clock ? `<b>${esc(v.clock)}</b>` : ''}</div>${t(v.h, 'h')}</div>`;
    },
    // NBC: navy bar, logos in team-color circles, record under the name, clock block with a gold edge on the right
    nbc: v => {
      const t = (x, k) => `<div class="t ${k}" style="--c:${x.color};--ink:${x.ink}"><span class="badge">${img(x.logo)}</span>
        <div class="nm"><b>${esc(x.abbr)}</b><i>${x.fouls != null ? `F ${esc(x.fouls)}${x.bonus ? ' · <em>BONUS</em>' : ''}` : esc(x.rec)}</i>${tos(x.bto, 7, 'to')}</div>${sco(x, k)}</div>`;
      return `<div class="bug b-nbc">${t(v.a, 'a')}${t(v.h, 'h')}<div class="ckb">${v.clock ? `<b>${esc(v.clock)}</b>` : ''}<span>${sc(v.period)}</span></div></div>`;
    },
    // Prime: black glass, team colors fade in from the edges, center pill clock with a blue accent
    prime: v => {
      const t = (x, k) => `<div class="t ${k}" style="--c:${x.color};--ink:${x.ink}">${img(x.logo)}<div class="nm"><b>${esc(x.abbr)}</b>
        <span class="ln">${tos(x.bto, 7, 'to')}${x.bonus ? '<em>BONUS</em>' : x.fouls != null ? `<i>FOULS ${esc(x.fouls)}</i>` : `<i>${esc(x.rec)}</i>`}</span></div>${sco(x, k)}</div>`;
      return `<div class="bug b-prime">${t(v.a, 'a')}<div class="ckb"><span class="pd">${sc(v.period)}</span>${v.clock ? `<b>${esc(v.clock)}</b>` : ''}</div>${t(v.h, 'h')}</div>`;
    },

    // ----- our own NBA bugs -----
    // Hardwood: heavy bar, giant scores on darker team blocks, black clock; an info rail under the whole bug
    hardwood: v => {
      const t = (x, k) => `<div class="t ${k}" style="--c:${x.color};--ink:${x.ink}">${img(x.logo)}<div class="nm"><b>${esc(x.abbr)}</b><i>${esc(x.rec)}</i></div>${sco(x, k)}</div>`;
      const rail = x => `<span class="rl">${tos(x.bto, 7, 'to')}${x.fouls != null ? `<i>FOULS ${esc(x.fouls)}</i>` : ''}${x.bonus ? '<em>BONUS</em>' : ''}</span>`;
      const on = v.a.fouls != null || v.a.bto != null;
      return `<div class="bug b-hardwood"><div class="row">${t(v.a, 'a')}<div class="ckb"><b>${esc(v.clock || '')}</b><span>${sc(v.period)}</span></div>${t(v.h, 'h')}</div>
        <div class="rail${on ? '' : ' off'}">${rail(v.a)}<span class="mid"></span>${rail(v.h)}</div></div>`;
    },
    // Courtside: oversized logos breaking out of the bar, huge numbers, period chip over the clock
    courtside: v => {
      const t = (x, k) => `<div class="t ${k}" style="--c:${x.color};--ink:${x.ink}"><span class="lw">${img(x.logo)}</span>
        <div class="nm"><b>${esc(x.abbr)}</b><span class="ln">${tos(x.bto, 7, 'to')}${x.bonus ? '<em>BONUS</em>' : x.fouls != null ? `<i>FOULS ${esc(x.fouls)}</i>` : `<i>${esc(x.rec)}</i>`}</span></div>${sco(x, k)}</div>`;
      return `<div class="bug b-courtside">${t(v.a, 'a')}<div class="ckb"><span class="pd">${sc(v.period)}</span>${v.clock ? `<b>${esc(v.clock)}</b>` : ''}</div>${t(v.h, 'h')}</div>`;
    },
  };

  let last = { a: null, h: null }, lastHtml = '';
  return {
    has: k => !!B[k],
    render(el, k, v) {
      // score bump only when the number actually changed
      v.a.bump = last.a !== null && last.a !== v.a.score; v.h.bump = last.h !== null && last.h !== v.h.score;
      last = { a: v.a.score, h: v.h.score };
      const html = B[k](v);
      if (html === lastHtml && el.firstChild) return;   // nothing changed: don't redraw (no logo flicker)
      lastHtml = html;
      // logos stay the same element between updates so they never reload
      const keep = {}; el.querySelectorAll('img').forEach((im, i) => { keep[i] = im; });
      el.innerHTML = html;
      el.querySelectorAll('img').forEach((im, i) => { const o = keep[i]; if (o && o.getAttribute('src') === im.getAttribute('src') && o.complete) { o.className = im.className; im.replaceWith(o); } });
      // the bump class stays in lastHtml, so a later identical render won't replay it
    },
    reset() { last = { a: null, h: null }; lastHtml = ''; },
  };
})();
