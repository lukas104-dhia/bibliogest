// Tests unitaires (boîte blanche) — exécuter : node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/library.js');

function setup() {
  const lib = L.createLibrary();
  const b1 = L.addBook(lib, { title: 'Le Petit Prince', author: 'Saint-Exupéry', isbn: '111' });
  const b2 = L.addBook(lib, { title: 'Germinal', author: 'Zola', isbn: '222' });
  const m = L.addMember(lib, { name: 'Amel', email: 'amel@mail.dz' });
  return { lib, b1, b2, m };
}

test('addBook refuse un titre vide et un ISBN dupliqué', () => {
  const { lib } = setup();
  assert.throws(() => L.addBook(lib, { title: '', author: 'X' }), /obligatoires/);
  assert.throws(() => L.addBook(lib, { title: 'A', author: 'B', isbn: '111' }), /ISBN/);
});

test('addMember valide l\'email', () => {
  const lib = L.createLibrary();
  assert.throws(() => L.addMember(lib, { name: 'Z', email: 'abc' }), /Email/);
});

test('emprunt puis retour', () => {
  const { lib, b1, m } = setup();
  const loan = L.borrow(lib, b1.id, m.id, 0);
  assert.strictEqual(loan.dueAt, 14 * L.DAY);
  assert.ok(L.isBorrowed(lib, b1.id));
  L.giveBack(lib, b1.id, 1000);
  assert.ok(!L.isBorrowed(lib, b1.id));
});

test('un livre déjà emprunté ne peut pas être ré-emprunté', () => {
  const { lib, b1, m } = setup();
  L.borrow(lib, b1.id, m.id, 0);
  assert.throws(() => L.borrow(lib, b1.id, m.id, 0), /déjà emprunté/);
});

test('quota de 3 emprunts', () => {
  const { lib, m } = setup();
  for (let i = 0; i < 3; i++) L.borrow(lib, L.addBook(lib, { title: 'T' + i, author: 'A' }).id, m.id, 0);
  const extra = L.addBook(lib, { title: 'T9', author: 'A' });
  assert.throws(() => L.borrow(lib, extra.id, m.id, 0), /Quota/);
});

test('retard détecté et emprunt bloqué', () => {
  const { lib, b1, b2, m } = setup();
  L.borrow(lib, b1.id, m.id, 0);
  const later = 15 * L.DAY;
  assert.strictEqual(L.overdue(lib, later).length, 1);
  assert.throws(() => L.borrow(lib, b2.id, m.id, later), /retard/);
});

test('recherche insensible à la casse', () => {
  const { lib } = setup();
  assert.strictEqual(L.search(lib, 'zola').length, 1);
  assert.strictEqual(L.search(lib, '').length, 2);
});

test('suppression interdite si emprunté', () => {
  const { lib, b1, m } = setup();
  L.borrow(lib, b1.id, m.id, 0);
  assert.throws(() => L.removeBook(lib, b1.id), /emprunté/);
});
