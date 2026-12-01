// The catalog owns role assignments, even for an imported and renamed NPC.
function mercenaryProfessionBadge(record) {
  const categories=globalThis.EBEROS_ZWISCHENFURT_NPC_SET_V1?.professionCategories;
  if(!record || !categories)return null;
  const entry=Object.entries(categories).find(([,category])=>category.roles.includes(record.roleKey));
  if(!entry)return null;
  const [key,category]=entry;
  return el('span',{class:'mercenary-profession', 'data-profession':key, text:category.label});
}
