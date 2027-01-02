// An open page goes on by itself when there was another fight. What it looks at for that, and how often, is written in <body>.
const about = document.body.dataset, note = document.getElementById('note'), usual = note.textContent;

async function get(address) {
  const answer = await fetch(address, {cache: 'no-store'});
  if (!answer.ok) throw Error(answer.status);
  return answer.text();
}

async function renew(now) {
  const address = new URL(location);
  address.searchParams.set('now', now);                // so that nothing on the way answers with an old page
  const page = await get(address), part = (from, to) => page.split(from)[1].split(to)[0];
  const main = document.querySelector('main'), newest = main.cloneNode();
  newest.innerHTML = part('<main>', '</main>');
  if (newest.innerHTML !== main.innerHTML) main.replaceWith(newest);
  document.querySelector('title').innerHTML = part('<title>', '</title>');
}

async function look() {
  if (document.hidden) return;
  try {
    const now = await get(about.watch + '?' + Date.now());
    if (now !== about.fights) await renew(now);
    about.fights = now;
    note.textContent = usual;
    note.className = '';
  } catch {
    if (!about.off) return;
    note.textContent = about.off;
    note.className = 'off';
  }
}

if (!about.fights) look();                             // browsers keep pages for a while, so this one may be an old copy
setInterval(look, 1000 * about.every);
document.addEventListener('visibilitychange', look);
document.addEventListener('change', e => { if (e.target.id === 'boss') location = e.target.value; });
