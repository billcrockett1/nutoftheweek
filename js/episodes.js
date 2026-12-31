// Nut of the Week – loads episodes.json and shows the episodes.
// Each episode needs: num, title, date (YYYY-MM-DD) and url
// (a YouTube, TikTok, Facebook or Instagram link). Newest goes first by number.
// The Nut of the Week YouTube channel ID (starts with UC). When it's filled in,
// every YouTube episode shows on the site automatically, newest first.
const YOUTUBE_CHANNEL_ID = 'UCp9k0dAETmlXVQJFVQKYAlA';
{
  const esc =s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // Work out the platform and how to play it from the link
  function source(url) {
    const u = String(url || '');
    let m;
    if ((m = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)))
      return {name:'YouTube', wide:false, embed:`https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0`, thumb:`https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`};
    if ((m = u.match(/tiktok\.com\/.*\/video\/(\d+)/)))
      return {name:'TikTok', embed:`https://www.tiktok.com/embed/v2/${m[1]}`};
    if ((m = u.match(/instagram\.com\/(?:reel|p)\/([\w-]+)/)))
      return {name:'Instagram', embed:`https://www.instagram.com/reel/${m[1]}/embed`};
    if (/facebook\.com\/photo/.test(u))
      return {name:'Photo', embed:`https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(u)}&show_text=false&width=400`};
    if (/facebook\.com|fb\.watch/.test(u))
      return {name:'Facebook', embed:`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false`};
    return {name:'Video', embed:''};
  }

  function niceDate(d) {
    if (!d) return '';
    const [y, mo, da] = d.split('-').map(Number);
    return new Date(y, mo - 1, da).toLocaleDateString('en-GB', {weekday:'short', day:'numeric', month:'long', year:'numeric'});
  }

  // "Episode 5", or "Episode 15: Conker special" when the episode has a title
  const name = ep => ep.num > 0 ? (ep.title ? `Episode ${ep.num}: ${ep.title}` : `Episode ${ep.num}`) : (ep.title || 'The early days');

  const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg>';

  function tile(ep, i, latest) {
    const s = source(ep.url);
    const img = s.thumb ? `<img src="${esc(s.thumb)}" alt="" loading="lazy" onerror="this.remove()">` : '';
    return `<button class="tile" type="button" data-i="${i}" aria-label="Open ${esc(name(ep))}">
      <span class="thumb">${img}<span class="tag src">${s.name}</span><span class="tag ep">${ep.num > 0 ? 'EP ' + esc(ep.num) : 'EARLY DAYS'}</span>${latest ? `<span class="cta">Click here to see this week's nut or comestible</span>` : `<span class="play">${playIcon}</span>`}</span>
      <b>${esc(name(ep))}</b><span class="d">${esc(niceDate(ep.date))}</span></button>`;
  }

  // The pop-up player
  const player = document.getElementById('player');
  const screen = player?.querySelector('.screen');
  const heading = player?.querySelector('h3');
  function open(ep) {
    const s = ep.embed ? {embed: ep.embed, wide: true} : source(ep.url);
    screen.classList.toggle('wide', !!s.wide);
    screen.innerHTML = s.embed
      ? `<iframe src="${esc(s.embed)}" title="${esc(ep.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
      : `<p style="padding:24px;color:var(--soft)">The video plays here on the live site.</p>`;
    heading.textContent = ep.num === undefined ? ep.title : name(ep);
    player.classList.add('open');
    player.querySelector('.close').focus();
  }
  function close() {
    player.classList.remove('open');
    screen.innerHTML = '';
  }
  if (player) {
    player.querySelector('.close').addEventListener('click', close);
    player.addEventListener('click', e => { if (e.target === player) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }

  // All YouTube uploads as one player (updates itself as Melvyn posts)
  const ch = /^UC[\w-]{22}$/.test(YOUTUBE_CHANNEL_ID) ? YOUTUBE_CHANNEL_ID : '';
  const uploads = ch ? `https://www.youtube-nocookie.com/embed/videoseries?list=UU${ch.slice(2)}&rel=0` : '';
  const uploadsPlayer = title => `<div style="aspect-ratio:16/9;width:100%;border:3px solid var(--wood);border-radius:8px;overflow:hidden;background:#000"><iframe src="${uploads}" title="${title}" style="width:100%;height:100%;border:0" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  const followLinks = `<div class="row" style="justify-content:center">
    <a class="btn" href="https://www.youtube.com/@Nutoftheweek">Watch on YouTube</a>
    <a class="btn ghost" href="https://www.tiktok.com/@meltrechsler">TikTok</a>
    <a class="btn ghost" href="https://www.facebook.com/mel.trechsler/">Facebook</a>
    <a class="btn ghost" href="https://instagram.com/meltrechsler">Instagram</a></div>`;

  fetch('episodes.json', {cache:'no-cache'})
    .then(r => r.json())
    .then(list => {
      list.sort((a, b) => (b.num || 0) - (a.num || 0));
      const all = document.getElementById('tiles');
      const latest = document.getElementById('latest');
      const count = document.getElementById('count');
      const channel = document.getElementById('channel');
      if (channel) {
        channel.innerHTML = list.length ? '' : uploads
          ? `<div style="display:flex;flex-direction:column;gap:16px;margin-top:${list.length ? 56 : 0}px"><h2 style="font-size:28px">Every episode on YouTube</h2>${uploadsPlayer('Nut of the Week on YouTube')}</div>`
          : (list.length ? '' : `<div style="text-align:center;display:flex;flex-direction:column;gap:20px;padding:24px 0"><p class="lede">The full collection is on its way here. Until then, catch every episode on Melvyn's channels.</p>${followLinks}</div>`);
      }
      if (latest && !list.length) {
        latest.innerHTML = `<button class="tile" type="button" style="width:100%"><span class="thumb"><span class="tag src">YouTube</span><span class="cta">Click here to see this week's nut or comestible</span></span><b>Fresh every Friday</b></button>`;
        latest.querySelector('.tile').addEventListener('click', () => {
          if (uploads) open({title: "This week's nut or comestible", embed: uploads + '&autoplay=1'});
          else location.href = 'https://www.youtube.com/@Nutoftheweek';
        });
        const nameEl = document.getElementById('latest-name');
        if (nameEl) nameEl.textContent = 'Fresh every Friday';
      }
      if (all) {
        all.innerHTML = list.map((ep, i) => tile(ep, i)).join('');
        all.addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) open(list[t.dataset.i]); });
      }
      if (count) count.textContent = list.length;
      if (latest && list[0]) {
        latest.innerHTML = tile(list[0], 0, true);
        latest.addEventListener('click', e => { if (e.target.closest('.tile')) open(list[0]); });
        const nameEl = document.getElementById('latest-name');
        if (nameEl) nameEl.textContent = name(list[0]);
      }
    })
    .catch(() => {
      const all = document.getElementById('tiles');
      if (all) all.innerHTML = '<p class="lede">The episodes could not be loaded just now. Try again in a minute.</p>';
    });
}
