/** app.js — Interface (DOM) de BiblioGest. La persistance se fait via localStorage. */
(function () {
  const KEY = 'bibliogest';
  const $ = id => document.getElementById(id);
  let lib;
  try { lib = JSON.parse(localStorage.getItem(KEY)) || Library.createLibrary(); }
  catch (e) { lib = Library.createLibrary(); }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(lib)); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function msg(text, ok) { const m = $('msg'); m.textContent = text; m.className = ok ? 'ok' : 'err'; }

  /** Exécute une action métier et affiche le résultat. */
  function run(fn, okText) {
    try { fn(); save(); render(); msg(okText, true); } catch (e) { msg(e.message, false); }
  }

  function render() {
    const q = $('q').value;
    $('books').innerHTML = Library.search(lib, q).map(b =>
      `<li>${esc(b.title)} — ${esc(b.author)} <span class="tag ${Library.isBorrowed(lib, b.id) ? 'out">emprunté' : '">disponible'}</span></li>`).join('') || '<li>Aucun livre</li>';
    $('selBook').innerHTML = lib.books.map(b => `<option value="${b.id}">${esc(b.title)}</option>`).join('');
    $('selMember').innerHTML = lib.members.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('');
    const late = Library.overdue(lib);
    $('late').innerHTML = late.map(l => {
      const b = lib.books.find(x => x.id === l.bookId), m = lib.members.find(x => x.id === l.memberId);
      return `<li>${esc(b ? b.title : '?')} — ${esc(m ? m.name : '?')} (échéance ${new Date(l.dueAt).toLocaleDateString('fr-FR')})</li>`;
    }).join('') || '<li>Aucun retard</li>';
  }

  $('addBook').onclick = () => run(() => {
    Library.addBook(lib, { title: $('bt').value, author: $('ba').value, isbn: $('bi').value });
    $('bt').value = $('ba').value = $('bi').value = '';
  }, 'Livre ajouté.');
  $('addMember').onclick = () => run(() => {
    Library.addMember(lib, { name: $('mn').value, email: $('me').value });
    $('mn').value = $('me').value = '';
  }, 'Adhérent ajouté.');
  $('borrow').onclick = () => run(() => Library.borrow(lib, +$('selBook').value, +$('selMember').value), 'Emprunt enregistré (14 jours).');
  $('return').onclick = () => run(() => Library.giveBack(lib, +$('selBook').value), 'Retour enregistré.');
  $('q').oninput = render;
  render();
})();
