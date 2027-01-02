// The downloads are sealed, and the password opens them right here in the browser. How: seal.py and docs/website.md.
const form = document.querySelector('form'), field = document.getElementById('password'), says = document.getElementById('says');
const zip = document.getElementById('windows'), app = document.getElementById('phone');
const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const simple = text => text.toLowerCase().replace(/[\s_-]+/g, ' ').trim();
let inside;                                            // what was in the box: where the zip is and what opens it

function say(text, wrong) {
  says.textContent = text;
  says.className = wrong ? 'wrong' : '';
}

function ask() {                                       // the buttons bring people here as long as they are locked
  field.focus();
  say('Type the password first.', true);
}

async function open(sealed, key) {
  return crypto.subtle.decrypt({name: 'AES-GCM', iv: sealed.subarray(0, 12)}, key, sealed.subarray(12));
}

async function unlock(password) {
  if (!simple(password)) return ask();
  if (!window.crypto?.subtle) return say('This only works with https:// at the start of the address.', true);
  say('One moment...');
  const {salt, rounds, box} = form.dataset;
  const typed = await crypto.subtle.importKey('raw', new TextEncoder().encode(simple(password)), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salt), iterations: Number(rounds)},
    typed, {name: 'AES-GCM', length: 128}, false, ['decrypt']);
  try {
    inside = JSON.parse(new TextDecoder().decode(await open(bytes(box), key)));
  } catch {
    field.select();
    return say('That isn\'t the password. Ask whoever runs the server for the new one.', true);
  }
  form.hidden = true;
  if (inside.file) zip.removeAttribute('aria-disabled');
  if (app && inside.phone) {
    app.href = inside.phone;
    app.removeAttribute('aria-disabled');
  }
  say('You\'re in.');
}

async function download() {
  zip.disabled = true;
  say('Downloading...');
  try {
    const answer = await fetch(inside.file);
    if (answer.status === 404) return location.reload();                       // there is a newer one since this page was opened
    if (!answer.ok) throw Error(answer.status);
    const raw = Uint8Array.from(inside.key.match(/../g), two => parseInt(two, 16));
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([await open(new Uint8Array(await answer.arrayBuffer()), key)], {type: 'application/zip'}));
    link.download = inside.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    say(inside.name + ' is in your downloads. What to do with it is further down.');
  } catch {
    say(location.protocol === 'file:' ? 'The download only works on the internet, not from this folder.'
      : 'That didn\'t work. Check your connection and try again.', true);
  }
  zip.disabled = false;
}

form.addEventListener('submit', e => { e.preventDefault(); unlock(field.value); });
zip.addEventListener('click', () => inside ? inside.file && download() : ask());
app?.addEventListener('click', () => inside || ask());
const told = decodeURIComponent(location.hash.slice(1));                       // a link can bring the password along
if (told && !document.getElementById(told)) unlock(told);
