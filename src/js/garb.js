/* Garb (v183): who wears what. Dude, 12 Dec 2026: 'the ladies need to look like ladies a bit more, there needs to be them too' and 'create a brand for the Garrows ... everybody affiliated
   to the Garrows, they've all got at least an emblem ... different types of workers'. Garrow & Kin: oxblood and gold, and the Garrow Ring on the breast of everyone they pay.
   Village.makeNpc asks Garb.apply(sp, name, role) before the body is built and Garb.after(m, name, role) once it is dressed. Women are drawn as women everywhere (kin.js, build 'woman'). */
const Garb = (() => {
  const OX = '#6a1622', OX2 = '#8a2230', GOLD = '#d8a840';
  const WOMEN = new Set(['Maren', 'Ada', 'Old Ivy', 'Ysolde', 'Marisol', 'Old Wren', 'Townswoman', 'Isla', 'Edda', 'Quill']);
  /* name > { build, body, accent, hair, garb, ring } */
  const WHO = {
    'Hob Garrow': { build: 'stout', body: OX, accent: GOLD, hair: '#d8d8dc', garb: 'garb4', tint: OX, ring: true },
    'Rook': { build: 'slim', body: OX2, accent: GOLD, hair: '#2a1a12', garb: 'garb2', tint: OX2, ring: true },
    'Warden Crale': { build: 'man', body: OX, accent: '#3a2a20', garb: 'garb1', tint: OX, ring: true },
    'Tobin': { build: 'man', body: '#6a5a44', accent: OX, garb: 'garb0', tint: '#6a5a44', ring: true },
    'Maren': { build: 'woman', body: '#4a6a7a', accent: '#c9a070', hair: '#8a3a1a', garb: 'garb5', tint: '#4a6a7a' },
    'Ada': { build: 'woman', body: '#c9b28a', accent: '#f2ead8', hair: '#b8862e', garb: 'garb3', tint: '#c9b28a' },
    'Old Ivy': { build: 'woman', body: '#6a5a7a', accent: '#d8d0c0', hair: '#e8e8ec', garb: 'garb1', tint: '#6a5a7a' },
    'Townswoman': { build: 'woman', body: '#7a5a3a', garb: 'garb5', tint: '#7a5a3a' },
    'Doctor Pell': { build: 'slim', body: '#2f3a4a', accent: '#e8e0d0', hair: '#4a4a52', garb: 'garb1', tint: '#2f3a4a' },
    'Pip': { build: 'slim', body: '#6a7a4a', hair: '#b8862e' },
  };
  function key(name) { if (!name) return null; if (WHO[name]) return name; if (name.startsWith('Rook')) return 'Rook'; return null; }
  function woman(name) { return !!name && ([...WOMEN].some(w => name === w || name.startsWith(w + ' ') || name.endsWith(' ' + w))); }
  function apply(sp, name, role) { const k = key(name), o = k && WHO[k]; if (woman(name)) { sp.build = 'woman'; if (sp.hairVar == null || sp.hairVar < 2) sp.hairVar = 3; }
    if (!o) return; if (o.build) sp.build = o.build; if (o.body) sp.colors.body = o.body; if (o.accent) sp.colors.accent = o.accent; if (o.hair) sp.hair = o.hair; }
  function after(m, name, role) { const k = key(name), o = k && WHO[k]; if (!o) return; try { if (o.garb) KIN.decorate(m, o.garb, o.tint); if (o.ring) KIN.decorate(m, 'garrowring'); } catch (e) { console.warn('garb:', e.message); } }
  function dress() {} /* kept for callers from v182: dressing now happens as the person is made */
  const has = (name) => !!(key(name) && WHO[key(name)].garb);
  return { apply, after, dress, woman, has, OX, GOLD };
})();
