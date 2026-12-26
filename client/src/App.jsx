import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Bell, Bookmark, Grid2X2, MessageCircle, UserRound, X } from "lucide-react";
import DiscoverPage from "./pages/DiscoverPage.jsx";
import { emptyOpportunityForm, emptyProfileFields } from "./constants.js";
import { AppSidebar } from "./components/layout.jsx";
import {
  OptionalProfileFields,
  ProfileOnboardingDialog,
} from "./components/profiles.jsx";
import { readPendingRegistration } from "./pending-registration.js";
import {
  CommentsDialog,
  OpportunityComposer,
} from "./components/opportunities.jsx";
import {
  Button,
  ModalCloseButton,
  ModalFooter,
  ModalHeader,
} from "./components/ui.jsx";
import { useDialogA11y } from "./hooks/useDialogA11y.js";

const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));
const ChatPage = lazy(() => import("./pages/ChatPage.jsx"));
const CollabspacesPage = lazy(() => import("./pages/CollabspacesPage.jsx"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage.jsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));

const registrationFields = [
  {
    name: "name",
    label: "Full name",
    type: "text",
    autoComplete: "name",
    maxLength: 100,
  },
  {
    name: "username",
    label: "Username",
    type: "text",
    autoComplete: "username",
    minLength: 4,
    maxLength: 20,
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    autoComplete: "email",
    maxLength: 254,
  },
];

const authPromptContent = {
  collabspaces: {
    title: "Build together",
    description:
      "Create a workspace and team up with other developers on real projects.",
    icon: "grid",
  },
  chat: {
    title: "Start a conversation",
    description: "Message developers and project owners directly.",
    icon: "message",
  },
  save: {
    title: "Keep it for later",
    description: "Save opportunities and come back when you’re ready.",
    icon: "bookmark",
  },
  comment: {
    title: "Join the discussion",
    description: "Ask questions and connect with the person who posted.",
    icon: "message",
  },
  profile: {
    title: "Show what you build",
    description: "Create a profile so teams can find you and see your skills.",
    icon: "profile",
  },
  notifications: {
    title: "Stay in the loop",
    description: "Get notified when someone replies or invites you to a project.",
    icon: "bell",
  },
};

function AuthPromptIcon({ name }) {
  const icons = {
    grid: Grid2X2,
    message: MessageCircle,
    bookmark: Bookmark,
    profile: UserRound,
    bell: Bell,
  };
  const Icon = icons[name] ?? Bell;
  return <Icon className="size-6" aria-hidden="true" focusable="false" strokeWidth={1.8} />;
}

function readDiscoverUrlState() {
  const params = new URLSearchParams(window.location.search);
  return {
    tab: params.get("tab") === "developers" ? "developers" : "opportunities",
    query: "",
  };
}

const APP_PATHS = {
  discover: "/discover",
  messages: "/messages",
  collabspaces: "/collabspaces",
  profile: "/profile",
  notifications: "/notifications",
  settings: "/settings",
  opportunities: "/opportunities",
};

const LEGACY_APP_PATHS = new Map([
  ["/", APP_PATHS.discover],
  ["/chat", APP_PATHS.messages],
]);

function getCanonicalAppPath(pathname) {
  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";
  return LEGACY_APP_PATHS.get(normalizedPathname) ?? normalizedPathname;
}

function normalizeAppPath() {
  const pathname = window.location.pathname;
  const canonicalPath = getCanonicalAppPath(pathname);

  if (window.location.pathname !== canonicalPath) {
    window.history.replaceState(
      window.history.state,
      "",
      `${canonicalPath}${window.location.search}${window.location.hash}`,
    );
  }

}

function readAppRoute() {
  const pathname = getCanonicalAppPath(window.location.pathname);
  const searchParams = new URLSearchParams(window.location.search);
  const chatConversationId = searchParams.get("conversation") ?? "";
  const profileMatch = pathname.match(/^\/profile\/([^/]+)$/);
  const opportunityMatch = pathname.match(/^\/opportunities\/([^/]+)$/);
  const collabspaceMatch = pathname.match(/^\/collabspaces(?:\/([^/]+))?$/);

  if (pathname === "/forgot-password") {
    return { page: "auth", authMode: "forgot-password", resetToken: "" };
  }
  if (pathname === "/reset-password") {
    return {
      page: "auth",
      authMode: "reset-password",
      resetToken: searchParams.get("token") ?? "",
    };
  }

  if (pathname === APP_PATHS.discover) {
    return { page: "discover", publicUsername: "", sharedOpportunityId: "" };
  }

  if (pathname === APP_PATHS.profile) {
    return {
      page: "profile",
      publicUsername: "",
      sharedOpportunityId: "",
    };
  }

  if (pathname === APP_PATHS.messages) {
    return { page: "chat", publicUsername: "", sharedOpportunityId: "", chatConversationId };
  }

  if (pathname === APP_PATHS.notifications) {
    return { page: "notifications", publicUsername: "", sharedOpportunityId: "" };
  }

  if (pathname === APP_PATHS.settings) {
    return {
      page: "settings",
      publicUsername: "",
      sharedOpportunityId: "",
      settingsSection:
        window.location.hash === "#password"
          ? "password"
          : window.location.hash === "#account"
            ? "account"
            : "menu",
    };
  }

  if (collabspaceMatch) {
    try {
      return {
        page: "collabspaces",
        publicUsername: "",
        sharedOpportunityId: "",
        collabspaceId: collabspaceMatch[1] ? decodeURIComponent(collabspaceMatch[1]) : "",
      };
    } catch {
      return { page: "not-found", publicUsername: "", sharedOpportunityId: "" };
    }
  }

  if (profileMatch) {
    try {
      return {
        page: "public-profile",
        publicUsername: decodeURIComponent(profileMatch[1]),
        sharedOpportunityId: "",
      };
    } catch {
      return { page: "not-found", publicUsername: "", sharedOpportunityId: "" };
    }
  }

  if (opportunityMatch) {
    try {
      return {
        page: "discover",
        publicUsername: "",
        sharedOpportunityId: decodeURIComponent(opportunityMatch[1]),
      };
    } catch {
      return { page: "not-found", publicUsername: "", sharedOpportunityId: "" };
    }
  }

  return { page: "not-found", publicUsername: "", sharedOpportunityId: "" };
}

function writeDiscoverUrlState(tab, historyMethod = "replaceState", pathname) {
  const url = new URL(window.location.href);
  if (pathname) url.pathname = pathname;
  if (tab === "developers") url.searchParams.set("tab", "developers");
  else url.searchParams.delete("tab");
  url.searchParams.delete("q");

  window.history[historyMethod](
    window.history.state,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
}

function getDiscoverRequestKey(query, filters) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (filters.skill.trim()) params.set("skill", filters.skill.trim());
  if (filters.city.trim()) params.set("city", filters.city.trim());
  if (filters.experience) params.set("experience", filters.experience);
  if (filters.role) params.set("role", filters.role);
  return params.toString();
}

function getDiscoverRequestParams(query, filters, cursor) {
  const params = new URLSearchParams(getDiscoverRequestKey(query, filters));
  if (cursor) params.set("cursor", cursor);
  return params;
}

const emptyDiscoverFilters = {
  skill: "",
  city: "",
  experience: "",
  role: "",
};

// Retries once after a short delay if the first attempt is a network failure or
// returns an empty body (which happens when the dev server proxies a request
// before Express has finished starting up).
async function fetchWithRetry(url, options) {
  let response;
  try {
    response = await fetch(url, options);
    // Vite proxy returns an HTML error page or empty body when the backend is
    // not yet ready. Treat a non-JSON content-type as a transient failure.
    const ct = response.headers.get("content-type") ?? "";
    if (!ct.includes("application/json") && !response.ok) throw new Error("not ready");
  } catch {
    await new Promise((resolve) => window.setTimeout(resolve, 400));
    try {
      response = await fetch(url, options);
    } catch (error) {
      if (!error.response) throw error;
      response = error.response;
    }
  }
  return response;
}

async function readApiJson(response, fallbackMessage) {
  try {
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message ?? fallbackMessage);
    }
    return result;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(fallbackMessage, { cause: error });
    }
    throw error;
  }
}

function App() {
  const [initialRoute] = useState(readAppRoute);
  const [pendingRegistrationOnLoad] = useState(readPendingRegistration);
  const [initialDiscoverUrl] = useState(readDiscoverUrlState);
  const [publicUsername, setPublicUsername] = useState(
    initialRoute.publicUsername,
  );
  const [sharedOpportunityId, setSharedOpportunityId] = useState(
    initialRoute.sharedOpportunityId,
  );
  const [page, setPage] = useState(initialRoute.page);
  const [isMobileAuthOpen, setIsMobileAuthOpen] = useState(false);
  const [isMobileAuthClosing, setIsMobileAuthClosing] = useState(false);
  const mobileAuthDialogRef = useRef(null);
  const mobileAuthCloseTimerRef = useRef(null);
  const [settingsSection, setSettingsSection] = useState(
    initialRoute.settingsSection ?? "account",
  );
  const [requestedCollabspaceId, setRequestedCollabspaceId] = useState(initialRoute.collabspaceId ?? "");
  const [mode, setMode] = useState(
    pendingRegistrationOnLoad &&
    !initialRoute.resetToken &&
    (!initialRoute.authMode || initialRoute.authMode === "register")
      ? "register"
      : (initialRoute.authMode ?? "register"),
  );
  const [passwordResetToken] = useState(initialRoute.resetToken ?? "");

  useEffect(() => {
    const authTitles = {
      login: "Sign in",
      register: "Create account",
      "forgot-password": "Reset password",
      "reset-password": "Choose a new password",
      "password-reset-complete": "Password updated",
    };
    let pageTitle;

    if (isMobileAuthOpen || page === "auth") {
      pageTitle = authTitles[mode] ?? "Account";
    } else if (page === "public-profile") {
      pageTitle = `@${publicUsername}`;
    } else if (page === "settings") {
      pageTitle =
        settingsSection === "menu"
          ? "Settings"
          : settingsSection === "password"
            ? "Password"
            : "Account settings";
    } else if (page === "discover" && sharedOpportunityId) {
      pageTitle = "Opportunity";
    } else {
      pageTitle =
        {
          profile: "Profile",
          discover: "Discover",
          chat: "Messages",
          collabspaces: "Collabspaces",
          notifications: "Notifications",
          "not-found": "Page not found",
        }[page] ?? "EthioDev";
    }

    document.title = `${pageTitle} | EthioDev`;
  }, [
    isMobileAuthOpen,
    mode,
    page,
    publicUsername,
    settingsSection,
    sharedOpportunityId,
  ]);
  const [registration, setRegistration] = useState(() => ({
    name: "",
    username: "",
    email: pendingRegistrationOnLoad?.email ?? "",
    password: "",
  }));
  const [credentials, setCredentials] = useState({
    identifier: "",
    password: "",
  });
  const [googleUsername, setGoogleUsername] = useState("");
  const [profileDetails, setProfileDetails] = useState(emptyProfileFields);
  const [profileData, setProfileData] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [opportunitiesLoading, setOpportunitiesLoading] = useState(true);
  const [opportunitiesLoadedQuery, setOpportunitiesLoadedQuery] =
    useState(null);
  const [opportunitiesError, setOpportunitiesError] = useState("");
  const [opportunitiesRetry, setOpportunitiesRetry] = useState(0);
  const [nextOpportunityCursor, setNextOpportunityCursor] = useState(null);
  const [hasMoreOpportunities, setHasMoreOpportunities] = useState(false);
  const [isLoadingMoreOpportunities, setIsLoadingMoreOpportunities] =
    useState(false);
  const [loadMoreOpportunitiesError, setLoadMoreOpportunitiesError] =
    useState("");
  const [discoverTab, setDiscoverTab] = useState(initialDiscoverUrl.tab);
  const [discoverFilters, setDiscoverFilters] = useState(emptyDiscoverFilters);
  const [areDiscoverFiltersOpen, setAreDiscoverFiltersOpen] = useState(false);
  const [debouncedDiscoverFilters, setDebouncedDiscoverFilters] =
    useState(emptyDiscoverFilters);
  const [discoverQuery, setDiscoverQuery] = useState(initialDiscoverUrl.query);
  const [debouncedDiscoverQuery, setDebouncedDiscoverQuery] = useState(
    initialDiscoverUrl.query,
  );
  const latestDiscoverQuery = useRef(
    getDiscoverRequestKey(initialDiscoverUrl.query, emptyDiscoverFilters),
  );
  const [developers, setDevelopers] = useState([]);
  const [developersLoading, setDevelopersLoading] = useState(
    initialDiscoverUrl.tab === "developers",
  );
  const [developersError, setDevelopersError] = useState("");
  const [developersRetry, setDevelopersRetry] = useState(0);
  const [developersLoadedQuery, setDevelopersLoadedQuery] = useState(null);
  const [nextDeveloperCursor, setNextDeveloperCursor] = useState(null);
  const [hasMoreDevelopers, setHasMoreDevelopers] = useState(false);
  const [isLoadingMoreDevelopers, setIsLoadingMoreDevelopers] = useState(false);
  const [loadMoreDevelopersError, setLoadMoreDevelopersError] = useState("");
  const activeDiscoverFilterCount =
    Object.values(discoverFilters).filter(Boolean).length;
  const [sharedOpportunity, setSharedOpportunity] = useState(null);
  const [sharedOpportunityLoading, setSharedOpportunityLoading] = useState(
    Boolean(initialRoute.sharedOpportunityId),
  );
  const [sharedOpportunityError, setSharedOpportunityError] = useState("");
  const [sharedOpportunityRetry, setSharedOpportunityRetry] = useState(0);
  const [myOpportunities, setMyOpportunities] = useState([]);
  const [myOpportunitiesLoading, setMyOpportunitiesLoading] = useState(
    initialRoute.page === "profile" || initialRoute.page === "public-profile",
  );
  const [myOpportunitiesError, setMyOpportunitiesError] = useState("");
  const [myOpportunitiesRetry, setMyOpportunitiesRetry] = useState(0);
  const [savedOpportunities, setSavedOpportunities] = useState([]);
  const [savedOpportunitiesUserId, setSavedOpportunitiesUserId] = useState("");
  const [savedOpportunitiesError, setSavedOpportunitiesError] = useState("");
  const [savedOpportunitiesRetry, setSavedOpportunitiesRetry] = useState(0);
  const [outgoingCollaborationRequests, setOutgoingCollaborationRequests] = useState([]);
  const [outgoingCollaborationRequestsUserId, setOutgoingCollaborationRequestsUserId] = useState("");
  const [outgoingCollaborationRequestsLoading, setOutgoingCollaborationRequestsLoading] = useState(false);
  const [outgoingCollaborationRequestsError, setOutgoingCollaborationRequestsError] = useState("");
  const [outgoingRequestsRetry, setOutgoingRequestsRetry] = useState(0);
  const [sendingCollaborationOpportunityId, setSendingCollaborationOpportunityId] = useState("");
  const [profileTab, setProfileTab] = useState("opportunities");
  const [profileChatRequest, setProfileChatRequest] = useState({ username: "", status: "NONE", direction: "" });
  const [isSendingChatRequest, setIsSendingChatRequest] = useState(false);
  const [shareCopiedOpportunityId, setShareCopiedOpportunityId] = useState("");
  const [profileForm, setProfileForm] = useState({
    name: "",
    username: "",
    ...emptyProfileFields,
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [opportunityForm, setOpportunityForm] = useState(emptyOpportunityForm);
  const [opportunitySkillDraft, setOpportunitySkillDraft] = useState("");
  const [editingOpportunityId, setEditingOpportunityId] = useState(null);
  const [opportunityReturnPage, setOpportunityReturnPage] =
    useState("discover");
  const [profileLoadFailed, setProfileLoadFailed] = useState(false);
  const [profileLoadRetry, setProfileLoadRetry] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState(() => {
    const authError = new URLSearchParams(window.location.search).get(
      "authError",
    );
    if (authError === "cancelled") return "Google sign-in was cancelled.";
    return authError ? "Google sign-in could not be completed. Try again." : "";
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionCheckError, setSessionCheckError] = useState("");
  const [sessionCheckRetry, setSessionCheckRetry] = useState(0);
  const [user, setUser] = useState(null);
  const [collaborationRequestStatusSnapshot, setCollaborationRequestStatusSnapshot] = useState({ userId: "", statuses: new Map() });
  const collaborationRequestStatuses = collaborationRequestStatusSnapshot.userId === user?.id
    ? collaborationRequestStatusSnapshot.statuses
    : new Map();
  const [chatAlertToast, setChatAlertToast] = useState(null);
  const [requestedChatConversationId, setRequestedChatConversationId] = useState(initialRoute.chatConversationId ?? "");
  const seenChatAlerts = useRef(new Set());
  const updateChatConversationUrl = useCallback((conversationId, historyMethod = "pushState") => {
    const url = new URL(window.location.href);
    url.pathname = APP_PATHS.messages;
    url.search = "";
    url.hash = "";
    if (conversationId) url.searchParams.set("conversation", conversationId);
    const nextUrl = `${url.pathname}${url.search}`;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history[historyMethod](window.history.state, "", nextUrl);
    }
    setRequestedChatConversationId(conversationId);
  }, []);
  const [isOpportunityComposerOpen, setIsOpportunityComposerOpen] =
    useState(false);
  const [authPromptType, setAuthPromptType] = useState("");
  const authPromptCloseRef = useRef(null);
  const authPromptReturnFocusRef = useRef(null);
  const authPromptShouldRestoreFocusRef = useRef(true);
  const [activeCommentsOpportunity, setActiveCommentsOpportunity] =
    useState(null);
  const [pendingDeleteOpportunity, setPendingDeleteOpportunity] =
    useState(null);
  const [isDeletingOpportunity, setIsDeletingOpportunity] = useState(false);
  const [deleteOpportunityError, setDeleteOpportunityError] = useState("");
  const [pendingCompleteOpportunity, setPendingCompleteOpportunity] =
    useState(null);
  const [isCompletingOpportunity, setIsCompletingOpportunity] = useState(false);
  const [completeOpportunityError, setCompleteOpportunityError] = useState("");

  function openAuthPrompt(type) {
    authPromptReturnFocusRef.current = document.activeElement;
    authPromptShouldRestoreFocusRef.current = true;
    setAuthPromptType(type);
  }

  function closeAuthPrompt(restoreFocus = true) {
    authPromptShouldRestoreFocusRef.current = restoreFocus;
    setAuthPromptType("");
  }

  useEffect(() => {
    if (!authPromptType || user) return undefined;

    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusCloseButton = requestAnimationFrame(() => {
      authPromptCloseRef.current?.focus();
    });
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        authPromptShouldRestoreFocusRef.current = true;
        setAuthPromptType("");
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = document.getElementById("join-prompt-dialog");
      const focusableElements = dialog?.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(focusCloseButton);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      if (authPromptShouldRestoreFocusRef.current) {
        requestAnimationFrame(() => {
          const returnFocusTarget = authPromptReturnFocusRef.current;
          if (returnFocusTarget?.isConnected) returnFocusTarget.focus();
        });
      }
    };
  }, [authPromptType, user]);

  useEffect(() => {
    function dismissMenusOnClick(event) {
      const clickedMenu = event.target?.closest?.("details");
      const clickedSummary = event.target?.closest?.("summary");
      document.querySelectorAll("details[open]").forEach((menu) => {
        if (menu !== clickedMenu || !clickedSummary) menu.open = false;
      });
    }

    function dismissMenusOnEscape(event) {
      if (event.key !== "Escape") return;
      const openMenus = [...document.querySelectorAll("details[open]")];
      if (!openMenus.length) return;
      openMenus.forEach((menu) => { menu.open = false; });
      openMenus.at(-1)?.querySelector("summary")?.focus();
      event.preventDefault();
    }

    document.addEventListener("click", dismissMenusOnClick);
    document.addEventListener("keydown", dismissMenusOnEscape);
    return () => {
      document.removeEventListener("click", dismissMenusOnClick);
      document.removeEventListener("keydown", dismissMenusOnEscape);
    };
  }, []);

  useEffect(() => {
    if (!user?.id || isCheckingSession) return undefined;
    let active = true;
    let isPolling = false;
    const pollChatAlerts = async () => {
      if (isPolling) return;
      isPolling = true;
      try {
        const response = await fetch("/api/chat/notifications/chat-alert");
        if (!response.ok) return;
        const { notification } = await response.json();
        if (!active || !notification || seenChatAlerts.current.has(notification.id)) return;
        seenChatAlerts.current.add(notification.id);
        setChatAlertToast(notification);
        if (notification.type === "COLLABORATION_REQUEST_ACCEPTED") {
          setOutgoingCollaborationRequests((current) => current.map((request) => (
            request.id === notification.request?.id ? { ...request, status: "ACCEPTED" } : request
          )));
          if (notification.request?.opportunityId) {
            setCollaborationRequestStatusSnapshot((current) => ({
              userId: user.id,
              statuses: new Map(current.userId === user.id ? current.statuses : []).set(notification.request.opportunityId, "ACCEPTED"),
            }));
          }
        }
        await fetch(`/api/chat/notifications/${encodeURIComponent(notification.id)}/read`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
      } catch {
        // Keep polling; a temporary alert failure should not interrupt the app.
      } finally {
        isPolling = false;
      }
    };
    pollChatAlerts();
    const intervalId = window.setInterval(pollChatAlerts, 10000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [user?.id, isCheckingSession]);

  useEffect(() => {
    if (!chatAlertToast) return undefined;
    const timeoutId = window.setTimeout(() => setChatAlertToast(null), 8000);
    return () => window.clearTimeout(timeoutId);
  }, [chatAlertToast]);

  useEffect(() => {
    let active = true;
    if (!user?.id || isCheckingSession) return undefined;
    fetch("/api/opportunities/requests/statuses")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? "Could not check pending requests.");
        if (active) setCollaborationRequestStatusSnapshot({
          userId: user.id,
          statuses: new Map((result.requests ?? []).map(({ opportunityId, status }) => [opportunityId, status])),
        });
      })
      .catch(() => {
        if (active) setCollaborationRequestStatusSnapshot({ userId: user.id, statuses: new Map() });
      });
    return () => { active = false; };
  }, [user?.id, isCheckingSession]);

  useEffect(() => {
    normalizeAppPath();
  }, []);

  useEffect(() => {
    writeDiscoverUrlState(initialDiscoverUrl.tab);
  }, [initialDiscoverUrl.tab]);

  useEffect(() => {
    if (
      !isOpportunityComposerOpen &&
      !activeCommentsOpportunity &&
      !pendingDeleteOpportunity &&
      !pendingCompleteOpportunity
    )
      return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [
    isOpportunityComposerOpen,
    activeCommentsOpportunity,
    pendingDeleteOpportunity,
    pendingCompleteOpportunity,
  ]);

  useEffect(() => {
    if (!isOpportunityComposerOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !isSubmitting)
        setIsOpportunityComposerOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpportunityComposerOpen, isSubmitting]);

  useEffect(() => {
    if (!pendingDeleteOpportunity) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !isDeletingOpportunity)
        setPendingDeleteOpportunity(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [pendingDeleteOpportunity, isDeletingOpportunity]);

  useEffect(() => {
    if (!pendingCompleteOpportunity) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !isCompletingOpportunity)
        setPendingCompleteOpportunity(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [pendingCompleteOpportunity, isCompletingOpportunity]);

  useEffect(() => {
    let isCurrent = true;
    const url = new URL(window.location.href);
    if (url.searchParams.has("authError")) {
      url.searchParams.delete("authError");
      window.history.replaceState(
        {},
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }
    if (url.pathname === "/reset-password" && url.searchParams.has("token")) {
      url.searchParams.delete("token");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    }
    async function checkSession() {
      let isAuthenticated = false;
      try {
        let response;
        try {
          response = await fetch("/api/auth/me");
        } catch {
          await new Promise((resolve) => window.setTimeout(resolve, 350));
          response = await fetch("/api/auth/me");
        }
        if (response.ok) {
          const result = await response.json();
          if (isCurrent) {
            setUser(result.user);
            isAuthenticated = Boolean(result.user);
          }
        } else if (response.status !== 401) {
          throw new Error("Could not verify your sign-in.");
        }
      } catch {
        if (isCurrent) {
          setSessionCheckError(
            "Could not check your sign-in. Check your connection and try again.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsCheckingSession(false);
          if (initialRoute.page === "settings" && !isAuthenticated) {
            setMode("login");
            setPage("auth");
          }
        }
      }
    }
    void checkSession();

    return () => {
      isCurrent = false;
    };
  }, [initialRoute.page, sessionCheckRetry]);

  useEffect(() => {
    const isPublicProfile = page === "public-profile";
    const isOwnProfilePage = page === "profile" || page === "settings";
    if (!isPublicProfile && !isOwnProfilePage) return;
    if (isOwnProfilePage && (!user?.username || user.profileDetailsPromptPending))
      return;

    let isCurrent = true;
    const viewingOwnProfile = user?.username === publicUsername;
    const endpoint =
      isPublicProfile && !viewingOwnProfile
        ? `/api/profiles/u/${encodeURIComponent(publicUsername)}`
        : "/api/profiles/me";

    fetchWithRetry(endpoint)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(result.error?.message ?? "Could not load profile.");
        if (!isCurrent) return;

        setProfileLoadFailed(false);
        setProfileData(result.profile);
        setProfileForm({
          name: result.profile.name,
          username: result.profile.username,
          city: result.profile.city ?? "",
          primaryRole: result.profile.primaryRole ?? "",
          customRole: result.profile.customRole ?? "",
          experience: result.profile.experience ?? "",
          skills: result.profile.skills.join(", "),
          description: result.profile.description ?? "",
        });
      })
      .catch((error) => {
        if (isCurrent) {
          setProfileLoadFailed(true);
          setMessage(error.message);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [
    page,
    profileLoadRetry,
    publicUsername,
    user?.id,
    user?.username,
    user?.profileDetailsPromptPending,
  ]);

  useEffect(() => {
    const syncAppStateFromUrl = () => {
      normalizeAppPath();
      const route = readAppRoute();
      const nextState = readDiscoverUrlState();
      setMessage("");
      setPage(route.page);
      setSettingsSection(route.settingsSection ?? "account");
      setRequestedCollabspaceId(route.collabspaceId ?? "");
      setRequestedChatConversationId(route.chatConversationId ?? "");
      setPublicUsername(route.publicUsername);
      setSharedOpportunityId(route.sharedOpportunityId);
      setSharedOpportunity(null);
      setSharedOpportunityLoading(Boolean(route.sharedOpportunityId));
      setSharedOpportunityError("");
      setProfileData(null);
      setProfileLoadFailed(false);
      latestDiscoverQuery.current = getDiscoverRequestKey(
        nextState.query,
        emptyDiscoverFilters,
      );
      setDiscoverTab(nextState.tab);
      setDiscoverFilters(emptyDiscoverFilters);
      setDebouncedDiscoverFilters(emptyDiscoverFilters);
      setDiscoverQuery(nextState.query);
      setDebouncedDiscoverQuery(nextState.query);
      if (route.page === "discover" && !route.sharedOpportunityId) {
        if (nextState.tab === "opportunities") setOpportunitiesLoading(true);
        else {
          setDevelopersLoadedQuery(null);
          setDevelopersLoading(true);
          setNextDeveloperCursor(null);
          setHasMoreDevelopers(false);
          setIsLoadingMoreDevelopers(false);
          setLoadMoreDevelopersError("");
        }
      }
      if (route.page === "profile" || route.page === "public-profile") {
        setMyOpportunities([]);
        setMyOpportunitiesLoading(true);
        setMyOpportunitiesError("");
      }
    };

    window.addEventListener("popstate", syncAppStateFromUrl);
    return () => window.removeEventListener("popstate", syncAppStateFromUrl);
  }, []);

  useEffect(() => {
    if (page !== "discover" || sharedOpportunityId) return undefined;

    const timeoutId = window.setTimeout(() => {
      const query = discoverQuery.trim().slice(0, 100);
      setDebouncedDiscoverQuery(query);
      setDebouncedDiscoverFilters(discoverFilters);
      latestDiscoverQuery.current = getDiscoverRequestKey(
        query,
        discoverFilters,
      );
      writeDiscoverUrlState(discoverTab);
    }, 250);
    return () => window.clearTimeout(timeoutId);
  }, [discoverQuery, discoverTab, discoverFilters, page, sharedOpportunityId]);

  useEffect(() => {
    if (page !== "discover" || discoverTab !== "opportunities")
      return undefined;

    let isCurrent = true;

    const requestKey = getDiscoverRequestKey(
      debouncedDiscoverQuery,
      debouncedDiscoverFilters,
    );
    const params = getDiscoverRequestParams(
      debouncedDiscoverQuery,
      debouncedDiscoverFilters,
    );
    fetchWithRetry(`/api/opportunities${params.size ? `?${params.toString()}` : ""}`)
      .then(async (response) => {
        const result = await readApiJson(response, "Could not load opportunities. Try again.");
        if (isCurrent) {
          setOpportunities(Array.isArray(result.opportunities) ? result.opportunities : []);
          setOpportunitiesError("");
          setOpportunitiesLoadedQuery(requestKey);
          setNextOpportunityCursor(result.nextCursor ?? null);
          setHasMoreOpportunities(Boolean(result.hasMore));
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setOpportunitiesError(
            error.message || "Could not load opportunities. Try again.",
          );
        }
      })
      .finally(() => {
        if (isCurrent) setOpportunitiesLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [
    page,
    discoverTab,
    opportunitiesRetry,
    debouncedDiscoverQuery,
    debouncedDiscoverFilters,
  ]);

  useEffect(() => {
    if (
      page !== "discover" ||
      discoverTab !== "developers" ||
      developersLoadedQuery ===
        getDiscoverRequestKey(debouncedDiscoverQuery, debouncedDiscoverFilters)
    )
      return undefined;

    let isCurrent = true;

    const requestKey = getDiscoverRequestKey(
      debouncedDiscoverQuery,
      debouncedDiscoverFilters,
    );
    const params = getDiscoverRequestParams(
      debouncedDiscoverQuery,
      debouncedDiscoverFilters,
    );
    fetchWithRetry(`/api/profiles${params.size ? `?${params.toString()}` : ""}`)
      .then(async (response) => {
        const result = await readApiJson(
          response,
          "Could not load developer profiles. Try again.",
        );
        if (isCurrent) {
          setDevelopers(Array.isArray(result.profiles) ? result.profiles : []);
          setDevelopersError("");
          setDevelopersLoadedQuery(requestKey);
          setNextDeveloperCursor(result.nextCursor ?? null);
          setHasMoreDevelopers(Boolean(result.hasMore));
          setLoadMoreDevelopersError("");
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setDevelopersError(
            error.message || "Could not load developer profiles. Try again.",
          );
        }
      })
      .finally(() => {
        if (isCurrent) setDevelopersLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [
    page,
    discoverTab,
    developersRetry,
    developersLoadedQuery,
    debouncedDiscoverQuery,
    debouncedDiscoverFilters,
  ]);

  useEffect(() => {
    if (!sharedOpportunityId) return undefined;
    let isCurrent = true;
    fetch(`/api/opportunities/${encodeURIComponent(sharedOpportunityId)}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error?.message ?? "This opportunity could not be found.",
          );
        if (isCurrent) {
          setSharedOpportunity(result.opportunity);
          setSharedOpportunityError("");
        }
      })
      .catch((error) => {
        if (isCurrent) setSharedOpportunityError(error.message);
      })
      .finally(() => {
        if (isCurrent) setSharedOpportunityLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [sharedOpportunityId, sharedOpportunityRetry]);

  useEffect(() => {
    if (!user?.id) return undefined;
    let isCurrent = true;
    fetch("/api/opportunities/saved")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error?.message ?? "Could not load saved opportunities.",
          );
        if (isCurrent) {
          setSavedOpportunities(result.opportunities);
          setSavedOpportunitiesUserId(user.id);
          setSavedOpportunitiesError("");
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setSavedOpportunitiesUserId(user.id);
          setSavedOpportunitiesError(error.message);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [savedOpportunitiesRetry, user?.id]);

  useEffect(() => {
    if (!user?.id || isCheckingSession) return undefined;
    let isCurrent = true;
    fetch("/api/opportunities/requests")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? "Could not load your sent requests.");
        if (isCurrent) {
          setOutgoingCollaborationRequests(result.requests ?? []);
          setOutgoingCollaborationRequestsUserId(user.id);
        }
      })
      .catch((error) => {
        if (isCurrent) {
          setOutgoingCollaborationRequests([]);
          setOutgoingCollaborationRequestsUserId(user.id);
          setOutgoingCollaborationRequestsError(error.message);
        }
      })
      .finally(() => {
        if (isCurrent) setOutgoingCollaborationRequestsLoading(false);
      });
    return () => { isCurrent = false; };
  }, [outgoingRequestsRetry, user?.id, isCheckingSession, page, profileTab]);

  useEffect(() => {
    if (page !== "profile" && page !== "public-profile") return undefined;
    if (page === "public-profile" && isCheckingSession) return undefined;

    const viewingOwnProfile =
      page === "profile" || user?.username === publicUsername;
    if (viewingOwnProfile && !user?.id) return undefined;

    let isCurrent = true;
    const endpoint = viewingOwnProfile
      ? "/api/opportunities/mine"
      : `/api/opportunities/user/${encodeURIComponent(publicUsername)}`;

    fetch(endpoint)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error?.message ?? "Could not load opportunities.",
          );
        if (isCurrent) {
          setMyOpportunities(result.opportunities);
          setMyOpportunitiesError("");
        }
      })
      .catch((error) => {
        if (isCurrent) setMyOpportunitiesError(error.message);
      })
      .finally(() => {
        if (isCurrent) setMyOpportunitiesLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [myOpportunitiesRetry, page, publicUsername, user?.id, user?.username, isCheckingSession]);

  useEffect(() => {
    if (page !== "public-profile" || !user?.id || !profileData?.username || user.username === profileData.username) return undefined;
    const username = profileData.username;
    let isCurrent = true;
    fetch(`/api/chat/requests/with/${encodeURIComponent(username)}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? "Could not check the chat request.");
        if (isCurrent) setProfileChatRequest({ username, status: result.status ?? "NONE", direction: result.direction ?? "" });
      })
      .catch(() => {
        if (isCurrent) setProfileChatRequest({ username, status: "NONE", direction: "" });
      });
    return () => { isCurrent = false; };
  }, [page, user?.id, user?.username, profileData?.username]);

  function handleRegistrationChange(event) {
    const { name, value } = event.target;
    setRegistration((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setMessage("");
  }

  function handleCredentialsChange(event) {
    const { name, value } = event.target;
    setCredentials((current) => ({ ...current, [name]: value }));
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setFieldErrors({});
    setMessage("");

    const isRegistration = mode === "register";
    const endpoint = isRegistration ? "register" : "login";
    const body = isRegistration ? registration : credentials;
    const requestOptions = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    };

    try {
      let response;
      try {
        response = await fetch(`/api/auth/${endpoint}`, requestOptions);
        // If the proxy returned a non-JSON body (backend not ready yet), retry once.
        const ct = response.headers.get("content-type") ?? "";
        if (!ct.includes("application/json")) throw new Error("not ready");
      } catch {
        // Network failure or non-JSON response — wait briefly then retry.
        await new Promise((resolve) => window.setTimeout(resolve, 400));
        if (!isRegistration) {
          // For login, also check if a session already exists (e.g. double-submit).
          try {
            const existingSession = await fetch("/api/auth/me");
            if (existingSession.ok) { response = existingSession; }
          } catch {
            // ignore; fall through to retry
          }
        }
        if (!response) response = await fetch(`/api/auth/${endpoint}`, requestOptions);
      }
      const result = await response.json();

      if (!response.ok) {
        const errorCode = result.error?.code;
        if (!isRegistration && ["EMAIL_VERIFICATION_REQUIRED", "REGISTRATION_EXPIRED"].includes(errorCode)) {
          setCredentials((current) => ({ ...current, password: "" }));
          return {
            pendingVerification: errorCode === "EMAIL_VERIFICATION_REQUIRED",
            registrationExpired: errorCode === "REGISTRATION_EXPIRED",
            email: result.error?.email ?? credentials.identifier,
            retryAfterSeconds: result.error?.retryAfterSeconds ?? 0,
            message: result.error?.message ?? "This signup needs email verification.",
          };
        }
        setFieldErrors(result.error?.fields ?? {});
        setMessage(
          result.error?.fields
            ? ""
            : (result.error?.message ?? "Could not complete the request."),
        );
        if (!isRegistration) {
          setCredentials((current) => ({ ...current, password: "" }));
        }
        return false;
      }

      if (isRegistration) {
        setRegistration((current) => ({ ...current, password: "" }));
        setMessage(result.message ?? "Verification code sent. Check your email.");
        return {
          resendAfterSeconds: result.resendAfterSeconds ?? 60,
        };
      } else {
        setUser(result.user);
        setCredentials((current) => ({ ...current, password: "" }));
        handleAppNavigation("discover");
      }
      return true;
    } catch {
      if (!isRegistration) {
        setCredentials((current) => ({ ...current, password: "" }));
      }
      setMessage(
        "Could not reach the server. Check your connection and try again.",
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVerifyRegistration(code) {
    const verificationStartedAt = Date.now();
    setIsSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: registration.email, code }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error?.message ?? "Could not verify this code.");
        return false;
      }
      const remainingProgressMs = 900 - (Date.now() - verificationStartedAt);
      if (remainingProgressMs > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, remainingProgressMs));
      }
      setRegistration({ name: "", username: "", email: "", password: "" });
      setUser(result.user);
      setMessage("");
      handleAppNavigation("discover");
      return true;
    } catch {
      setMessage("Could not reach the server. Check your connection and try again.");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendRegistrationCode() {
    setIsSubmitting(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/register/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: registration.email }),
      });
      const result = await response.json();
      const retryAfterSeconds = result.error?.retryAfterSeconds;
      setMessage(
        response.ok
          ? (result.message ?? "A new verification code was sent.")
          : retryAfterSeconds
            ? `You can request another code in ${retryAfterSeconds} seconds.`
            : (result.error?.message ?? "Could not resend the code."),
      );
      return {
        sent: response.ok,
        resendAfterSeconds: result.resendAfterSeconds,
        retryAfterSeconds,
      };
    } catch {
      setMessage("Could not reach the server. Check your connection and try again.");
      return { sent: false };
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    setIsSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error?.message ?? "Could not sign out. Try again.");
        return;
      }

      setUser(null);
      setSavedOpportunities([]);
      setSavedOpportunitiesUserId("");
      setSavedOpportunitiesError("");
      setMode("login");
      handleAppNavigation("discover");
      setMessage("");
    } catch {
      setMessage(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleProfileSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setFieldErrors({});
    setMessage("");

    try {
      const response = await fetch("/api/auth/google/complete-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: googleUsername }),
      });
      const result = await response.json();

      if (!response.ok) {
        const errors = result.error?.fields ?? {};
        setFieldErrors(errors);
        setMessage(
          Object.keys(errors).length
            ? ""
            : result.error?.message ?? "Could not complete your profile.",
        );
        return;
      }

      setUser(result.user);
      setGoogleUsername("");
    } catch {
      setMessage(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setMessage("");
    if (nextMode === "forgot-password") {
      window.history.pushState({}, "", "/forgot-password");
    } else if (nextMode === "login" && ["/forgot-password", "/reset-password"].includes(window.location.pathname)) {
      window.history.replaceState({}, "", "/discover");
    }
  }

  function handleGoogleProfileChange(event) {
    const { value } = event.target;
    setGoogleUsername(value);
    setFieldErrors((current) => ({ ...current, username: undefined }));
    setMessage("");
  }

  async function handleProfileDetailsSubmit(event, skip = false) {
    event?.preventDefault();
    setIsSubmitting(true);
    setFieldErrors({});
    setMessage("");

    try {
      const response = await fetch("/api/auth/profile-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(skip ? {} : profileDetails),
      });
      const result = await response.json();

      if (!response.ok) {
        setFieldErrors(result.error?.fields ?? {});
        setMessage(result.error?.message ?? "Could not save your profile.");
        return;
      }

      setUser(result.user);
      setProfileDetails(emptyProfileFields);
    } catch {
      setMessage(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleProfileDetailsChange(event) {
    const { name, value } = event.target;
    setProfileDetails((current) => ({
      ...current,
      [name]: value,
      ...(name === "primaryRole" && value !== "OTHER" ? { customRole: "" } : {}),
    }));
    setFieldErrors((current) => ({
      ...current,
      [name]: undefined,
      ...(name === "primaryRole" ? { customRole: undefined } : {}),
    }));
    setMessage("");
  }

  function handleProfileFormChange(event) {
    const { name, value } = event.target;
    setProfileForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "primaryRole" && value !== "OTHER" ? { customRole: "" } : {}),
    }));
    setFieldErrors((current) => ({
      ...current,
      [name]: undefined,
      ...(name === "primaryRole" ? { customRole: undefined } : {}),
    }));
    setMessage("");
  }

  function handlePasswordFormChange(event) {
    const { name, value } = event.target;
    setPasswordForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setMessage("");
  }

  async function handleProfileSave(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setFieldErrors({});
    setMessage("");

    try {
      const response = await fetch("/api/profiles/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const result = await response.json();
      if (!response.ok) {
        setFieldErrors(result.error?.fields ?? {});
        setMessage(result.error?.message ?? "Could not save your profile.");
        return;
      }

      setProfileData(result.profile);
      setUser((current) =>
        current
          ? {
              ...current,
              name: result.profile.name,
              username: result.profile.username,
            }
          : current,
      );
      setMessage("Profile saved.");
    } catch {
      setMessage(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault();
    setFieldErrors({});
    setMessage("");
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/profiles/me/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
          confirmPassword: passwordForm.confirmPassword,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setFieldErrors(result.error?.fields ?? {});
        setMessage(result.error?.message ?? "Could not change your password.");
        return;
      }

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setProfileData((current) => current ? { ...current, hasPassword: true } : current);
      setMessage(result.message ?? "Password saved.");
    } catch {
      setMessage(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleOpportunityFormChange(event) {
    const { name, value, checked } = event.target;
    if (name === "categories") {
      setOpportunityForm((current) => ({
        ...current,
        categories: checked
          ? [...current.categories, value]
          : current.categories.filter((category) => category !== value),
      }));
    } else {
      setOpportunityForm((current) => ({
        ...current,
        [name]: value,
      }));
    }

    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setMessage("");
  }

  function addOpportunitySkill() {
    const skill = opportunitySkillDraft.trim().replace(/,$/, "").trim();
    if (!skill) {
      setFieldErrors((current) => ({
        ...current,
        skillsSought: "Enter a skill before adding it.",
      }));
      return;
    }

    setOpportunityForm((current) => ({
      ...current,
      skillsSought: current.skillsSought.some(
        (existing) => existing.toLowerCase() === skill.toLowerCase(),
      )
        ? current.skillsSought
        : [...current.skillsSought, skill],
    }));
    setOpportunitySkillDraft("");
    setFieldErrors((current) => ({ ...current, skillsSought: undefined }));
    setMessage("");
  }

  async function handleOpportunitySubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setMessage("");

    const description = opportunityForm.description.trim();
    if (!description) {
      setFieldErrors({
        description: "Write a description for the opportunity.",
      });
      return;
    }

    const skillsSought = [
      ...opportunityForm.skillsSought,
      opportunitySkillDraft.trim(),
    ]
      .map((skill) => skill.trim())
      .filter(Boolean);

    setIsSubmitting(true);
    try {
      const response = await fetch(
        editingOpportunityId
          ? `/api/opportunities/${encodeURIComponent(editingOpportunityId)}`
          : "/api/opportunities",
        {
          method: editingOpportunityId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            description,
            categories: opportunityForm.categories,
            skillsSought,
            experienceSought: opportunityForm.experienceSought === "__any__"
              ? null
              : opportunityForm.experienceSought || null,
            city: opportunityForm.city.trim() || null,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setFieldErrors(result.error?.fields ?? {});
        setMessage(
          result.error?.code === "INVALID_ORIGIN"
            ? "We couldn't verify this request. Refresh the page and try again."
            : result.error?.message ?? "Could not publish the opportunity.",
        );
        return;
      }

      if (editingOpportunityId) {
        setOpportunities((current) =>
          current.map((item) =>
            item.id === result.opportunity.id ? result.opportunity : item,
          ),
        );
        setMyOpportunities((current) =>
          current.map((item) =>
            item.id === result.opportunity.id ? result.opportunity : item,
          ),
        );
      } else {
        setOpportunities((current) => [result.opportunity, ...current]);
        setMyOpportunities((current) => [result.opportunity, ...current]);
      }

      setOpportunityForm(emptyOpportunityForm);
      setOpportunitySkillDraft("");
      setEditingOpportunityId(null);
      setIsOpportunityComposerOpen(false);
    } catch {
      setMessage(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleOpenOpportunityComposer() {
    setFieldErrors({});
    setMessage("");
    setEditingOpportunityId(null);
    setOpportunityForm(emptyOpportunityForm);
    setOpportunitySkillDraft("");
    const returnPage = ["discover", "public-profile"].includes(page)
      ? "discover"
      : page === "create-opportunity"
        ? opportunityReturnPage
        : "profile";
    setOpportunityReturnPage(returnPage);
    setIsOpportunityComposerOpen(true);
  }

  function handleEditOpportunity(opportunity) {
    setFieldErrors({});
    setMessage("");
    setEditingOpportunityId(opportunity.id);
    setOpportunityForm({
      description: opportunity.description,
      categories: opportunity.categories,
      skillsSought: opportunity.skillsSought,
      experienceSought: opportunity.experienceSought ?? "",
      city: opportunity.city ?? "",
    });
    setOpportunitySkillDraft("");
    setOpportunityReturnPage(page === "discover" ? "discover" : "profile");
    setIsOpportunityComposerOpen(true);
  }

  async function handleDeleteOpportunity(opportunity) {
    setDeleteOpportunityError("");
    setPendingDeleteOpportunity(opportunity);
  }

  function updateOpportunityInLists(opportunityId, changes) {
    const update = (opportunity) =>
      opportunity.id === opportunityId
        ? { ...opportunity, ...changes }
        : opportunity;
    setOpportunities((current) => current.map(update));
    setMyOpportunities((current) => current.map(update));
    setSavedOpportunities((current) => current.map(update));
    setSharedOpportunity((current) =>
      current?.id === opportunityId ? { ...current, ...changes } : current,
    );
    setActiveCommentsOpportunity((current) =>
      current?.id === opportunityId ? { ...current, ...changes } : current,
    );
  }

  async function handleOpportunityStatusChange(
    opportunity,
    status,
    confirmed = false,
  ) {
    if (status === "COMPLETED" && !confirmed) {
      setCompleteOpportunityError("");
      setPendingCompleteOpportunity(opportunity);
      return false;
    }
    try {
      const response = await fetch(
        `/api/opportunities/${encodeURIComponent(opportunity.id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not update the opportunity status.",
        );
      updateOpportunityInLists(opportunity.id, result.opportunity);
      setOpportunitiesRetry((retry) => retry + 1);
      setMessage("");
      return true;
    } catch (error) {
      if (status === "COMPLETED") setCompleteOpportunityError(error.message);
      setMessage(
        error.message ||
          "Could not reach the server. Check your connection and try again.",
      );
      return false;
    }
  }

  async function confirmCompleteOpportunity() {
    if (!pendingCompleteOpportunity) return;
    setIsCompletingOpportunity(true);
    const completed = await handleOpportunityStatusChange(
      pendingCompleteOpportunity,
      "COMPLETED",
      true,
    );
    if (completed) setPendingCompleteOpportunity(null);
    setIsCompletingOpportunity(false);
  }

  function handleCommentCountChange(opportunityId, commentCount) {
    updateOpportunityInLists(opportunityId, { commentCount });
  }

  async function handleToggleOpportunityComments(opportunity) {
    const commentsEnabled = !opportunity.commentsEnabled;
    try {
      const response = await fetch(
        `/api/opportunities/${encodeURIComponent(opportunity.id)}/comments`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ commentsEnabled }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not update the comment setting.",
        );
      updateOpportunityInLists(opportunity.id, {
        commentsEnabled: result.commentsEnabled,
      });
    } catch (error) {
      setMessage(
        error.message ||
          "Could not reach the server. Check your connection and try again.",
      );
    }
  }

  async function handleSaveOpportunity(opportunity) {
    if (!user) {
      if (window.matchMedia("(max-width: 760px)").matches) {
        openAuthPrompt("save");
      } else {
        setMode("login");
        setMessage("Sign in to save opportunities.");
        setPage("auth");
      }
      return;
    }

    const isSaved = savedOpportunities.some(
      (item) => item.id === opportunity.id,
    );
    try {
      const response = await fetch(
        `/api/opportunities/${encodeURIComponent(opportunity.id)}/save`,
        {
          method: isSaved ? "DELETE" : "POST",
        },
      );
      if (!response.ok) {
        const result = await response.json();
        throw new Error(
          result.error?.message ?? "Could not update saved opportunities.",
        );
      }
      setSavedOpportunities((current) =>
        isSaved
          ? current.filter((item) => item.id !== opportunity.id)
          : [{ ...opportunity, savedAt: new Date().toISOString() }, ...current],
      );
      setSavedOpportunitiesUserId(user.id);
      setSavedOpportunitiesError("");
    } catch (error) {
      setMessage(
        error.message ||
          "Could not reach the server. Check your connection and try again.",
      );
    }
  }

  async function handleSendCollaborationRequest(opportunity, requestMessage) {
    if (!user?.name || !user?.username) {
      return { ok: false, message: "Complete your profile before sending a collaboration request." };
    }
    const existingStatus = collaborationRequestStatuses.get(opportunity.id);
    if (existingStatus) {
      return { ok: false, message: existingStatus === "PENDING" ? "You already have a pending request for this opportunity." : "You cannot request to collaborate on this opportunity again." };
    }
    if (sendingCollaborationOpportunityId) {
      return { ok: false, message: "A request is already being sent. Try again in a moment." };
    }

    setSendingCollaborationOpportunityId(opportunity.id);
    try {
      const response = await fetch(
        `/api/opportunities/${encodeURIComponent(opportunity.id)}/requests`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: requestMessage }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        if (["REQUEST_PENDING", "REQUEST_ACCEPTED", "REQUEST_DECLINED"].includes(result.error?.code)) {
          const status = {
            REQUEST_PENDING: "PENDING",
            REQUEST_ACCEPTED: "ACCEPTED",
            REQUEST_DECLINED: "DECLINED",
          }[result.error.code];
          setCollaborationRequestStatusSnapshot((current) => ({
            userId: user.id,
            statuses: new Map(current.userId === user.id ? current.statuses : []).set(opportunity.id, status),
          }));
        }
        return { ok: false, message: result.error?.message ?? "Could not send the collaboration request." };
      }
      setCollaborationRequestStatusSnapshot((current) => ({
        userId: user.id,
        statuses: new Map(current.userId === user.id ? current.statuses : []).set(opportunity.id, "PENDING"),
      }));
      if (result.request) {
        setOutgoingCollaborationRequests((current) => [
          result.request,
          ...current.filter((request) => request.id !== result.request.id),
        ]);
        setOutgoingCollaborationRequestsUserId(user.id);
      }
      return { ok: true };
    } catch {
      return { ok: false, message: "Could not reach the server. Check your connection and try again." };
    } finally {
      setSendingCollaborationOpportunityId("");
    }
  }

  async function handleLoadMoreOpportunities() {
    if (!nextOpportunityCursor || isLoadingMoreOpportunities) return;
    const requestedQuery = getDiscoverRequestKey(
      debouncedDiscoverQuery,
      debouncedDiscoverFilters,
    );
    setIsLoadingMoreOpportunities(true);
    setLoadMoreOpportunitiesError("");
    try {
      const params = getDiscoverRequestParams(
        debouncedDiscoverQuery,
        debouncedDiscoverFilters,
        nextOpportunityCursor,
      );
      const response = await fetch(`/api/opportunities?${params.toString()}`);
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not load more opportunities.",
        );
      if (latestDiscoverQuery.current !== requestedQuery) return;

      setOpportunities((current) => {
        const existingIds = new Set(
          current.map((opportunity) => opportunity.id),
        );
        return [
          ...current,
          ...result.opportunities.filter(
            (opportunity) => !existingIds.has(opportunity.id),
          ),
        ];
      });
      setNextOpportunityCursor(result.nextCursor ?? null);
      setHasMoreOpportunities(Boolean(result.hasMore));
    } catch (error) {
      if (latestDiscoverQuery.current === requestedQuery) {
        setLoadMoreOpportunitiesError(
          error.message ||
            "Could not reach the server. Check your connection and try again.",
        );
      }
    } finally {
      if (latestDiscoverQuery.current === requestedQuery)
        setIsLoadingMoreOpportunities(false);
    }
  }

  async function handleLoadMoreDevelopers() {
    if (!nextDeveloperCursor || isLoadingMoreDevelopers) return;
    const requestedQuery = getDiscoverRequestKey(
      debouncedDiscoverQuery,
      debouncedDiscoverFilters,
    );
    setIsLoadingMoreDevelopers(true);
    setLoadMoreDevelopersError("");
    try {
      const params = getDiscoverRequestParams(
        debouncedDiscoverQuery,
        debouncedDiscoverFilters,
        nextDeveloperCursor,
      );
      const response = await fetch(`/api/profiles?${params.toString()}`);
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not load more developers.",
        );
      if (latestDiscoverQuery.current !== requestedQuery) return;

      setDevelopers((current) => {
        const existingIds = new Set(current.map((developer) => developer.id));
        return [
          ...current,
          ...result.profiles.filter(
            (developer) => !existingIds.has(developer.id),
          ),
        ];
      });
      setNextDeveloperCursor(result.nextCursor ?? null);
      setHasMoreDevelopers(Boolean(result.hasMore));
    } catch (error) {
      if (latestDiscoverQuery.current === requestedQuery) {
        setLoadMoreDevelopersError(
          error.message || "Could not load more developers.",
        );
      }
    } finally {
      if (latestDiscoverQuery.current === requestedQuery)
        setIsLoadingMoreDevelopers(false);
    }
  }

  function handleDiscoverFilterChange(name, value) {
    const nextFilters = { ...discoverFilters, [name]: value };
    const query = discoverQuery.trim().slice(0, 100);
    const requestKey = getDiscoverRequestKey(query, nextFilters);
    latestDiscoverQuery.current = requestKey;
    setDiscoverFilters(nextFilters);
    if (discoverTab === "opportunities") {
      setOpportunitiesLoading(requestKey !== opportunitiesLoadedQuery);
      setOpportunitiesError("");
      setNextOpportunityCursor(null);
      setHasMoreOpportunities(false);
      setIsLoadingMoreOpportunities(false);
      setLoadMoreOpportunitiesError("");
    } else {
      setDevelopersLoading(requestKey !== developersLoadedQuery);
      setDevelopersError("");
      setNextDeveloperCursor(null);
      setHasMoreDevelopers(false);
      setIsLoadingMoreDevelopers(false);
      setLoadMoreDevelopersError("");
    }
  }

  function handleClearDiscoverFilters() {
    const requestKey = getDiscoverRequestKey(
      discoverQuery.trim().slice(0, 100),
      emptyDiscoverFilters,
    );
    latestDiscoverQuery.current = requestKey;
    setDiscoverFilters(emptyDiscoverFilters);
    if (discoverTab === "opportunities") {
      setOpportunitiesLoading(requestKey !== opportunitiesLoadedQuery);
      setOpportunitiesError("");
      setNextOpportunityCursor(null);
      setHasMoreOpportunities(false);
      setIsLoadingMoreOpportunities(false);
      setLoadMoreOpportunitiesError("");
    } else {
      setDevelopersLoading(requestKey !== developersLoadedQuery);
      setDevelopersError("");
      setNextDeveloperCursor(null);
      setHasMoreDevelopers(false);
      setIsLoadingMoreDevelopers(false);
      setLoadMoreDevelopersError("");
    }
  }

  async function handleShareOpportunity(opportunity) {
    const url = new URL(
      `${APP_PATHS.opportunities}/${encodeURIComponent(opportunity.id)}`,
      window.location.origin,
    ).toString();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `EthioDev opportunity by ${opportunity.owner.name}`,
          url,
        });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setShareCopiedOpportunityId(opportunity.id);
      window.setTimeout(
        () =>
          setShareCopiedOpportunityId((current) =>
            current === opportunity.id ? "" : current,
          ),
        1600,
      );
    } catch {
      setMessage(
        "Could not copy the opportunity link. Check your browser permissions and try again.",
      );
    }
  }

  async function confirmDeleteOpportunity() {
    if (!pendingDeleteOpportunity) return;
    setIsDeletingOpportunity(true);
    try {
      const response = await fetch(
        `/api/opportunities/${encodeURIComponent(pendingDeleteOpportunity.id)}`,
        { method: "DELETE" },
      );
      const result = response.status === 204 ? {} : await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not delete the opportunity.",
        );

      setOpportunities((current) =>
        current.filter((item) => item.id !== pendingDeleteOpportunity.id),
      );
      setMyOpportunities((current) =>
        current.filter((item) => item.id !== pendingDeleteOpportunity.id),
      );
      setPendingDeleteOpportunity(null);
    } catch (error) {
      setDeleteOpportunityError(
        error.message ||
          "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsDeletingOpportunity(false);
    }
  }

  function handleAppNavigation(destination, chatConversationId = "") {
    setMessage("");
    if (destination === "discover") {
      setIsMobileAuthOpen(false);
      setIsMobileAuthClosing(false);
    }
    if (destination === "settings" || destination.startsWith("settings:")) {
      if (!user) {
        setMode("login");
        setMessage("");
        setPage("auth");
        return;
      }
      const section =
        destination === "settings"
          ? "menu"
          : destination === "settings:password"
            ? "password"
            : "account";
      setPublicUsername("");
      setSharedOpportunityId("");
      if (profileData?.username !== user.username) {
        setProfileData(null);
        setProfileLoadFailed(false);
      }
      setSettingsSection(section);
      setPage("settings");
      const path =
        section === "menu"
          ? APP_PATHS.settings
          : `${APP_PATHS.settings}#${section}`;
      if (`${window.location.pathname}${window.location.hash}` !== path) {
        if (page === "settings") {
          window.history.replaceState(window.history.state, "", path);
        } else {
          const nextHistoryState =
            page === "profile"
              ? { ...window.history.state, settingsReturnToProfile: true }
              : window.history.state;
          window.history.pushState(nextHistoryState, "", path);
        }
      }
      return;
    }

    if (destination === "collabspaces" || destination.startsWith("collabspace:")) {
      if (!user) {
        setMode("login");
        setMessage("");
        setPage("auth");
        return;
      }
      const collabspaceId = destination.startsWith("collabspace:")
        ? destination.slice("collabspace:".length)
        : "";
      setPublicUsername("");
      setSharedOpportunityId("");
      setRequestedCollabspaceId(collabspaceId);
      setPage("collabspaces");
      const path = collabspaceId
        ? `/collabspaces/${encodeURIComponent(collabspaceId)}`
        : APP_PATHS.collabspaces;
      if (`${window.location.pathname}${window.location.search}` !== path) {
        window.history.pushState(window.history.state, "", path);
      }
      return;
    }

    if (destination === "notifications") {
      if (!user) {
        setMode("login");
        setMessage("");
        setPage("auth");
        return;
      }
      setPublicUsername("");
      setSharedOpportunityId("");
      setPage("notifications");
      if (window.location.pathname !== APP_PATHS.notifications) {
        window.history.pushState(window.history.state, "", APP_PATHS.notifications);
      }
      return;
    }

    if (destination === "chat") {
      if (!user) {
        setMode("login");
        setMessage("");
        setPage("auth");
        return;
      }
      setPublicUsername("");
      setSharedOpportunityId("");
      setRequestedChatConversationId(chatConversationId);
      setPage("chat");
      const chatPath = chatConversationId
        ? `${APP_PATHS.messages}?conversation=${encodeURIComponent(chatConversationId)}`
        : APP_PATHS.messages;
      if (`${window.location.pathname}${window.location.search}` !== chatPath) {
        window.history.pushState(window.history.state, "", chatPath);
      }
      return;
    }

    if (destination === "profile") {
      if (!user) {
        setMode("login");
        setMessage("");
        setPage("auth");
        return;
      }

      const alreadyOnOwnProfile =
        page === "profile" &&
        !publicUsername &&
        window.location.pathname === APP_PATHS.profile;
      if (alreadyOnOwnProfile) return;

      if (page === "settings" && window.history.state?.settingsReturnToProfile) {
        window.history.back();
        return;
      }

      setProfileData(null);
      setProfileLoadFailed(false);
      setMyOpportunities([]);
      setMyOpportunitiesLoading(true);
      setMyOpportunitiesError("");
      setPublicUsername("");
      setSharedOpportunityId("");
      setSharedOpportunity(null);
      setPage("profile");
      if (window.location.pathname !== APP_PATHS.profile) {
        window.history.replaceState(window.history.state, "", APP_PATHS.profile);
      }
      return;
    }

    if (destination === "discover") {
      const alreadyAtDiscover =
        page === "discover" &&
        !publicUsername &&
        !sharedOpportunityId &&
        window.location.pathname === APP_PATHS.discover;
      setPublicUsername("");
      setSharedOpportunityId("");
      setSharedOpportunity(null);
      setSharedOpportunityLoading(false);
      setSharedOpportunityError("");
      if (discoverTab === "opportunities") {
        setOpportunitiesLoading(
          opportunitiesLoadedQuery !==
            getDiscoverRequestKey(debouncedDiscoverQuery, discoverFilters),
        );
      } else {
        setDevelopersLoading(
          developersLoadedQuery !==
            getDiscoverRequestKey(debouncedDiscoverQuery, discoverFilters),
        );
      }
      latestDiscoverQuery.current = getDiscoverRequestKey(
        debouncedDiscoverQuery,
        discoverFilters,
      );
      setPage("discover");
      writeDiscoverUrlState(
        discoverTab,
        alreadyAtDiscover ? "replaceState" : "pushState",
        APP_PATHS.discover,
      );
    }
  }

  function openAuthPage(nextMode) {
    setMode(nextMode);
    setMessage("");
    if (page === "discover" && window.matchMedia("(max-width: 760px)").matches) {
      window.clearTimeout(mobileAuthCloseTimerRef.current);
      setIsMobileAuthClosing(false);
      setIsMobileAuthOpen(true);
      return;
    }
    setPage("auth");
  }

  function closeMobileAuthPage() {
    if (!isMobileAuthOpen || isMobileAuthClosing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsMobileAuthOpen(false);
      setIsMobileAuthClosing(false);
      setMessage("");
      return;
    }
    setIsMobileAuthClosing(true);
    mobileAuthCloseTimerRef.current = window.setTimeout(() => {
      setIsMobileAuthOpen(false);
      setIsMobileAuthClosing(false);
      setMessage("");
    }, 180);
  }

  useDialogA11y(mobileAuthDialogRef, {
    open: isMobileAuthOpen,
    onClose: closeMobileAuthPage,
  });

  useEffect(() => {
    if (!isMobileAuthOpen) return undefined;
    return () => {
      window.clearTimeout(mobileAuthCloseTimerRef.current);
    };
  }, [isMobileAuthOpen]);

  async function handleSendChatRequest() {
    if (!user || !profileData?.id || isSendingChatRequest) return;
    setIsSendingChatRequest(true);
    setMessage("");
    try {
      const response = await fetch("/api/chat/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: profileData.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not send the chat request.");
      setProfileChatRequest({ username: profileData.username, status: "PENDING", direction: "OUTGOING" });
      setMessage("");
    } catch (error) {
      setMessage(error.message || "Could not reach the server. Try again.");
      if (error.message?.includes("already pending")) {
        setProfileChatRequest({ username: profileData.username, status: "PENDING", direction: "OUTGOING" });
      }
    } finally {
      setIsSendingChatRequest(false);
    }
  }

  const savedOpportunitiesLoading = Boolean(
    user?.id && savedOpportunitiesUserId !== user.id,
  );

  const authPage = (
    <Suspense
      fallback={
        <main className="grid min-h-dvh place-items-center bg-page px-5 py-8">
          <p className="m-0 text-sm text-muted" role="status">
            Loading account page…
          </p>
        </main>
      }
    >
      <AuthPage
        mode={mode}
        heroOpportunity={opportunities.find((opportunity) => opportunity.status === "OPEN") ?? null}
        resetToken={passwordResetToken}
        handleAppNavigation={handleAppNavigation}
        setMessage={setMessage}
        handleSubmit={handleSubmit}
        handleVerifyRegistration={handleVerifyRegistration}
        handleResendRegistrationCode={handleResendRegistrationCode}
        registrationFields={registrationFields}
        registration={registration}
        setRegistration={setRegistration}
        handleRegistrationChange={handleRegistrationChange}
        fieldErrors={fieldErrors}
        credentials={credentials}
        handleCredentialsChange={handleCredentialsChange}
        isSubmitting={isSubmitting}
        message={message}
        switchMode={switchMode}
        onReturnToDiscover={isMobileAuthOpen ? closeMobileAuthPage : undefined}
      />
    </Suspense>
  );

  if (["forgot-password", "reset-password", "password-reset-complete"].includes(mode)) {
    return authPage;
  }

  if (isCheckingSession) {
    return (
      <main className="auth-page [min-height:100vh] [display:grid] [place-items:center] [padding:32px_20px] [background:#0A0E0C]">
        <p className="session-loading [color:#c0cece]" role="status">Checking sign-in…</p>
      </main>
    );
  }

  if (sessionCheckError) {
    return (
      <main className="grid min-h-dvh place-items-center bg-page px-5 py-8">
        <section className="grid w-full max-w-md justify-items-center gap-4 rounded-2xl border border-[#85434b] bg-surface p-6 text-center" role="alert">
          <p className="m-0 text-sm text-[#ffb6be]">{sessionCheckError}</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setIsCheckingSession(true);
              setSessionCheckError("");
              setSessionCheckRetry((attempt) => attempt + 1);
            }}
          >
            Try again
          </Button>
        </section>
      </main>
    );
  }

  if (user && !user.username) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#0A0E0C] px-5 py-8">
        <section
          className="w-full max-w-[480px] rounded-2xl border border-[#252d31] bg-[#151C18] px-6 py-7 sm:px-8 sm:py-8"
          aria-labelledby="signed-in-heading"
        >
          {user.username && user.profileDetailsPromptPending ? (
            <>
              <p className="mb-2 text-xs font-medium text-[#8fb19b]">
                Optional profile details
              </p>
              <h1 className="m-0 text-2xl font-semibold leading-tight text-ink" id="signed-in-heading">
                Help developers find you
              </h1>
              <p className="mb-6 mt-2 text-sm leading-relaxed text-[#aebabb]">
                Add your city, experience, skills, or a short bio. You can edit these details anytime.
              </p>
              <form onSubmit={handleProfileDetailsSubmit} noValidate>
                <OptionalProfileFields
                  values={profileDetails}
                  onChange={handleProfileDetailsChange}
                  errors={fieldErrors}
                  prefix="profile-details"
                  showOptionalLabels={false}
                  compact
                />
                <div className="mt-2 flex flex-col gap-2 min-[440px]:flex-row min-[440px]:items-center">
                  <Button
                    className="min-[440px]:w-auto min-[440px]:flex-1"
                    variant="primary"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Saving..." : "Save profile"}
                  </Button>
                  <button
                    className="min-h-11 cursor-pointer rounded-xl border border-transparent px-4 text-sm font-medium text-[#aebabb] transition-colors hover:enabled:text-ink focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-70"
                    type="button"
                    onClick={() => handleProfileDetailsSubmit(undefined, true)}
                    disabled={isSubmitting}
                  >
                    Do this later
                  </button>
                </div>
              </form>
            </>
          ) : user.username ? (
            <>
              <h1
                className="max-[520px]:[font-size:24px]"
                id="signed-in-heading"
              >
                You’re signed in
              </h1>
              <p className="signed-in-user [margin:0_0_24px] [color:#d9e1e2]">
                {user.name}{" "}
                <span className="[margin-left:6px] [color:#91a2a5]">
                  @{user.username}
                </span>
              </p>
              <Button
                variant="primary"
                type="button"
                onClick={handleSignOut}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Signing out..." : "Sign out"}
              </Button>
            </>
          ) : (
            <>
              <h1
                className="max-[520px]:[font-size:24px]"
                id="signed-in-heading"
              >
                Choose a username
              </h1>
              <form onSubmit={handleGoogleProfileSubmit} noValidate>
                <div className="form-field [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] [display:grid] [gap:8px] [margin-bottom:18px]">
                  <label
                    className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
                    htmlFor="google-username"
                  >
                    Username
                  </label>
                  <input
                    className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] [min-height:48px] [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease]"
                    id="google-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    minLength={4}
                    maxLength={20}
                    pattern="[A-Za-z0-9_]{4,20}"
                    value={googleUsername}
                    onChange={(event) => {
                      handleGoogleProfileChange(event);
                    }}
                    aria-invalid={Boolean(fieldErrors.username)}
                    aria-describedby={
                      fieldErrors.username ? "google-username-error" : undefined
                    }
                    required
                  />
                  {fieldErrors.username && (
                    <span
                      className="field-error [color:#ffaaaa] [font-size:14px] leading-normal"
                      id="google-username-error"
                    >
                      {fieldErrors.username}
                    </span>
                  )}
                </div>
                <Button variant="primary" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Continue"}
                </Button>
              </form>
            </>
          )}
          {message && (
            <p
              className="form-message [color:#ffaaaa] [font-size:14px] leading-normal"
              role="status"
            >
              {message}
            </p>
          )}
        </section>
      </main>
    );
  }

  if (user || publicUsername || page === "discover" || page === "not-found") {
    const isOwnProfile = Boolean(
      user && (!publicUsername || user.username === profileData?.username),
    );
    const visibleOpportunities = opportunities.filter(
      (item) => item.id !== sharedOpportunityId,
    );
    const visibleDevelopers = developers.filter((developer) => {
      const hasProfileDetails = Boolean(
        developer.city ||
          developer.primaryRole ||
          developer.experience ||
          developer.description?.trim() ||
          developer.skills?.length,
      );
      const isCurrentUser =
        developer.id === user?.id ||
        (user?.username &&
          developer.username?.toLowerCase() === user.username.toLowerCase());
      return hasProfileDetails && !isCurrentUser;
    });
    const needsProfile =
      page === "public-profile" ||
      Boolean(user?.username && !user.profileDetailsPromptPending);
    const isLoadingProfile = needsProfile && !profileData && !profileLoadFailed;
    const pageProps = {
      isCheckingSession,
      handleRetryProfileLoad: () => {
        setProfileLoadFailed(false);
        setMessage("");
        setProfileLoadRetry((attempt) => attempt + 1);
      },
      handleRetryMyOpportunities: () => {
        setMyOpportunitiesError("");
        setMyOpportunitiesLoading(true);
        setMyOpportunitiesRetry((attempt) => attempt + 1);
      },
      handleRetrySavedOpportunities: () => {
        setSavedOpportunitiesError("");
        setSavedOpportunitiesUserId("");
        setSavedOpportunitiesRetry((attempt) => attempt + 1);
      },
      handleRetryOutgoingRequests: () => {
        setOutgoingCollaborationRequestsError("");
        setOutgoingCollaborationRequestsLoading(true);
        setOutgoingRequestsRetry((attempt) => attempt + 1);
      },
      activeDiscoverFilterCount,
      addOpportunitySkill,
      areDiscoverFiltersOpen,
      confirmDeleteOpportunity,
      confirmCompleteOpportunity,
      completeOpportunityError,
      debouncedDiscoverQuery,
      deleteOpportunityError,
      developersError,
      developersLoadedQuery,
      developersLoading,
      discoverFilters,
      discoverQuery,
      discoverTab,
      editingOpportunityId,
      fieldErrors,
      handleAppNavigation,
      handleClearDiscoverFilters,
      handleDeleteOpportunity,
      handleOpportunityStatusChange,
      handleDiscoverFilterChange,
      handleEditOpportunity,
      handleLoadMoreDevelopers,
      handleLoadMoreOpportunities,
      handleOpenOpportunityComposer,
      handleOpportunityFormChange,
      handleOpportunitySubmit,
      handlePasswordChange,
      handlePasswordFormChange,
      handleProfileFormChange,
      handleProfileSave,
      handleSaveOpportunity,
      onAuthRequired: openAuthPrompt,
      onSignIn: () => {
        openAuthPage("login");
      },
      onJoin: () => {
        openAuthPage("register");
      },
      handleSendCollaborationRequest,
      handleShareOpportunity,
      handleSignOut,
      handleToggleOpportunityComments,
      hasMoreDevelopers,
      hasMoreOpportunities,
      isDeletingOpportunity,
      isCompletingOpportunity,
      isLoadingMoreDevelopers,
      isLoadingMoreOpportunities,
      isLoadingProfile,
      isOwnProfile,
      isSubmitting,
      getDiscoverRequestKey,
      latestDiscoverQuery,
      loadMoreDevelopersError,
      loadMoreOpportunitiesError,
      message,
      myOpportunities,
      myOpportunitiesError,
      myOpportunitiesLoading,
      outgoingCollaborationRequests: outgoingCollaborationRequestsUserId === user?.id ? outgoingCollaborationRequests : [],
      outgoingCollaborationRequestsLoading: Boolean(user?.id && (outgoingCollaborationRequestsUserId !== user.id || outgoingCollaborationRequestsLoading)),
      outgoingCollaborationRequestsError: outgoingCollaborationRequestsUserId === user?.id ? outgoingCollaborationRequestsError : "",
      opportunitiesError,
      opportunitiesLoadedQuery,
      opportunitiesLoading,
      collaborationRequestStatuses,
      sendingCollaborationOpportunityId,
      opportunityForm,
      opportunityReturnPage,
      opportunitySkillDraft,
      page,
      passwordForm,
      pendingDeleteOpportunity,
      pendingCompleteOpportunity,
      profileData,
      profileChatRequest,
      isSendingChatRequest,
      handleSendChatRequest,
      profileForm,
      profileTab,
      settingsSection,
      savedOpportunities,
      savedOpportunitiesError,
      savedOpportunitiesLoading,
      setActiveCommentsOpportunity,
      setAreDiscoverFiltersOpen,
      setDevelopersError,
      setDevelopersLoading,
      setDevelopersRetry,
      setDiscoverQuery,
      setDiscoverTab,
      setEditingOpportunityId,
      setFieldErrors,
      setHasMoreDevelopers,
      setHasMoreOpportunities,
      setIsLoadingMoreDevelopers,
      setIsLoadingMoreOpportunities,
      setLoadMoreDevelopersError,
      setLoadMoreOpportunitiesError,
      setMessage,
      setMyOpportunitiesLoading,
      setNextDeveloperCursor,
      setNextOpportunityCursor,
      setOpportunitiesError,
      setOpportunitiesLoading,
      setOpportunitiesRetry,
      setOpportunityForm,
      setOpportunitySkillDraft,
      setPendingDeleteOpportunity,
      setPendingCompleteOpportunity,
      setProfileTab,
      setSettingsSection,
      shareCopiedOpportunityId,
      sharedOpportunity,
      sharedOpportunityError,
      sharedOpportunityId,
      sharedOpportunityLoading,
      setSharedOpportunity,
      setSharedOpportunityError,
      setSharedOpportunityLoading,
      setSharedOpportunityRetry,
      user,
      visibleDevelopers,
      visibleOpportunities,
      writeDiscoverUrlState,
    };

    const lockViewportHeight =
      page === "chat" || (page === "collabspaces" && requestedCollabspaceId);

    return (
      <div className={`profile-page bg-page p-0 ${lockViewportHeight ? "h-dvh overflow-hidden" : "min-h-dvh"}`}>
        <div className={`app-shell ${lockViewportHeight ? "app-shell-wide" : ""} mx-auto grid min-h-0 w-[calc(100%_-_32px)] max-w-[1680px] max-[760px]:w-full min-w-0 grid-cols-[250px_minmax(0,1fr)] max-[1024px]:grid-cols-[72px_minmax(0,1fr)] max-[760px]:grid-cols-[minmax(0,1fr)] max-[760px]:grid-rows-[auto_minmax(0,1fr)] ${!user ? "min-[761px]:pb-20 max-[760px]:pb-6" : ""} ${lockViewportHeight ? "h-full" : "min-h-dvh"}`}>
          <a className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[#18231c] focus:px-4 focus:py-3 focus:text-ink focus:outline-2 focus:outline-focus" href="#app-main-content">
            Skip to main content
          </a>
          <AppSidebar
            user={user}
            activePage={
              page === "chat"
                ? "chat"
                : page === "collabspaces"
                  ? "collabspaces"
                  : page === "notifications"
                    ? "notifications"
                : page === "discover" ||
              page === "public-profile" ||
              (page === "create-opportunity" &&
                opportunityReturnPage === "discover")
                ? "discover"
                : page === "profile" ||
                    (page === "create-opportunity" &&
                      opportunityReturnPage === "profile")
                  ? "profile"
                  : null
            }
            onNavigate={handleAppNavigation}
            onAuthRequired={openAuthPrompt}
            onSignOut={handleSignOut}
            onOpenOpportunityComposer={handleOpenOpportunityComposer}
          />
          {chatAlertToast && (
            <div
              className="fixed bottom-6 right-6 z-[60] flex max-w-[min(92vw,_420px)] items-center gap-4 rounded-xl border border-[#354044] bg-[#151C18] px-5 py-4 text-[#e9f1f4] shadow-xl"
              role="status"
              aria-live="polite"
            >
              <span>
                {chatAlertToast.type === "CHAT_REQUEST_ACCEPTED"
                  ? `Your chat request was accepted by ${chatAlertToast.request?.recipient?.name ?? "a developer"}.`
                  : chatAlertToast.type === "COLLABORATION_REQUEST_ACCEPTED"
                    ? chatAlertToast.request?.workspace
                      ? `Your collaboration request was accepted. You were added to ${chatAlertToast.request.workspace.name}.`
                      : `Your collaboration request was accepted by ${chatAlertToast.request?.recipient?.name ?? "the opportunity owner"}.`
                    : `New message from ${chatAlertToast.message?.sender?.name ?? "a developer"}.`}
              </span>
              <button
                className="shrink-0 text-[#68D996] hover:text-white"
                onClick={() => {
                  setChatAlertToast(null);
                  if (chatAlertToast.type === "COLLABORATION_REQUEST_ACCEPTED") {
                    if (chatAlertToast.request?.workspaceId) {
                      handleAppNavigation(`collabspace:${chatAlertToast.request.workspaceId}`);
                    } else if (chatAlertToast.conversationId) {
                      handleAppNavigation("chat", chatAlertToast.conversationId);
                    } else {
                      setProfileTab("requests");
                      handleAppNavigation("profile");
                    }
                  } else {
                    handleAppNavigation("chat", chatAlertToast.conversationId ?? chatAlertToast.message?.conversationId ?? "");
                  }
                }}
              >
                {chatAlertToast.type === "COLLABORATION_REQUEST_ACCEPTED"
                  ? chatAlertToast.request?.workspaceId ? "Open Collabspace" : "Open Chat"
                  : "Open Chat"}
              </button>
              <button
                className="shrink-0 text-[#aab8bf] hover:text-white"
                aria-label="Dismiss chat alert"
                onClick={() => setChatAlertToast(null)}
              >
                ×
              </button>
            </div>
          )}
          <main id="app-main-content" className="min-h-0 min-w-0" tabIndex={-1}>
          <Suspense
            fallback={
              <div
                className="grid min-h-[200px] place-items-center px-4 text-sm text-muted"
                role="status"
              >
                Loading page…
              </div>
            }
          >
          {page === "discover" ? (
            <DiscoverPage {...pageProps} />
          ) : page === "chat" ? (
            <ChatPage
              user={user}
              requestedConversationId={requestedChatConversationId}
              onConversationUrlChange={updateChatConversationUrl}
            />
          ) : page === "collabspaces" ? (
            <CollabspacesPage
              selectedId={requestedCollabspaceId}
              user={user}
              onOpen={(collabspaceId) => handleAppNavigation(`collabspace:${collabspaceId}`)}
              onBack={() => handleAppNavigation("collabspaces")}
            />
          ) : page === "notifications" ? (
            <NotificationsPage handleAppNavigation={handleAppNavigation} />
          ) : page === "profile" || page === "public-profile" || page === "settings" ? (
            <ProfilePage {...pageProps} />
          ) : (
            <section
              className="grid min-h-dvh min-w-0 content-center justify-items-center gap-3 px-6 text-center"
              aria-labelledby="not-found-title"
            >
              <h1 className="m-0 text-2xl font-semibold text-ink" id="not-found-title">
                Page not found
              </h1>
              <p className="m-0 max-w-md text-sm text-muted">
                This page doesn’t exist or may have moved.
              </p>
              <Button
                className="mt-2 w-auto"
                type="button"
                onClick={() => handleAppNavigation("discover")}
              >
                Go to Discover
              </Button>
            </section>
          )}
          </Suspense>
          </main>
          {page === "discover" && pendingDeleteOpportunity && (
            <div
              className="profile-modal-backdrop [&::-webkit-scrollbar]:hidden confirmation-backdrop [position:fixed] [z-index:50] [inset:0] [display:grid] [place-items:center] [overflow:hidden] [padding:24px] [background:rgb(3_8_10_/_78%)] [scrollbar-width:none] [padding:0] [padding:16px]"
              onMouseDown={(event) => {
                if (
                  event.target === event.currentTarget &&
                  !isDeletingOpportunity
                )
                  setPendingDeleteOpportunity(null);
              }}
            >
              <section
                className="profile-edit-modal confirmation-modal flex max-h-[80dvh] w-[min(100%,_420px)] flex-col overflow-hidden rounded-[18px] border border-[#303a3e] bg-[#151C18] p-0 shadow-[0_24px_80px_rgb(0_0_0_/_45%)] [&::-webkit-scrollbar]:hidden"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-opportunity-heading"
                aria-describedby="delete-opportunity-description"
              >
                <ModalHeader>
                  <h2
                    className="max-[600px]:[font-size:20px]"
                    id="delete-opportunity-heading"
                  >
                    Delete opportunity?
                  </h2>
                  <ModalCloseButton
                    type="button"
                    label="Close confirmation"
                    onClick={() => setPendingDeleteOpportunity(null)}
                    disabled={isDeletingOpportunity}
                  >
                    <X className="size-5" aria-hidden="true" />
                  </ModalCloseButton>
                </ModalHeader>
                <div className="profile-modal-scroll [&::-webkit-scrollbar]:hidden confirmation-content [min-height:0] [flex:1_1_auto] [overflow-y:auto] [padding:20px_24px] [overscroll-behavior:contain] [scrollbar-width:none] [padding:16px]">
                  <p
                    className="[margin:0] [color:#c0cece] leading-relaxed"
                    id="delete-opportunity-description"
                  >
                    This will remove the opportunity from your profile and
                    Discover. This action can’t be undone.
                  </p>
                  {deleteOpportunityError && (
                    <p
                      className="form-message [color:#ffaaaa] [font-size:14px] leading-normal [margin:18px_0_0]"
                      role="alert"
                    >
                      {deleteOpportunityError}
                    </p>
                  )}
                </div>
                <ModalFooter>
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => setPendingDeleteOpportunity(null)}
                    disabled={isDeletingOpportunity}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    className="[padding-inline:12px] [font-size:14px]"
                    type="button"
                    onClick={confirmDeleteOpportunity}
                    disabled={isDeletingOpportunity}
                  >
                    {isDeletingOpportunity
                      ? "Deleting..."
                      : "Delete opportunity"}
                  </Button>
                </ModalFooter>
              </section>
            </div>
          )}
          {pendingCompleteOpportunity && (
            <div
              className="profile-modal-backdrop confirmation-backdrop [position:fixed] [z-index:50] [inset:0] [display:grid] [place-items:center] [overflow:hidden] [padding:16px] [background:rgb(3_8_10_/_78%)]"
              onMouseDown={(event) => {
                if (
                  event.target === event.currentTarget &&
                  !isCompletingOpportunity
                )
                  setPendingCompleteOpportunity(null);
              }}
            >
              <section
                className="profile-edit-modal confirmation-modal [display:flex] [width:min(100%,_420px)] [height:auto] [max-height:80dvh] [flex-direction:column] [overflow:hidden] [padding:0] [border:1px_solid_#303a3e] [border-radius:18px] [background:#151C18] [box-shadow:0_24px_80px_rgb(0_0_0_/_45%)]"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="complete-opportunity-heading"
                aria-describedby="complete-opportunity-description"
              >
                <ModalHeader>
                  <h2
                    className="max-[600px]:[font-size:20px]"
                    id="complete-opportunity-heading"
                  >
                    Mark this opportunity as completed?
                  </h2>
                  <ModalCloseButton
                    type="button"
                    label="Close confirmation"
                    onClick={() => setPendingCompleteOpportunity(null)}
                    disabled={isCompletingOpportunity}
                  >
                    <X className="size-5" aria-hidden="true" />
                  </ModalCloseButton>
                </ModalHeader>
                <div className="profile-modal-scroll confirmation-content [min-height:0] [flex:1_1_auto] [overflow-y:auto] [padding:16px_20px]">
                  <p
                    className="[margin:0] [color:#c0cece] leading-relaxed"
                    id="complete-opportunity-description"
                  >
                    This ends recruiting and closes pending requests. You
                    cannot reopen the opportunity afterward. It will remain on
                    your profile and in Discover as completed work.
                  </p>
                  {completeOpportunityError && (
                    <p className="form-message [color:#ffaaaa] [font-size:14px] leading-normal [margin:18px_0_0]" role="alert">
                      {completeOpportunityError}
                    </p>
                  )}
                </div>
                <ModalFooter>
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => setPendingCompleteOpportunity(null)}
                    disabled={isCompletingOpportunity}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={confirmCompleteOpportunity}
                    disabled={isCompletingOpportunity}
                  >
                    {isCompletingOpportunity
                      ? "Completing..."
                      : "Mark completed"}
                  </Button>
                </ModalFooter>
              </section>
            </div>
          )}
          {user && isOpportunityComposerOpen && (
            <OpportunityComposer
              editingOpportunityId={editingOpportunityId}
              opportunityForm={opportunityForm}
              setOpportunityForm={setOpportunityForm}
              opportunitySkillDraft={opportunitySkillDraft}
              setOpportunitySkillDraft={setOpportunitySkillDraft}
              fieldErrors={fieldErrors}
              message={message}
              setFieldErrors={setFieldErrors}
              handleOpportunityFormChange={handleOpportunityFormChange}
              addOpportunitySkill={addOpportunitySkill}
              handleOpportunitySubmit={handleOpportunitySubmit}
              isSubmitting={isSubmitting}
              onClose={() => {
                setIsOpportunityComposerOpen(false);
                setEditingOpportunityId(null);
                setOpportunityForm(emptyOpportunityForm);
                setOpportunitySkillDraft("");
                setFieldErrors({});
                setMessage("");
              }}
            />
          )}
          {activeCommentsOpportunity && (
            <CommentsDialog
              opportunity={activeCommentsOpportunity}
              user={user}
              isOwner={Boolean(
                user && user.id === activeCommentsOpportunity.owner.id,
              )}
              onClose={() => setActiveCommentsOpportunity(null)}
              onCommentCountChange={handleCommentCountChange}
            />
          )}
          {authPromptType && !user && authPromptContent[authPromptType] && (
            <div
              className="auth-join-overlay"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  closeAuthPrompt();
                }
              }}
            >
              <section
                className="auth-join-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="join-prompt-title"
                aria-describedby="join-prompt-reason"
                id="join-prompt-dialog"
              >
                <button
                  className="auth-join-close"
                  ref={authPromptCloseRef}
                  type="button"
                  onClick={() => closeAuthPrompt()}
                  aria-label="Close sign-in prompt"
                >
                  <X className="[width:16px] [height:16px]" aria-hidden="true" focusable="false" />
                </button>
                <div className="auth-join-icon">
                  <AuthPromptIcon name={authPromptContent[authPromptType].icon} />
                </div>
                <h2 className="auth-join-title" id="join-prompt-title">
                  {authPromptContent[authPromptType].title}
                </h2>
                <p className="auth-join-description" id="join-prompt-reason">
                  {authPromptContent[authPromptType].description}
                </p>
                <Button
                  variant="primary"
                  className="auth-join-create"
                  type="button"
                  onClick={() => {
                    closeAuthPrompt(false);
                    setMode("register");
                    setPage("auth");
                  }}
                >
                  Create account
                </Button>
                <p className="auth-join-signin">
                  Already have an account?{" "}
                  <button
                    className="auth-join-signin-link"
                    type="button"
                    onClick={() => {
                      closeAuthPrompt(false);
                      setMode("login");
                      setPage("auth");
                    }}
                  >
                    Sign in
                  </button>
                </p>
              </section>
            </div>
          )}
        </div>
        {!user && !isCheckingSession && (
          <aside className="signed-out-account-banner fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-0 py-2 max-[760px]:hidden" aria-label="EthioDev account actions">
            <div className="mx-auto grid w-[calc(100%_-_clamp(16px,calc(14.9vw_-_42px),240px))] max-w-[1680px] grid-cols-[250px_minmax(0,1fr)] max-[1024px]:grid-cols-[72px_minmax(0,1fr)] max-[760px]:w-full max-[760px]:grid-cols-1">
              <div className="col-start-1 flex min-w-0 items-center px-3 py-2 max-[1024px]:hidden">
                <p className="m-0 text-sm font-medium text-ink">Build together. Find your next collaborator.</p>
              </div>
              <div className="col-start-2 mx-auto flex min-h-14 w-full max-w-[1200px] items-center justify-end gap-6 px-8 py-0 max-[1024px]:justify-between max-[760px]:col-start-1 max-[760px]:gap-3 max-[760px]:px-4 max-[420px]:px-3">
                <div className="hidden min-w-0 max-[1024px]:block">
                  <p className="m-0 text-sm font-medium text-ink">Build together. Find your next collaborator.</p>
                </div>
                <div className="flex shrink-0 items-center gap-3 max-[760px]:gap-2">
                  <Button
                    variant="secondary"
                    className="!min-h-11 shrink-0 whitespace-nowrap px-3 text-sm"
                    type="button"
                    onClick={() => openAuthPage("login")}
                  >
                    Sign in
                  </Button>
                  <Button
                    variant="primary"
                    className="!min-h-11 !w-auto min-w-[80px] shrink-0 whitespace-nowrap px-3 text-sm"
                    type="button"
                    onClick={() => openAuthPage("register")}
                  >
                    Join
                  </Button>
                </div>
              </div>
            </div>
          </aside>
        )}
        {isMobileAuthOpen && page === "discover" && (
          <div
            ref={mobileAuthDialogRef}
            className={`mobile-auth-overlay${isMobileAuthClosing ? " is-closing" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-heading"
            tabIndex={-1}
          >
            {authPage}
          </div>
        )}
        <ProfileOnboardingDialog
          open={Boolean(user?.profileDetailsPromptPending && !publicUsername)}
          userName={user?.name}
          values={profileDetails}
          onChange={handleProfileDetailsChange}
          errors={fieldErrors}
          message={message}
          isSubmitting={isSubmitting}
          onSubmit={handleProfileDetailsSubmit}
          onSkip={() => handleProfileDetailsSubmit(undefined, true)}
        />
      </div>
    );
  }

  return authPage;
}

export default App;
