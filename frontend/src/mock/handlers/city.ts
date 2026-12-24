/** What the front page may show to anyone: counts only, nothing about a person. */
import { isOpen } from '../engine/core';
import type { Route } from './router';

export const cityRoutes: Route[] = [
  [
    'GET',
    '/city/now',
    ({ s }) => ({
      freeAmbulances: s.ambulances.filter(
        (a) => a.onDuty && !s.cases.some((c) => isOpen(c) && c.ambulanceId === a.id),
      ).length,
      freeBeds: s.hospitals.reduce((n, h) => n + h.beds.filter((b) => b.state === 'free').length, 0),
      openCases: s.cases.filter(isOpen).length,
      reportsToCheck: s.reviews.filter((r) => r.decision === null || r.appealDecision === 'pending').length,
    }),
  ],
];
