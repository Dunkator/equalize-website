import { checkRecords, checkReferences, freeze, ids, label, requireData, unique } from './catalogue-validation.mjs';
import { shoppingCategories, shoppingItems, shoppingQuickAddIds, shoppingSource, shoppingStarters } from './shopping-catalogue.mjs';

export { VERSION } from './contract.mjs';

const shoppingIds = checkRecords(shoppingItems, shoppingCategories, 'shopping', 'label', false);
requireData(shoppingCategories.some(row => row.id === 'other'), 'shopping.categories.other');
const searchTerms = shoppingItems.flatMap(row => {
  const aliases = row.aliases ?? [];
  requireData(Array.isArray(aliases), `shopping.${row.id}.aliases`);
  return [row.label, ...aliases].map(term => row.categoryId + ':' + label(term, 100, `shopping.${row.id}`));
});
unique(searchTerms, 'shopping.categorySearchTerms');
checkReferences(shoppingSource.websiteItemIds, shoppingIds, 'shopping.websiteItemIds');
for (const [retired, current] of Object.entries(shoppingSource.mergedIds)) {
  requireData(!shoppingIds.has(retired) && shoppingIds.has(current), 'shopping.mergedIds');
}
ids(shoppingStarters, 'shopping.starters');
checkReferences(shoppingQuickAddIds, shoppingIds, 'shopping.quickAddIds');
for (const starter of shoppingStarters) {
  label(starter.label, 60, `shopping.${starter.id}.label`);
  checkReferences(starter.itemIds, shoppingIds, `shopping.${starter.id}.itemIds`);
}

export const shoppingCatalogue = freeze({
  categories: shoppingCategories, items: shoppingItems, quickAddIds: shoppingQuickAddIds,
  starters: shoppingStarters, source: shoppingSource,
});
