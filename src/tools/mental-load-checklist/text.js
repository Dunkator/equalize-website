export const stages = ['Notice', 'Plan', 'Complete'];
export const statuses = {
  unreviewed: 'Unreviewed',
  one_owner: 'One owner',
  shared: 'Shared',
  no_owner_agreed: 'No owner agreed',
  not_applicable: 'N/A'
};
export const count = n => n + (n === 1 ? ' responsibility' : ' responsibilities');
export const stageCount = n => n + (n === 1 ? ' stage' : ' stages');
export const sharedNote = 'A shared stage counts once overall and once for each participant.';
export const personLabel = (member, named) => named ? member.name : member.generic;
