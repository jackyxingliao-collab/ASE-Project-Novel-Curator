// Pure functions. The product, baseline and added IDs stay on device.
export function supportedLanguage(saved, catalogue) {
  return typeof saved === 'string' && catalogue.some(novel => novel.language === saved) ? saved : '';
}

export function eligible(n,p) {
  return (!p.language || n.language === p.language)
    && !n.genres.some(v=>p.hardGenres.includes(v)) && !n.tags.some(v=>p.hardTags.includes(v));
}
export function deck(novels,s,revisit=false) {
  const pool=novels.filter(n=>eligible(n,s.preferences) && !s.read.includes(n.id) && !s.shortlist.includes(n.id));
  const fresh=pool.filter(n=>!s.skipped.includes(n.id));
  return fresh.length || !revisit ? fresh : pool;
}
export function picker(product,visit) {
  return [...new Set(product.shortlist)].filter(x=>visit.added.includes(x) && !visit.baseline.includes(x));
}
export function select(draft,id) {
  if(id===draft.selectedId) return draft;
  return {...draft,selectedId:id,answers:{...draft.answers,q2:null,q3:null}};
}
export function finish(product,visit,draft) {
  const answers={...draft.answers};
  const yes=answers.q1==='Yes', selectedId=yes?draft.selectedId:null;
  const match=!yes?'na':!selectedId?'missing':picker(product,visit).includes(selectedId)?'verified':'mismatch';
  if(!selectedId) answers.q2=answers.q3=null;
  return {studyId:visit.studyId,finished:true,selectedId,match,answers};
}
