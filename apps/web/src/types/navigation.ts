export type PageId =
  | 'home'
  | 'about'
  | 'technology'
  | 'navic'
  | 'maps'
  | 'developer'
  | 'roadmap'
  | 'open-source'
  | 'docs';

export interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
}

export const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { id: 'home', label: 'Home', shortLabel: 'Home' },
  { id: 'about', label: 'About JATAYU', shortLabel: 'About' },
  { id: 'technology', label: 'Technology', shortLabel: 'Tech' },
  { id: 'navic', label: 'NavIC', shortLabel: 'NavIC' },
  { id: 'maps', label: 'Maps', shortLabel: 'Maps' },
  { id: 'developer', label: 'Developer Platform', shortLabel: 'API' },
  { id: 'roadmap', label: 'Roadmap', shortLabel: 'Roadmap' },
  { id: 'open-source', label: 'Open Source', shortLabel: 'OSS' },
  { id: 'docs', label: 'Documentation', shortLabel: 'Docs' }
];
