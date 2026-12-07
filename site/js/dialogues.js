// Dialogues natifs (<dialog> + showModal) et annonces brèves (zone aria-live).
import { h } from './dom.js';
import { uid } from './contexte.js';

export function annoncer(texte, { erreur = false, duree = 3600 } = {}) {
  const zone = document.getElementById('annonces');
  if (!zone) return;
  const el = h('div', { class: ['annonce', erreur && 'erreur'], role: erreur ? 'alert' : 'status' }, texte);
  zone.append(el);
  setTimeout(() => el.remove(), duree);
  return el;
}

// Ouvre un dialogue modal et résout avec la valeur du bouton choisi ('' si fermé sans choisir).
export function ouvrirDialogue({ titre, corps = [], actions = [], plein = false, autofocusSur = null, surFermeture }) {
  return new Promise((resoudre) => {
    const ident = uid('dlg');
    const boutons = actions.map((a) => h('button', {
      type: 'button', class: ['bouton', a.cls], value: a.valeur, autofocus: a.valeur === autofocusSur ? true : null,
      onclick: async () => {
        if (a.avant && (await a.avant()) === false) return;
        dlg.close(a.valeur);
      },
    }, a.texte));
    const dlg = h('dialog', { class: plein ? 'plein' : null, 'aria-labelledby': `${ident}-t` },
      h('div', { class: 'dialogue-corps' }, h('h1', { id: `${ident}-t` }, titre), corps),
      h('div', { class: 'dialogue-actions' }, boutons));
    dlg.addEventListener('close', () => {
      const v = dlg.returnValue;
      dlg.returnValue = '';
      dlg.remove();
      if (surFermeture) surFermeture(v);
      resoudre(v);
    });
    document.body.append(dlg);
    dlg.showModal();
  });
}

export async function confirmer({ titre, texte, ok = 'Confirmer', annuler = 'Annuler', danger = false }) {
  const v = await ouvrirDialogue({
    titre,
    corps: (Array.isArray(texte) ? texte : [texte]).map((t) => (t instanceof Node ? t : h('p', t))),
    actions: [
      { valeur: 'non', texte: annuler },
      { valeur: 'oui', texte: ok, cls: danger ? 'danger plein' : 'principal' },
    ],
    autofocusSur: 'non',
  });
  return v === 'oui';
}

export async function informer({ titre, texte, ok = 'Compris' }) {
  await ouvrirDialogue({
    titre,
    corps: (Array.isArray(texte) ? texte : [texte]).map((t) => (t instanceof Node ? t : h('p', t))),
    actions: [{ valeur: 'ok', texte: ok, cls: 'principal' }],
    autofocusSur: 'ok',
  });
}
