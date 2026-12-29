const P = window.CLARELA_PROVIDERS;
const $ = (i) => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

function tween(el, text, ms) {
  const m = text.match(/[\d,]+/),
    o = (el.textContent.match(/[\d,]+/) || ['0'])[0];
  cancelAnimationFrame(el._r);
  const shape = (s) => s.replace(/[\d,]+/, '#');
  if (calm || !m || !el.textContent || shape(el.textContent) !== shape(text)) {
    el.textContent = text;
    return;
  }
  const to = +m[0].replace(/,/g, ''),
    from = +o.replace(/,/g, ''),
    pre = text.slice(0, m.index),
    post = text.slice(m.index + m[0].length),
    t0 = performance.now();
  const live = el.closest('[aria-live]');
  if (live) live.setAttribute('aria-busy', 'true');
  (function f(t) {
    const k = Math.min(1, Math.max(0, (t - t0) / ms)),
      e = 1 - Math.pow(1 - k, 3);
    el.textContent = pre + Math.round(from + (to - from) * e).toLocaleString('en-GB') + post;
    if (k < 1) el._r = requestAnimationFrame(f);
    else if (live) live.removeAttribute('aria-busy');
  })(t0);
}
function makeStage(root, S) {
  const stage = root.querySelector('.stage'),
    out = root.querySelector('.out'),
    tog = root.querySelector('.tog');
  const tiles = S.tiles.map((t) => {
    const d = document.createElement('div');
    d.className = 'tile';
    const a = document.createElement('div'),
      s = document.createElement('span'),
      b = document.createElement('b');
    a.append(t[0]);
    s.textContent = t[1];
    a.append(s);
    b.textContent = t[2];
    d.append(a, b);
    stage.append(d);
    return d;
  });
  const heads = [0, 1, 2, 3].map(() => {
    const d = document.createElement('div');
    d.className = 'hd';
    d.append(document.createTextNode(''), document.createElement('em'));
    stage.append(d);
    return d;
  });
  S.modes.forEach((m, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = m.label;
    b.setAttribute('aria-pressed', String(i === 0));
    tog.append(b);
  });
  let mode = 0,
    timers = [],
    played = false,
    held = true;
  const put = (i, x, y, r, w) => {
    tiles[i].style.transitionDelay = S.stagger * i + 'ms';
    tiles[i].style.width = w + 'px';
    tiles[i].style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + r + 'deg)';
  };
  const head = (i, x, y) => {
    heads[i].style.transform = 'translate(' + x + 'px,' + y + 'px)';
  };
  function arrange() {
    const w = stage.clientWidth;
    if (!w) return;
    const m = S.modes[mode],
      compact = matchMedia('(max-width:820px)').matches,
      small = w < 720,
      g = compact ? 8 : 16,
      th = compact ? 66 : 80,
      rg = compact ? 6 : 10,
      hh = compact ? 28 : 34,
      T = small ? 2 : S.grid,
      tw = (w - g * (T - 1)) / T;
    stage.classList.toggle('loose', !!m.scatter);
    tiles.forEach((t, i) => {
      t.className = 'tile' + (m.cls ? ' ' + m.cls(i) : '');
    });
    heads.forEach((h, i) => {
      const c = m.cols && m.cols[i];
      h.classList.toggle('show', !!c);
      h.setAttribute('aria-hidden', String(!c));
      if (c) {
        h.firstChild.textContent = c.h;
        h.lastChild.textContent = c.em || '';
      }
    });
    if (m.scatter) {
      const sw = Math.min(tw, small ? Math.max(146, Math.floor(0.4 * w)) : Math.min(196, Math.floor(0.215 * (w - 16)))),
        H0 = small ? 570 : 404;
      stage.style.height = (held ? Math.max(H0, reserve(w, small, th, rg, hh)) : H0) + 'px';
      (small ? S.scatterSmall : S.scatter).forEach((k, i) =>
        put(i, 8 + k[0] * (w - sw - 16), 14 + k[1] * (H0 - th - 28), k[2] * (small ? 0.6 : 1), sw),
      );
      return;
    }
    let bottom = 0;
    if (small) {
      let y = 0;
      m.cols.forEach((c, q) => {
        head(q, 0, y);
        y += hh;
        c.items.forEach((i, n) =>
          put(i, (n % 2) * (tw + g), y + Math.floor(n / 2) * (th + rg), m.tilt ? m.tilt[i] * 0.6 : 0, tw),
        );
        y += Math.ceil(c.items.length / 2) * (th + rg) + 4;
      });
      bottom = y;
    } else {
      let x = 0;
      m.cols.forEach((c, q) => {
        const s = c.span || 1;
        head(q, x * (tw + g), 0);
        c.items.forEach((i, n) =>
          put(i, (x + (n % s)) * (tw + g), hh + Math.floor(n / s) * (th + rg), m.tilt ? m.tilt[i] * 0.45 : 0, tw),
        );
        bottom = Math.max(bottom, hh + Math.ceil(c.items.length / s) * (th + rg));
        x += s;
      });
    }
    stage.style.height = (held ? Math.max(bottom, reserve(w, small, th, rg, hh)) : bottom) + 'px';
  }
  function reserve(w, small, th, rg, hh) {
    return Math.max(
      ...S.modes
        .slice(0, (S.autoTo || S.modes.length - 1) + 1)
        .map((m) =>
          m.scatter
            ? small
              ? 570
              : 404
            : small
              ? m.cols.reduce((y, c) => y + hh + Math.ceil(c.items.length / 2) * (th + rg) + 4, 0)
              : Math.max(...m.cols.map((c) => hh + Math.ceil(c.items.length / (c.span || 1)) * (th + rg))),
        ),
    );
  }
  function set(i) {
    mode = i;
    arrange();
    const m = S.modes[i];
    out.className = 'out' + (m.gold ? ' gold' : '');
    out.children[0].textContent = m.out[0];
    tween(out.children[1], m.out[1], S.ms);
    [...tog.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    if (S.onMode) S.onMode(i);
  }
  const stop = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  tog.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) {
      stop();
      held = false;
      set([...tog.children].indexOf(b));
    }
  });
  new ResizeObserver(arrange).observe(stage.parentNode);
  set(0);
  return {
    show() {
      stage.classList.add('boot');
      arrange();
      stage.offsetWidth;
      stage.classList.remove('boot');
      if (played) return;
      played = true;
      const last = S.autoTo || S.modes.length - 1;
      if (calm) set(last);
      else timers = S.modes.slice(1, last + 1).map((m, i) => setTimeout(() => set(i + 1), 2200 + i * 3000));
    },
  };
}

const NB = 'Not broken down';
const MIX = [
  [
    'Asset type',
    [
      ['Shares', '#734DF6'],
      ['Cash', '#C6C2BA'],
      ['Bonds', '#657844'],
      [NB, ''],
    ],
    [
      [0, 0, 0, 100],
      [0, 18, 0, 82],
      [75, 18, 7, 0],
    ],
  ],
  [
    'Region',
    [
      ['North America', '#734DF6'],
      ['Europe', '#657844'],
      ['Other', '#9B5F90'],
      ['Emerging markets', '#00C9FE'],
      [NB, ''],
    ],
    [
      [0, 0, 0, 0, 100],
      [0, 18, 0, 0, 82],
      [53, 32, 9, 6, 0],
    ],
    { 1: { 1: '#734DF6' } },
  ],
  [
    'Currency',
    [
      ['USD', '#734DF6'],
      ['EUR', '#657844'],
      ['Other', '#9B5F90'],
      ['JPY', '#00C9FE'],
      [NB, ''],
    ],
    [
      [0, 0, 0, 0, 100],
      [0, 18, 0, 0, 82],
      [53, 29, 14, 4, 0],
    ],
    { 1: { 1: '#734DF6' } },
  ],
];
function mix(m) {
  const el = $('mix');
  if (!el.children.length)
    MIX.forEach((r) => {
      const d = document.createElement('div'),
        s = document.createElement('span'),
        b = document.createElement('div'),
        l = document.createElement('small');
      s.textContent = r[0];
      b.className = 'nbar';
      r[1].forEach((p) => {
        const i = document.createElement('i');
        if (p[1]) i.style.background = p[1];
        else i.className = 'hatch';
        b.append(i);
      });
      d.append(s, b, l);
      el.append(d);
    });
  el.classList.toggle('off', m === 0);
  MIX.forEach((r, n) => {
    const row = el.children[n],
      v = r[2][m];
    [...row.children[1].children].forEach((i, k) => {
      i.style.flexGrow = v[k];
      if (r[1][k][1]) i.style.background = (r[3] && r[3][m] && r[3][m][k]) || r[1][k][1];
    });
    const l = row.children[2];
    l.replaceChildren();
    if (m === 0) {
      l.textContent = 'Three separate apps, so no combined mix';
      return;
    }
    r[1].forEach((p, k) => {
      if (!v[k]) return;
      if (l.childNodes.length) l.append(' · ');
      const b = document.createElement('b'),
        s = document.createElement('span');
      s.style.whiteSpace = 'nowrap';
      b.textContent = v[k] + '%';
      s.append(p[0] + ' ', b);
      l.append(s);
    });
  });
}
const samT = [
  ['Stocks ISA', 'Trading 212', '£31,400', 0, 0],
  ['Cash ISA', 'Moneybox', '£9,800', 0, 0],
  ['Investment account', 'DEGIRO', '€18,600', 0, 0],
  ['Fixed-term deposit', 'MeDirect', '€12,000', 1, 0],
  ['Old work pension', 'PensionBee', '£38,700', 2, 0],
  ['SIPP', 'interactive investor', '£21,300', 2, 0],
  ['Share options', 'Carta', '£24,000', 3, 0],
  ['Start-up shares', 'Crowdcube', '£3,000', 3, 0],
  ['Our flat', 'Worth about', '£415,000', 3, 1],
  ['Mortgage', 'At the lender', '-£312,000', 3, 1],
  ['Joint account', 'At another bank', '£6,200', 0, 1],
];
const idx = (f) => samT.map((t, i) => i).filter((i) => f(samT[i]));
const stages = {
  sam: makeStage($('st-sam'), {
    tiles: samT,
    grid: 4,
    ms: 600,
    stagger: 15,
    scatter: [
      [0.02, 0.1, -7],
      [0.6, 0.02, 5],
      [0.97, 0.3, 8],
      [0.3, 0.36, -4],
      [0.74, 0.62, -9],
      [0.08, 0.6, 10],
      [0.32, 0, 6],
      [0.98, 0.92, -6],
      [0.4, 0.8, -3],
      [0.62, 0.36, 7],
      [0, 1, 4],
    ],
    scatterSmall: [
      [0, 0, -7],
      [1, 0.05, 5],
      [0.96, 0.25, 8],
      [0.06, 0.19, -4],
      [0.9, 0.45, -9],
      [0, 0.39, 10],
      [0.12, 0.59, 6],
      [1, 0.97, -6],
      [0.02, 0.79, -3],
      [0.94, 0.66, 7],
      [0.1, 0.99, 4],
    ],
    modes: [
      { label: 'Scattered', out: ['To see it all, Emma has to sign in', '10 times'], scatter: true },
      {
        label: 'In one list',
        out: ['Everything Emma owns, after the mortgage', '£263,716'],
        cols: [
          { h: 'Read from her providers', span: 3, items: idx((t) => !t[4]) },
          { h: 'Typed in by Emma', items: idx((t) => t[4]) },
        ],
      },
      {
        label: 'By year',
        gold: true,
        out: ['What Emma can use today', '£63,396'],
        cls: (i) => (samT[i][3] === 0 ? 'gold' : 'lock'),
        cols: [
          { h: 'Today', em: 'age 38', items: idx((t) => t[3] === 0) },
          { h: '2028', em: 'age 40', items: idx((t) => t[3] === 1) },
          { h: '2045', em: 'age 57', items: idx((t) => t[3] === 2) },
          { h: 'No date', items: idx((t) => t[3] === 3) },
        ],
      },
    ],
  }),
  alex: makeStage($('st-alex'), {
    grid: 3,
    tiles: [
      ['All-World index fund', 'Trading 212', '€11,200'],
      ['Tech fund', 'Trading 212', '€2,200'],
      ['Cash', 'Trading 212', '€560'],
      ['All-World index fund', 'DEGIRO', '€6,400'],
      ['Euro bond fund', 'DEGIRO', '€2,240'],
      ['S&P 500 index fund', 'DEGIRO', '€4,200'],
      ['Savings account', 'comdirect', '€5,200'],
    ],
    ms: 450,
    stagger: 45,
    autoTo: 1,
    modes: [
      {
        label: 'In three apps',
        tilt: [-2, 1.5, -1.2, 2, -1.5, 1.2, -2],
        out: ['To see the whole picture, Lukas opens', '3 apps'],
        cols: [
          { h: 'Trading 212', em: '€13,960', items: [0, 1, 2] },
          { h: 'DEGIRO', em: '€12,840', items: [3, 5, 4] },
          { h: 'comdirect', em: '€5,200', items: [6] },
        ],
      },
      {
        label: 'In Clarela',
        out: ['His largest holding is one fund, held in two apps', '55% of everything'],
        cls: (i) => (i === 0 || i === 3 ? 'ring' : 'lock'),
        cols: [
          { h: 'Largest holding', em: '55%, in 2 accounts', items: [0, 3] },
          { h: 'Other funds', em: 'not broken down yet', items: [5, 1, 4] },
          { h: 'Cash', em: '18%', items: [2, 6] },
        ],
      },
      {
        label: 'After asking an AI',
        out: ['The AI looked up what each fund holds. Shares are', '75% of everything'],
        cols: [
          { h: 'Shares', em: '75%', items: [0, 3, 5, 1] },
          { h: 'Bonds', em: '7%', items: [4] },
          { h: 'Cash', em: '18%', items: [2, 6] },
        ],
      },
    ],
    onMode: mix,
  }),
};

[
  [47, 'Today'],
  [50, 'Lose the job unexpectedly at 50'],
  [55, 'Stop work at 55'],
  [57, 'Pensions open at 57'],
  [60, 'Stop work at 60'],
  [68, 'State Pension at 68'],
].forEach(([a, l]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.a = a;
  b.textContent = l;
  $('stops').append(b);
});
const steps = [
    [47, 60600],
    [50, 15000],
    [55, 10000],
    [57, 167500],
  ],
  marks = [50, 55, 57, 68];
for (let a = 47; a <= 68; a++) {
  $('yrs').append(document.createElement('i'));
  const s = document.createElement('span');
  s.textContent = a === 47 || a === 60 || marks.includes(a) ? a : '';
  $('yl').append(s);
}
const words = (a) =>
  a < 50
    ? 'About a tenth of what David owns. The first deposit ends in ' +
      (50 - a === 1 ? 'a year' : 50 - a + ' years') +
      '.'
    : a === 50
      ? 'If the job went at 50 unexpectedly, the first deposit would end just in time. Then there are seven years to get through before the pensions open.'
      : a < 55
        ? 57 - a + ' years until the pensions open. A second deposit ends at 55.'
        : a === 55
          ? 'Stop at 55: the second deposit is in, and there are two years to get through before the pensions.'
          : a === 56
            ? 'One more year. Nearly there.'
            : a === 57
              ? 'Both pensions open, and the number nearly triples overnight.'
              : a < 60
                ? 'The State Pension is still ' + (68 - a) + ' years away.'
                : a === 60
                  ? 'Stop at 60, and this has to last eight years, until the State Pension starts at 68.'
                  : a < 68
                    ? (68 - a === 1 ? 'One more year' : 68 - a + ' years') + ' until the State Pension.'
                    : 'The State Pension starts. It is yearly income, so it is shown beside the total and never added to it.';
function show(a) {
  const t = steps.reduce((s, p) => s + (a >= p[0] ? p[1] : 0), 0),
    next = marks.find((m) => m > a);
  $('age').value = a;
  $('age').setAttribute('aria-valuetext', a + ', in ' + (1979 + a));
  $('useLabel').textContent = (a === 47 ? 'Today' : 'In ' + (1979 + a)) + ', at ' + a + ', David can use';
  tween($('use'), '£' + t.toLocaleString('en-GB'), 1100);
  $('say').textContent = words(a);
  $('sp').classList.toggle('on', a >= 68);
  const s = document.querySelectorAll('.band .seg');
  steps.forEach((p, i) => s[i].classList.toggle('on', a >= p[0]));
  [...$('yrs').children].forEach((y, i) => {
    const g = 47 + i;
    y.className =
      (g < a ? 'past' : g === a ? 'now' : next && g < next ? 'gap' : '') +
      (marks.includes(g) ? ' mark' + (a >= g ? ' hit' : '') : '');
  });
  [...$('stops').children].forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.a === a)));
}
$('age').addEventListener('input', (e) => show(+e.target.value));
$('stops').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) show(+b.dataset.a);
});
show(47);

const tabs = [$('t1'), $('t2')],
  tab = (i) =>
    tabs.forEach((t, n) => {
      t.setAttribute('aria-selected', String(n === i));
      t.tabIndex = n === i ? 0 : -1;
      $('p' + (n + 1)).hidden = n !== i;
    });
tabs.forEach((t, i) => {
  t.addEventListener('click', () => tab(i));
  t.addEventListener('keydown', (e) => {
    if (/^Arrow(Left|Right)$/.test(e.key)) {
      tab(1 - i);
      tabs[1 - i].focus();
    }
  });
});
tab(0);

const QA = [
  [
    'What would a currency move do to me?',
    'How much of my money depends on currencies other than EUR? Show what a 10% fall in the biggest of them would do, and say whether that matters for money I will spend in EUR.',
    '71% of your money depends on currencies other than EUR. The biggest is USD, at 53%, so a 10% fall in USD would take about 5% off your total. For money you will spend in EUR soon, that matters: your savings and cash are already in EUR. For money you leave alone for years, one move like this matters less.',
  ],
  [
    'Am I too heavy in one region?',
    'Which region carries most of my money, and which holdings put it there? Show what a 20% fall there would do, and say which of my holdings lean the other way.',
    'North America carries most, at 53% of your money. All-World index fund, S&P 500 index fund and Tech fund put it there. A 20% fall there would take about 11% off your total. Euro bond fund and your savings at comdirect lean the other way: they are in Europe.',
  ],
  [
    'What if shares fell 20%?',
    'What would a 20% fall in shares do to each of my accounts and to my money as a whole? Show it as a scenario, so I can try other changes myself.',
    'Shares are 75% of your money, so a 20% fall in shares would take 15% off the total. Trading 212 and DEGIRO would both fall. Your savings at comdirect, your cash and the bond fund would not move.',
    ['Shares −20%', 'Now €32,000 · After €27,200'],
  ],
  [
    'Where do my accounts overlap?',
    'Where am I holding the same thing twice: one fund in several accounts, or different funds that hold much the same? Which doubling matters, and what could I do about it?',
    'All-World index fund is in two accounts, Trading 212 and DEGIRO. Together it is 55% of your money. S&P 500 index fund doubles up with it too, because large US companies make up most of an all-world index. That second one matters more: it tilts you further towards the US. You could keep both on purpose, or let one fund do the job.',
  ],
  [
    'How much rides on my biggest holding?',
    'My biggest holding is All-World index fund. What does it hold, what else of mine would move with it, and what would a bad year for it do to my money?',
    'It holds shares from all over the world, most of them in North America, and it is 55% of your money. S&P 500 index fund and Tech fund would probably move with it. If it fell 20%, that alone would take 11% off your total.',
  ],
  [
    null,
    'What changed in my accounts this week, and does any of it need my attention?',
    'Here is where you stand today. Shares are 75% of your money, cash is 18% and bonds are 7%. One fund, All-World index fund, is 55% of everything, across two accounts. This week’s changes were not included, so I can’t see how the week went. Tick them to include them, or read the briefing on your Mac.',
  ],
  [
    null,
    'What do I really own once my funds are opened up? Where is it concentrated, and what does that leave me exposed to?',
    'Mostly shares: 75% of your money, with 18% in cash and 7% in bonds. North America is the largest region, at 53%. Just over half of everything, 55%, is one fund, All-World index fund, held in two accounts. So a fall in shares, or in USD, is what would move your total most.',
  ],
  [
    null,
    'If I needed money this year, what could I get at, which of it would I reach for first, and what would I give up by taking it?',
    'All three accounts are shown as open now, and none is locked. Cash is the quickest to reach: 18% of your money, most of it at comdirect. The funds would have to be sold first, which can take a few days, and money you take out stops growing with them.',
  ],
];
QA.filter((q) => q[0]).forEach((q) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = q[0];
  b.dataset.q = q[1];
  $('qs').append(b);
});
{
  const c = $('wk').cloneNode(true);
  c.removeAttribute('id');
  c.removeAttribute('role');
  c.removeAttribute('aria-label');
  const wb = document.createElement('button');
  wb.type = 'button';
  wb.textContent = 'Ask about this week';
  wb.dataset.q = 'What changed in my accounts this week, and does any of it need my attention?';
  c.querySelector('.wfb').append(wb);
  $('wk2').append(c);
}
function askView(v) {
  $('conv').hidden = true;
  $('tiles').hidden = false;
  [...$('tiles').children].forEach((t) => {
    t.hidden = v !== 'ov' && t.dataset.t !== v;
  });
  $('ownc').hidden = v === 'own';
  $('ownf').hidden = v !== 'own';
  $('qs').hidden = v !== 'ov';
  [...$('rail').querySelectorAll('button')].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
}
$('rail').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) askView(b.dataset.v);
});
const putQ = (e) => {
  const b = e.target.closest('button[data-q]');
  if (b) {
    $('q').value = b.dataset.q;
    $('q').focus();
  }
};
$('qs').addEventListener('click', putQ);
$('tiles').addEventListener('click', putQ);
function send() {
  const t = $('q').value.trim(),
    a = QA.find((q) => q[1] === t),
    el = $('conv');
  if (!t) return;
  const mk = (n, c, x) => {
    const e = document.createElement(n);
    if (c) e.className = c;
    if (x) e.textContent = x;
    return e;
  };
  const ans = mk('div', 'ans');
  if (a) {
    ans.append(mk('span', '', a[2]));
    if (a[3]) {
      const i = mk('div', 'ill num');
      i.append(
        mk('b', '', 'Illustration, not a forecast'),
        document.createElement('br'),
        a[3][0],
        document.createElement('br'),
        a[3][1],
        mk('small', '', 'Change any of these and this device works it out again. Nothing is sent.'),
      );
      ans.append(i);
    }
    ans.append(
      mk(
        'small',
        '',
        $('amt').checked ? 'This send included amounts.' : 'This send carried percentages and no amounts.',
      ),
    );
  } else {
    ans.append(
      mk('b', '', 'Nothing was sent.'),
      mk('span', '', 'Pick one of the suggested questions to see its answer here.'),
    );
  }
  const foot = mk('div', 'sentto'),
    nq = mk('button', '', 'New question');
  nq.type = 'button';
  nq.dataset.v = 'ov';
  const at = mk('div', 'askthis');
  at.style.marginTop = '0';
  at.append(nq);
  nq.addEventListener('click', () => {
    $('q').value = '';
    askView('ov');
  });
  foot.append(at, mk('span', '', a ? 'Sent to Mistral ›' : ''));
  el.replaceChildren(mk('p', 'bub', t), ans, foot);
  $('tiles').hidden = true;
  $('qs').hidden = true;
  el.hidden = false;
  [...$('rail').querySelectorAll('button')].forEach((b) => b.setAttribute('aria-pressed', 'false'));
}
$('send').addEventListener('click', send);
$('q').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') send();
});
askView('ov');

[
  'UK',
  'Ireland',
  'Germany',
  'Austria',
  'France',
  'Netherlands',
  'Belgium',
  'Spain',
  'Portugal',
  'Italy',
  'Poland',
  'Bulgaria',
  'Switzerland',
  'Denmark',
].forEach((c) => {
  const l = document.createElement('label'),
    i = document.createElement('input');
  i.type = 'checkbox';
  i.value = c;
  l.append(i, c);
  $('chips').append(l);
});
function list() {
  const c = [...$('chips').querySelectorAll(':checked')].map((i) => i.value),
    m = P.filter((p) => p.countries.some((x) => c.includes(x))),
    r = m.filter((p) => p.onRequest).length;
  $('tally').textContent = m.length
    ? m.length + (m.length === 1 ? ' provider' : ' providers') + (r ? ', ' + r + ' of them on request' : '')
    : c.length
      ? 'No providers there yet. You can type your accounts in yourself.'
      : 'Pick a country to see its providers.';
  $('groups').replaceChildren(
    ...['Pensions', 'Investing', 'Savings and banking', 'Lending', 'Private companies']
      .map((g) => {
        const x = m.filter((p) => p.type === g);
        if (!x.length) return null;
        const d = document.createElement('div'),
          h = document.createElement('h3'),
          p = document.createElement('p');
        h.textContent = g;
        p.style.cssText = 'padding-top:8px;line-height:1.35';
        x.forEach((v) => {
          const s = document.createElement('span');
          s.style.cssText = 'display:block;padding:5px 0';
          s.textContent = v.name;
          if (v.onRequest) {
            const q = document.createElement('a');
            q.className = 'req';
            q.href = 'on-request.html';
            q.textContent = 'on request';
            s.append(' ', q);
          }
          p.append(s);
        });
        d.append(h, p);
        return d;
      })
      .filter(Boolean),
  );
}
$('chips').addEventListener('change', list);

const PEOPLE = { alex: true, sam: true, jo: true },
  HASH = { alex: 'late-20s', sam: 'late-30s', jo: 'late-40s' };
let who = '';
function pick(w, jump) {
  if (!PEOPLE[w]) return;
  who = w;
  document.querySelectorAll('.who').forEach((d) => {
    d.hidden = d.dataset.who !== w;
  });
  [...$('whos').children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.who === w)));
  [...$('three').children].forEach((d) => {
    const b = d.querySelector('button'),
      here = d.dataset.who === w;
    b.disabled = here;
    b.textContent = here
      ? 'You’re reading this one'
      : 'See ' + d.querySelector('small').textContent.split(',')[0] + '’s story';
  });
  $('chips')
    .querySelectorAll('input')
    .forEach((i) => {
      i.checked = false;
    });
  list();
  if (stages[w]) stages[w].show();
  try {
    history.replaceState(null, '', '#' + HASH[w]);
  } catch (e) {}
  if (jump) $('top').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
}
$('whos').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const deepInStory = $('whobar').classList.contains('stuck');
  pick(b.dataset.who);
  if (!deepInStory) return;
  const story = document.querySelector('.who:not([hidden])');
  scrollTo({
    top: scrollY + story.getBoundingClientRect().top - $('whobar').offsetHeight - pinnedMenu(),
    behavior: 'instant',
  });
});
$('three').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) {
    pick(b.closest('[data-who]').dataset.who, true);
    $('whos').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  }
});
const fromHash = () => Object.keys(HASH).find((k) => '#' + HASH[k] === location.hash);
addEventListener('hashchange', () => {
  const w = fromHash();
  if (w && w !== who) pick(w);
});
const section = !fromHash() && location.hash.length > 1 && document.getElementById(location.hash.slice(1));
pick(fromHash() || 'sam');
if (section) {
  history.replaceState(null, '', '#' + section.id);
  const land = () => section.scrollIntoView({ behavior: 'instant' });
  land();
  addEventListener('load', land);
  document.fonts.ready.then(land);
  setTimeout(land, 300);
}

function pinnedMenu() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar')) || 0;
}
const bar = $('whobar'),
  hold = $('top');
hold.append(bar);
let pickerWatch;
function watchPicker() {
  if (pickerWatch) pickerWatch.disconnect();
  const menu = pinnedMenu();
  pickerWatch = new IntersectionObserver(
    ([entry]) => {
      const stuck = !entry.isIntersecting && entry.boundingClientRect.top < menu;
      if (stuck === bar.classList.contains('stuck')) return;
      hold.style.minHeight = stuck ? hold.offsetHeight + 'px' : '';
      bar.classList.toggle('stuck', stuck);
    },
    { rootMargin: -menu + 'px 0px 0px 0px' },
  );
  pickerWatch.observe(hold);
}
watchPicker();
matchMedia('(min-width: 821px)').addEventListener('change', watchPicker);

const menuSections = ['providers', 'private'].map((id) => [
  $(id),
  document.querySelector('nav[aria-label="Main"] a[href$="#' + id + '"]'),
]);
function markMenuSection() {
  const line = innerHeight * 0.6;
  const reached = menuSections.filter(([section]) => section.getBoundingClientRect().top < line).pop();
  menuSections.forEach(([, link]) => {
    if (reached && reached[1] === link) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', markMenuSection, { passive: true });
markMenuSection();

document.querySelectorAll('.who').forEach((block, n) => {
  const sections = block.querySelectorAll(':scope > section');
  const aside = document.createElement('aside'),
    wrap = document.createElement('div'),
    ask = document.createElement('p'),
    lead = document.createElement('b'),
    others = document.createElement('div');
  aside.className = 'swap';
  wrap.className = 'wrap';
  others.className = 'swapb';
  others.dataset.cue = '';
  lead.textContent = 'Not quite you?';
  ask.append(lead, ' The same app answers their question too.');
  [...$('whos').children]
    .filter((b) => b.dataset.who !== block.dataset.who)
    .forEach((b) => {
      const copy = b.cloneNode(true);
      copy.removeAttribute('aria-pressed');
      copy.querySelectorAll('clipPath').forEach((c) => {
        const id = c.id + '-swap' + n;
        copy.querySelector('[clip-path]').setAttribute('clip-path', 'url(#' + id + ')');
        c.id = id;
      });
      others.append(copy);
    });
  others.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pick(b.dataset.who, true);
    $('whos').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  });
  wrap.append(ask, others);
  aside.append(wrap);
  sections[0].after(aside);
});

const CUES = [
  ['.tog', 'Try these'],
  ['#stops', 'Try an age'],
  ['.age', 'Drag this'],
  ['[role=tablist]', 'Try both'],
  ['#rail', 'Try these'],
  ['#qs', 'Pick one'],
  ['#chips', 'Pick yours'],
];
CUES.forEach(([selector, label]) => {
  document.querySelectorAll(selector).forEach((el) => {
    el.dataset.cue = label;
  });
});
const cueWatch = new IntersectionObserver(
  (entries) => entries.forEach((entry) => entry.target.classList.toggle('cue', entry.isIntersecting)),
  { threshold: 0.6 },
);
document.querySelectorAll('[data-cue]').forEach((el) => {
  cueWatch.observe(el);
  ['click', 'input', 'change'].forEach((type) =>
    el.addEventListener(type, (e) => {
      if (e.isTrusted) el.classList.add('used');
    }),
  );
});
