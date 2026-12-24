import { Client, Industry, Planner } from './models';

export function matchesClientFilters(client: Client, search: string, industry: Industry | null): boolean {
  const text = search.trim().toLowerCase();
  const nameMatches = text === '' || client.name.toLowerCase().includes(text);
  const industryMatches = industry === null || client.industry === industry;
  return nameMatches && industryMatches;
}

export function plannerName(planner: Planner): string {
  return `${planner.firstName} ${planner.lastName}`;
}

export function websiteHref(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}
