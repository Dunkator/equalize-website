import { checkRecords, checkReferences, checkStarters, freeze, requireData } from './catalogue-validation.mjs';
import { apartmentCategories, apartmentEntries } from './apartment-catalogue.mjs';

export { VERSION } from './contract.mjs';

const priorities = ['before_move_in', 'first_night', 'first_week', 'later'];
const householdProfiles = ['solo', 'shared', 'family'];
const furnishingProfiles = ['furnished', 'unfurnished'];

checkRecords(apartmentEntries, apartmentCategories, 'apartment', 'title', true);
checkStarters(apartmentEntries);
for (const entry of apartmentEntries) {
  requireData(priorities.includes(entry.priority), `${entry.id}.priority`);
  requireData(['item', 'setup'].includes(entry.kind), `${entry.id}.kind`);
  requireData(typeof entry.essential === 'boolean', `${entry.id}.essential`);
  requireData(!entry.starter || entry.essential, `${entry.id}.starter`);
  requireData(entry.furnishing === undefined || furnishingProfiles.includes(entry.furnishing), `${entry.id}.furnishing`);
  if (entry.household !== undefined) checkReferences(entry.household, new Set(householdProfiles), `${entry.id}.household`);
}

export const apartmentCatalogue = freeze({
  categories: apartmentCategories, entries: apartmentEntries, priorities, householdProfiles, furnishingProfiles,
});
