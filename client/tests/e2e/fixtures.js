export const auditUser = {
  id: "audit-user",
  name: "Tekeste Audit",
  username: "tekeste_audit",
  email: "audit@example.invalid",
  city: "Addis Ababa",
  experience: "INTERMEDIATE",
  description: "A test profile for browser layout checks.",
  skills: ["React", "Node.js"],
  profileDetailsPromptPending: false,
};

export const auditOpportunities = [
  {
    id: "opportunity-offline-language",
    description:
      "We are building an offline-first Amharic learning app for young adults. The first release needs a small React Native client, a content sync service, and a review flow for community-submitted lessons. We are looking for two collaborators who can shape the product and ship a focused pilot with us.",
    experienceSought: "JUNIOR",
    city: "Addis Ababa",
    status: "OPEN",
    commentsEnabled: true,
    createdAt: "2026-12-19T10:00:00.000Z",
    owner: {
      id: "owner-selam",
      name: "Selamawit Bekele",
      username: "selam_bekele",
      primaryRole: "FRONTEND_DEVELOPER",
    },
    categories: ["MOBILE"],
    skillsSought: ["React Native", "TypeScript", "Product Design"],
    commentCount: 3,
  },
  {
    id: "opportunity-clinic-scheduler",
    description:
      "A lightweight appointment scheduler for neighborhood clinics, designed to work on older phones and unreliable connections. The API and booking flow are in place; next we need help refining the calendar and testing with clinic staff.",
    experienceSought: "INTERMEDIATE",
    city: "Dire Dawa",
    status: "OPEN",
    commentsEnabled: true,
    createdAt: "2026-12-17T15:30:00.000Z",
    owner: {
      id: "owner-dawit",
      name: "Dawit Tadesse",
      username: "dawitbuilds",
      primaryRole: "OTHER",
      customRole: "Community builder",
    },
    categories: ["WEB"],
    skillsSought: ["React", "Node.js", "Accessibility"],
    commentCount: 0,
  },
];

export const auditProfiles = [
  {
    id: "developer-mekdes",
    name: "Mekdes Alemu",
    username: "mekdescodes",
    city: "Addis Ababa",
    experience: "INTERMEDIATE",
    description:
      "Frontend developer focused on accessible interfaces and useful tools for local communities. Recently shipped a small inventory app with two neighborhood shops.",
    createdAt: "2026-12-19T08:00:00.000Z",
    skills: ["React", "TypeScript", "Accessibility", "Figma"],
  },
  {
    id: "developer-hana",
    name: "Hana Girma",
    username: "hanagirma",
    city: "Bahir Dar",
    experience: "JUNIOR",
    description:
      "Backend developer learning distributed systems while building civic data projects.",
    createdAt: "2026-12-17T08:00:00.000Z",
    skills: ["Node.js", "PostgreSQL", "Docker"],
  },
];

export async function useSignedOutState(page, { populated = false } = {}) {
  const dataByPath = {
    "/api/auth/me": { user: null },
    "/api/opportunities": {
      opportunities: populated ? auditOpportunities : [],
      hasMore: false,
      nextCursor: null,
    },
    "/api/profiles": { profiles: [], hasMore: false, nextCursor: null },
    "/api/opportunities/requests/statuses": { statuses: {} },
  };

  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(dataByPath[pathname] ?? {}),
    });
  });
}

export async function useSignedInState(
  page,
  {
    populated = false,
    opportunityFailureAttempts = 0,
    sourceFailureAttempts = {},
    sharedOpportunityId = "",
    collabspaceId = "",
  } = {},
) {
  const dataByPath = {
    "/api/auth/me": { user: auditUser },
    "/api/profiles/me": { profile: auditUser },
    "/api/opportunities": {
      opportunities: populated ? auditOpportunities : [],
      hasMore: false,
      nextCursor: null,
    },
    "/api/profiles": {
      profiles: populated ? auditProfiles : [],
      hasMore: false,
      nextCursor: null,
    },
    "/api/collabspaces": { collabspaces: [] },
    "/api/chat/conversations": { conversations: [] },
    "/api/chat/requests/incoming": { requests: [] },
    "/api/opportunities/mine": { opportunities: [] },
    "/api/opportunities/saved": { opportunities: [] },
    "/api/opportunities/requests": { requests: [] },
    "/api/opportunities/requests/incoming": { requests: [] },
    "/api/opportunities/requests/statuses": { statuses: {} },
    "/api/invitations": { invitations: [] },
    "/api/invitations/incoming": { invitations: [] },
    "/api/chat/notifications": { notifications: [] },
  };

  let opportunityAttempts = 0;
  const sourceAttempts = {};
  await page.route("**/api/**", async (route) => {
    const apiUrl = new URL(route.request().url());
    const allowedFailures = sourceFailureAttempts[apiUrl.pathname] ?? 0;
    if ((sourceAttempts[apiUrl.pathname] ?? 0) < allowedFailures) {
      sourceAttempts[apiUrl.pathname] =
        (sourceAttempts[apiUrl.pathname] ?? 0) + 1;
      await route.fulfill({
        status: 502,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Temporary request failure." } }),
      });
      return;
    }
    if (
      apiUrl.pathname === "/api/opportunities" &&
      opportunityAttempts < opportunityFailureAttempts
    ) {
      opportunityAttempts += 1;
      await route.fulfill({ status: 502, contentType: "text/html", body: "" });
      return;
    }
    const body = { ...(dataByPath[apiUrl.pathname] ?? {}) };
    if (
      sharedOpportunityId &&
      apiUrl.pathname === `/api/opportunities/${sharedOpportunityId}`
    ) {
      body.opportunity = auditOpportunities[0];
    }
    if (
      collabspaceId &&
      apiUrl.pathname === `/api/collabspaces/${collabspaceId}`
    ) {
      body.collabspace = {
        id: collabspaceId,
        name: "Audit Collabspace",
        memberships: [{ id: "audit-membership", user: auditUser, role: "OWNER" }],
      };
    }
    if (
      collabspaceId &&
      apiUrl.pathname === `/api/collabspaces/${collabspaceId}/taskboard`
    ) {
      body.milestones = [];
      body.members = [];
    }
    const hasDiscoverFilters = [...apiUrl.searchParams.values()].some(
      (value) => value.trim().length > 0,
    );
    if (populated && hasDiscoverFilters && apiUrl.pathname === "/api/opportunities") {
      body.opportunities = [];
    }
    if (populated && hasDiscoverFilters && apiUrl.pathname === "/api/profiles") {
      body.profiles = [];
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
}
