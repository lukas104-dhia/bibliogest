/**
 * library.js — Logique métier de BiblioGest (sans dépendance au DOM).
 * Utilisable dans le navigateur (window.Library) et sous Node (tests).
 */
(function (root) {
  'use strict';

  const LOAN_DAYS = 14;      // durée d'un emprunt
  const MAX_LOANS = 3;       // nombre max d'emprunts simultanés par adhérent
  const DAY = 86400000;

  /** Crée une bibliothèque vide. */
  function createLibrary() {
    return { books: [], members: [], loans: [], nextId: 1 };
  }

  function uid(lib) { return lib.nextId++; }

  /** Ajoute un livre. Lève une erreur si titre/auteur vides ou ISBN dupliqué. */
  function addBook(lib, { title, author, isbn }) {
    title = (title || '').trim(); author = (author || '').trim(); isbn = (isbn || '').trim();
    if (!title || !author) throw new Error('Titre et auteur obligatoires');
    if (isbn && lib.books.some(b => b.isbn === isbn)) throw new Error('ISBN déjà existant');
    const book = { id: uid(lib), title, author, isbn };
    lib.books.push(book);
    return book;
  }

  /** Ajoute un adhérent (nom obligatoire, email valide). */
  function addMember(lib, { name, email }) {
    name = (name || '').trim(); email = (email || '').trim();
    if (!name) throw new Error('Nom obligatoire');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Email invalide');
    const m = { id: uid(lib), name, email };
    lib.members.push(m);
    return m;
  }

  function isBorrowed(lib, bookId) {
    return lib.loans.some(l => l.bookId === bookId && !l.returnedAt);
  }

  /** Emprunte un livre. Règles : livre disponible, quota respecté, pas de retard en cours. */
  function borrow(lib, bookId, memberId, now = Date.now()) {
    const book = lib.books.find(b => b.id === bookId);
    const member = lib.members.find(m => m.id === memberId);
    if (!book || !member) throw new Error('Livre ou adhérent introuvable');
    if (isBorrowed(lib, bookId)) throw new Error('Livre déjà emprunté');
    const active = lib.loans.filter(l => l.memberId === memberId && !l.returnedAt);
    if (active.length >= MAX_LOANS) throw new Error('Quota d\'emprunts atteint');
    if (active.some(l => l.dueAt < now)) throw new Error('Adhérent avec un retard en cours');
    const loan = { id: uid(lib), bookId, memberId, borrowedAt: now, dueAt: now + LOAN_DAYS * DAY, returnedAt: null };
    lib.loans.push(loan);
    return loan;
  }

  /** Retourne un livre ; renvoie le prêt mis à jour. */
  function giveBack(lib, bookId, now = Date.now()) {
    const loan = lib.loans.find(l => l.bookId === bookId && !l.returnedAt);
    if (!loan) throw new Error('Aucun emprunt en cours pour ce livre');
    loan.returnedAt = now;
    return loan;
  }

  /** Liste des prêts en retard à la date `now`. */
  function overdue(lib, now = Date.now()) {
    return lib.loans.filter(l => !l.returnedAt && l.dueAt < now);
  }

  /** Recherche insensible à la casse sur titre / auteur / ISBN. */
  function search(lib, q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return lib.books.slice();
    return lib.books.filter(b => [b.title, b.author, b.isbn].some(f => f.toLowerCase().includes(q)));
  }

  /** Supprime un livre s'il n'est pas actuellement emprunté. */
  function removeBook(lib, bookId) {
    if (isBorrowed(lib, bookId)) throw new Error('Suppression impossible : livre emprunté');
    lib.books = lib.books.filter(b => b.id !== bookId);
  }

  const api = { LOAN_DAYS, MAX_LOANS, DAY, createLibrary, addBook, addMember, borrow, giveBack,
                overdue, search, removeBook, isBorrowed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Library = api;
})(typeof window !== 'undefined' ? window : globalThis);
