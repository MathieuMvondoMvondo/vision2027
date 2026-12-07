// Audit automatique exécuté dans la page (débordements, cibles tactiles, contrastes, textes tronqués).
// Fonction autonome : passée telle quelle à page.evaluate().
export function auditPage() {
  const vw = document.documentElement.clientWidth;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const cx = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = (css) => {
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = '#000';
    cx.fillStyle = css;
    cx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const visible = (el) => {
    if (!el.checkVisibility || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const dansDefilement = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && p.scrollWidth > p.clientWidth + 1) return true;
      if (p.classList.contains('defile-x') || p.classList.contains('selecteur-mois')) return true;
    }
    return false;
  };
  const nom = (el) => {
    const t = (el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 50);
    return `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).join('.')}` : ''} « ${t} »`;
  };
  const debordements = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && !dansDefilement(el) && getComputedStyle(el).position !== 'fixed') debordements.push(`${nom(el)} [${Math.round(r.left)}→${Math.round(r.right)}]`);
  }
  // Cibles tactiles
  const cibles = [];
  const interactifs = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [tabindex="0"]';
  for (const el of document.querySelectorAll(interactifs)) {
    if (!visible(el) || el.classList.contains('vh') || el.classList.contains('evitement')) continue;
    if (el.matches('.defile-x, .apercu-texte')) continue; // zones de défilement focalisables, pas des cibles
    const r = el.getBoundingClientRect();
    if (r.width >= 44 && r.height >= 44) continue;
    const parent = el.parentElement?.closest('label, button, a[href]');
    if (parent && parent.getBoundingClientRect().height >= 44 && parent.getBoundingClientRect().width >= 44) continue;
    if (el.tagName === 'A' && el.closest('p, li') && !el.classList.length && getComputedStyle(el).display === 'inline') continue; // lien dans une phrase (exempté)
    cibles.push(`${nom(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  // Contrastes (texte vs fond composé en remontant l'arbre)
  const lum = ([r, g, b]) => {
    const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const fondDe = (el) => {
    const couches = [];
    for (let p = el; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.backgroundImage && s.backgroundImage !== 'none' && !p.matches('select, input[type=range]')) couches.push({ approx: true });
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) couches.push({ c });
      if (c[3] >= 0.999) break;
    }
    let base = rgba(getComputedStyle(document.documentElement).backgroundColor);
    if (base[3] < 1) base = [255, 255, 255, 1];
    let approx = false;
    for (const k of couches.reverse()) {
      if (k.approx) { approx = true; continue; }
      const [r, g, b, a] = k.c;
      base = [r * a + base[0] * (1 - a), g * a + base[1] * (1 - a), b * a + base[2] * (1 - a), 1];
    }
    return { fond: base, approx };
  };
  const contrastes = [];
  const vus = new Set();
  const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (marcheur.nextNode()) {
    const t = marcheur.currentNode;
    if (!t.textContent.trim()) continue;
    const el = t.parentElement;
    if (!el || vus.has(el) || el.closest('.vh, noscript, title, desc, style, script, option')) continue;
    vus.add(el);
    if (!visible(el)) continue;
    const s = getComputedStyle(el);
    let op = 1;
    for (let p = el; p; p = p.parentElement) op *= Number(getComputedStyle(p).opacity);
    const fg = rgba(el instanceof SVGElement ? (s.fill && s.fill !== 'none' ? s.fill : s.color) : s.color);
    const { fond, approx } = fondDe(el instanceof SVGElement ? el.closest('svg').parentElement : el);
    const a = fg[3] * op;
    const coul = [fg[0] * a + fond[0] * (1 - a), fg[1] * a + fond[1] * (1 - a), fg[2] * a + fond[2] * (1 - a)];
    const L1 = lum(coul), L2 = lum(fond);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const taille = parseFloat(s.fontSize);
    const gras = Number(s.fontWeight) >= 700;
    const seuil = taille >= 24 || (taille >= 18.66 && gras) ? 3 : 4.5;
    const desactive = el.closest('[disabled]');
    if (ratio < seuil && !desactive) contrastes.push(`${nom(el)} ${ratio.toFixed(2)} (seuil ${seuil})${approx ? ' approx.' : ''}`);
  }
  // Textes tronqués
  const tronques = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el) || el.closest('.vh')) continue;
    const s = getComputedStyle(el);
    if (s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) tronques.push(`${nom(el)} (ellipse)`);
    if (s.webkitLineClamp && s.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 2) tronques.push(`${nom(el)} (coupé à ${s.webkitLineClamp} lignes)`);
  }
  if (document.documentElement.scrollWidth > vw + 1 || window.innerWidth > vw + 1) debordements.unshift(`page : largeur ${document.documentElement.scrollWidth} px pour ${vw} px d'écran`);
  return { largeur: vw, hauteur: document.documentElement.scrollHeight, debordements, cibles, contrastes, tronques };
}
