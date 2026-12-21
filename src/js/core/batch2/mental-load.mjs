import { checkRecords, checkStarters, freeze } from './catalogue-validation.mjs';
import { mentalLoadCategories, mentalLoadResponsibilities } from './mental-load-catalogue.mjs';

export { VERSION } from './contract.mjs';

checkRecords(mentalLoadResponsibilities, mentalLoadCategories, 'mentalLoad', 'title', true);
checkStarters(mentalLoadResponsibilities);

export const mentalLoadCatalogue = freeze({
  categories: mentalLoadCategories, responsibilities: mentalLoadResponsibilities,
});
