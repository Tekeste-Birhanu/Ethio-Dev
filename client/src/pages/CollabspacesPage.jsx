import { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmDialog, modalBackdropClass, modalBodyClass, modalWidePanelClass } from "../components/ui.jsx";
import { useDialogA11y } from "../hooks/useDialogA11y.js";
import CollabspaceDrawer from "../components/CollabspaceDrawer.jsx";
import CollabspaceGroupChat from "./CollabspaceGroupChat.jsx";
import CollabspaceTaskboard from "./CollabspaceTaskboard.jsx";

const COLLABSPACE_DRAWER_STORAGE_KEY = "collabspaces:detailsPanelOpen";

function readStoredCollabspaceDrawerOpen() {
  try {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(COLLABSPACE_DRAWER_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function writeStoredCollabspaceDrawerOpen(open) {
  try {
    window.localStorage.setItem(
      COLLABSPACE_DRAWER_STORAGE_KEY,
      open ? "true" : "false",
    );
  } catch {
    // Storage may be unavailable.
  }
}

function getErrorMessage(result, fallback) {
  return result.error?.message ?? fallback;
}

function CollabspaceItem({ collabspace, isSelected, onOpen }) {
  const members = collabspace.members ?? [];
  const memberCount = collabspace.memberCount ?? members.length;
  const taskCount = collabspace.taskCount ?? 0;

  return (
    <button
      className={`flex min-h-[76px] w-full items-center gap-4 rounded-[20px] border border-[#20352b] bg-[rgb(12_20_16_/_72%)] px-4 py-3 text-left text-ink transition-colors hover:bg-[#101c17] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent sm:gap-5 sm:px-6 ${isSelected ? "bg-[#101c17]" : ""}`}
      type="button"
      onClick={() => onOpen(collabspace.id)}
      aria-current={isSelected ? "page" : undefined}
    >
      <span className="grid min-w-0 flex-1 gap-2">
        <span className="truncate text-base font-semibold text-[#edf5f1]">
          {collabspace.name}
        </span>
        <span className="text-xs text-[#768b81]">
          {memberCount} {memberCount === 1 ? "member" : "members"} · {taskCount}{" "}
          {taskCount === 1 ? "task" : "tasks"}
        </span>
      </span>
      <span
        className="ml-auto flex shrink-0 items-center pl-2"
        aria-label={`${members.length} active members`}
      >
        {members.slice(0, 3).map((member, index) => {
          const initials = (member.name || member.username || "?")
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
          const avatarColors = [
            "bg-[#243958] text-[#9cc4ff]",
            "bg-[#514323] text-[#f4d56d]",
            "bg-[#183b2f] text-[#8ce6b7]",
          ];
          return (
            <span
              className={`-ml-2 grid size-9 place-items-center rounded-full border-2 border-[#0b110e] text-xs font-semibold ${avatarColors[index % avatarColors.length]}`}
              key={member.id}
              aria-hidden="true"
            >
              {initials}
            </span>
          );
        })}
        {members.length > 3 && (
          <span className="-ml-2 grid size-9 place-items-center rounded-full border-2 border-[#0b110e] bg-[#26332d] text-xs font-semibold text-[#c5d3cb]">
            +{members.length - 3}
          </span>
        )}
      </span>
      {collabspace.unreadCount > 0 && (
        <span
          className="grid min-h-6 min-w-6 shrink-0 place-items-center rounded-full bg-[#45d695] px-2 text-xs font-semibold text-[#06120c]"
          aria-label={`${collabspace.unreadCount} unread group messages`}
        >
          {collabspace.unreadCount}
        </span>
      )}
      <span
        className="grid size-8 shrink-0 place-items-center rounded-[9px] text-[#597067] transition hover:translate-x-0.5"
        aria-hidden="true"
      >
        <svg
          className="size-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </span>
    </button>
  );
}

function CollabspaceCard({ collabspace, onOpen }) {
  const members = collabspace.members ?? [];
  const memberCount = collabspace.memberCount ?? members.length;
  const taskCount = collabspace.taskCount ?? 0;

  return (
    <button
      className="grid min-h-[112px] content-between gap-3 rounded-[20px] border border-[#20352b] bg-[rgb(12_20_16_/_72%)] p-5 text-left text-ink transition-colors hover:bg-[#101c17] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      type="button"
      onClick={() => onOpen(collabspace.id)}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate text-base font-semibold text-[#edf5f1]">
          {collabspace.name}
        </span>
        {collabspace.unreadCount > 0 && (
          <span
            className="grid size-5 shrink-0 place-items-center rounded-full bg-[#45d695] text-xs font-semibold text-[#06120c]"
            aria-label={`${collabspace.unreadCount} unread group messages`}
          >
            {collabspace.unreadCount}
          </span>
        )}
      </span>
      <span className="flex items-center justify-between gap-3">
        <span className="text-sm text-[#84978e]">
          {memberCount} {memberCount === 1 ? "member" : "members"} · {taskCount}{" "}
          {taskCount === 1 ? "task" : "tasks"}
        </span>
        <span
          className="flex shrink-0 items-center pl-1"
          aria-label={`${members.length} active members`}
        >
          {members.slice(0, 3).map((member, index) => {
            const initials = (member.name || member.username || "?")
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part.charAt(0).toUpperCase())
              .join("");
            const colors = [
              "bg-[#243958] text-[#9cc4ff]",
              "bg-[#514323] text-[#f4d56d]",
              "bg-[#183b2f] text-[#8ce6b7]",
            ];
            return (
              <span
                className={`-ml-2 first:ml-0 grid size-7 place-items-center rounded-full border-2 border-[#0b110e] text-xs font-semibold ${colors[index % colors.length]}`}
                key={member.id}
                aria-hidden="true"
              >
                {initials}
              </span>
            );
          })}
        </span>
      </span>
    </button>
  );
}

export default function CollabspacesPage({
  selectedId = "",
  user,
  onOpen,
  onBack,
}) {
  const [collabspaces, setCollabspaces] = useState([]);
  const [collabspaceQuery, setCollabspaceQuery] = useState("");
  const [collabspaceView, setCollabspaceView] = useState("grid");
  const [selected, setSelected] = useState(null);
  const [tabSelection, setTabSelection] = useState({
    collabspaceId: "",
    tab: "chat",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const createDialogRef = useRef(null);
  useDialogA11y(createDialogRef, {
    open: isCreateOpen,
    onClose: () => {
      if (!isCreating) {
        setIsCreateOpen(false);
        setCreateError("");
      }
    },
  });
  const [newCollabspaceName, setNewCollabspaceName] = useState("");
  const [createError, setCreateError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [errorState, setErrorState] = useState({ key: "", message: "" });
  const [memberActionError, setMemberActionError] = useState("");
  const [memberActionPending, setMemberActionPending] = useState(false);
  const [deleteCollabspaceError, setDeleteCollabspaceError] = useState("");
  const [isDeletingCollabspace, setIsDeletingCollabspace] = useState(false);
  const [isSavingName, setIsSavingName] = useState(false);
  const [isUpdatingMute, setIsUpdatingMute] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(
    readStoredCollabspaceDrawerOpen,
  );
  const [settingsError, setSettingsError] = useState("");
  const [muteError, setMuteError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const closeConfirmation = useCallback(() => setConfirmation(null), []);
  const setCollabspaceDrawerOpen = useCallback((open) => {
    setIsDrawerOpen(open);
    writeStoredCollabspaceDrawerOpen(open);
  }, []);
  const closeDrawer = useCallback(
    () => setCollabspaceDrawerOpen(false),
    [setCollabspaceDrawerOpen],
  );

  // Close drawer on Escape
  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const handler = (e) => {
      if (e.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isDrawerOpen, closeDrawer]);

  const selectedTab =
    tabSelection.collabspaceId === selectedId ? tabSelection.tab : "chat";
  const normalizedCollabspaceQuery = collabspaceQuery
    .trim()
    .toLocaleLowerCase();
  const filteredCollabspaces = normalizedCollabspaceQuery
    ? collabspaces.filter((collabspace) =>
        collabspace.name
          .toLocaleLowerCase()
          .includes(normalizedCollabspaceQuery),
      )
    : collabspaces;

  useEffect(() => {
    let active = true;
    let isLoadingList = false;

    const refreshList = async () => {
      if (isLoadingList) return;
      isLoadingList = true;
      try {
        const response = await fetch("/api/collabspaces");
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            getErrorMessage(result, "Could not load Collabspaces."),
          );
        if (active) {
          setCollabspaces(result.collabspaces ?? []);
          setErrorState((current) =>
            current.key === "list" ? { key: "", message: "" } : current,
          );
        }
      } catch (loadError) {
        if (active)
          setErrorState({
            key: "list",
            message: loadError.message || "Could not load Collabspaces.",
          });
      } finally {
        isLoadingList = false;
        if (active) setIsLoading(false);
      }
    };

    if (!selectedId) refreshList();
    const intervalId = selectedId
      ? null
      : window.setInterval(refreshList, 15000);

    return () => {
      active = false;
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return undefined;

    let active = true;
    fetch(`/api/collabspaces/${encodeURIComponent(selectedId)}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            getErrorMessage(result, "Could not load this Collabspace."),
          );
        if (active) {
          setSelected(result.collabspace);
        }
      })
      .catch((loadError) => {
        if (active)
          setErrorState({
            key: selectedId,
            message: loadError.message || "Could not load this Collabspace.",
          });
      });

    return () => {
      active = false;
    };
  }, [selectedId]);

  const handleUnreadCountChange = useCallback(
    (count) => {
      setCollabspaces((current) =>
        current.map((collabspace) =>
          collabspace.id === selectedId
            ? { ...collabspace, unreadCount: count }
            : collabspace,
        ),
      );
    },
    [selectedId],
  );

  const performMemberAction = useCallback(
    async (targetUserId, action, role) => {
      if (!selected || memberActionPending) return;
      const isSelf = targetUserId === user?.id;
      setMemberActionPending(true);
      setMemberActionError("");
      try {
        const response = await fetch(
          action === "role"
            ? `/api/collabspaces/${encodeURIComponent(selected.id)}/members/${encodeURIComponent(targetUserId)}/role`
            : `/api/collabspaces/${encodeURIComponent(selected.id)}/members/${encodeURIComponent(targetUserId)}`,
          {
            method: action === "role" ? "PATCH" : "DELETE",
            headers: { "Content-Type": "application/json" },
            ...(action === "role" ? { body: JSON.stringify({ role }) } : {}),
          },
        );
        const result = response.status === 204 ? {} : await response.json();
        if (!response.ok)
          throw new Error(
            getErrorMessage(result, "Could not update Collabspace members."),
          );
        if (isSelf) {
          onBack();
          return;
        }
        const refreshedResponse = await fetch(
          `/api/collabspaces/${encodeURIComponent(selected.id)}`,
        );
        const refreshedResult = await refreshedResponse.json();
        if (!refreshedResponse.ok)
          throw new Error(
            getErrorMessage(
              refreshedResult,
              "The change was saved, but the member list could not be refreshed.",
            ),
          );
        setSelected(refreshedResult.collabspace);
      } catch (actionError) {
        setMemberActionError(
          actionError.message || "Could not update Collabspace members.",
        );
      } finally {
        setMemberActionPending(false);
      }
    },
    [memberActionPending, onBack, selected, user?.id],
  );

  const handleMemberAction = useCallback(
    (targetUserId, action, role) => {
      if (!selected || memberActionPending) return;
      const isSelf = targetUserId === user?.id;
      const actionLabel =
        action === "role"
          ? role === "ADMIN"
            ? "Make admin"
            : "Remove admin role"
          : isSelf
            ? "Leave Collabspace"
            : "Remove member";
      const description =
        action === "role"
          ? `Are you sure you want to ${actionLabel.toLocaleLowerCase()}?`
          : `Are you sure you want to ${actionLabel.toLocaleLowerCase()}? Their access ends immediately. Any open tasks become unassigned, and the rest of the team keeps chat and task history.`;
      setConfirmation({
        title:
          action === "role"
            ? "Change member role?"
            : isSelf
              ? "Leave Collabspace?"
              : "Remove member?",
        description,
        confirmLabel: actionLabel,
        onConfirm: () => performMemberAction(targetUserId, action, role),
      });
    },
    [memberActionPending, performMemberAction, selected, user?.id],
  );

  const handleRenameCollabspace = useCallback(
    async (nextName) => {
      if (!selected || isSavingName) return false;
      const name = nextName.trim();
      if (!name || name.length > 100) {
        setSettingsError("Enter a Collabspace name up to 100 characters.");
        return false;
      }
      if (name === selected.name) return true;

      setIsSavingName(true);
      setSettingsError("");
      try {
        const response = await fetch(
          `/api/collabspaces/${encodeURIComponent(selected.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          },
        );
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            getErrorMessage(result, "Could not rename this Collabspace."),
          );
        setSelected((current) =>
          current?.id === selected.id
            ? { ...current, name: result.collabspace.name }
            : current,
        );
        setCollabspaces((current) =>
          current.map((collabspace) =>
            collabspace.id === selected.id
              ? { ...collabspace, name: result.collabspace.name }
              : collabspace,
          ),
        );
        return true;
      } catch (renameError) {
        setSettingsError(
          renameError.message ||
            "Could not reach the server. Check your connection and try again.",
        );
        return false;
      } finally {
        setIsSavingName(false);
      }
    },
    [isSavingName, selected],
  );

  const handleMuteCollabspace = useCallback(async () => {
    if (!selected || isUpdatingMute) return;
    const muted = !selected.isMuted;
    setIsUpdatingMute(true);
    setMuteError("");
    try {
      const response = await fetch(
        `/api/collabspaces/${encodeURIComponent(selected.id)}/mute`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ muted }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(getErrorMessage(result, "Could not update mute settings."));
      setSelected((current) =>
        current?.id === selected.id
          ? { ...current, isMuted: result.muted }
          : current,
      );
      setCollabspaces((current) =>
        current.map((collabspace) =>
          collabspace.id === selected.id
            ? { ...collabspace, isMuted: result.muted }
            : collabspace,
        ),
      );
    } catch (error) {
      setMuteError(error.message || "Could not update mute settings.");
    } finally {
      setIsUpdatingMute(false);
    }
  }, [isUpdatingMute, selected]);

  const performDeleteCollabspace = useCallback(async () => {
    if (!selected || isDeletingCollabspace) return;
    setIsDeletingCollabspace(true);
    setDeleteCollabspaceError("");
    try {
      const response = await fetch(
        `/api/collabspaces/${encodeURIComponent(selected.id)}`,
        {
          method: "DELETE",
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok) {
        const result = await response.json();
        throw new Error(
          getErrorMessage(result, "Could not delete this Collabspace."),
        );
      }
      onBack();
    } catch (deleteError) {
      setDeleteCollabspaceError(
        deleteError.name === "TimeoutError"
          ? "The request timed out. Check your connection and try again."
          : deleteError.message ||
              "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsDeletingCollabspace(false);
    }
  }, [isDeletingCollabspace, onBack, selected]);

  const handleDeleteCollabspace = useCallback(() => {
    if (!selected || isDeletingCollabspace) return;
    setConfirmation({
      title: `Delete “${selected.name}”?`,
      description:
        "Every member will lose access, and the group chat and task history will be permanently removed. This cannot be undone.",
      requiredText: selected.name,
      confirmLabel: "Delete collabspace",
      onConfirm: performDeleteCollabspace,
    });
  }, [isDeletingCollabspace, performDeleteCollabspace, selected]);

  const handleLeaveCollabspace = useCallback(() => {
    if (!selected || !user?.id || memberActionPending) return;
    setConfirmation({
      title: "Leave Collabspace?",
      description:
        "Your access will end immediately. Any open tasks assigned to you become unassigned, and the rest of the team keeps chat and task history.",
      confirmLabel: "Leave collabspace",
      onConfirm: () => performMemberAction(user.id, "access"),
    });
  }, [memberActionPending, performMemberAction, selected, user]);

  const handleCreateCollabspace = async (event) => {
    event.preventDefault();
    const name = newCollabspaceName.trim();
    if (!name || name.length > 100) {
      setCreateError("Enter a Collabspace name up to 100 characters.");
      return;
    }

    setIsCreating(true);
    setCreateError("");
    try {
      const response = await fetch("/api/collabspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          getErrorMessage(result, "Could not create the Collabspace."),
        );
      setNewCollabspaceName("");
      setIsCreateOpen(false);
      onOpen(result.collabspace.id);
    } catch (createRequestError) {
      setCreateError(
        createRequestError.message ||
          "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <main
      className={`min-w-0 bg-page text-ink ${selectedId ? "flex h-full min-h-0 w-full flex-col overflow-hidden max-[760px]:h-[calc(100dvh-68px-env(safe-area-inset-bottom))] max-[760px]:px-0 max-[760px]:pt-0 max-[760px]:pb-0 max-[1024px]:mx-auto max-[1024px]:max-w-[1200px] min-[761px]:max-[1024px]:px-8 min-[761px]:max-[1024px]:pt-4 min-[761px]:max-[1024px]:pb-4 min-[1025px]:max-w-none" : "mx-auto min-h-[100dvh] w-full max-w-[1200px] px-8 pt-4 pb-8 max-[760px]:px-4 max-[760px]:pt-4 max-[760px]:pb-[calc(104px+env(safe-area-inset-bottom))]"}`}
    >
      <ConfirmDialog confirmation={confirmation} onClose={closeConfirmation} />
      {selectedId ? (
        <div className="relative flex min-h-0 w-full flex-1 flex-row overflow-hidden max-[760px]:h-full min-[761px]:max-[1024px]:h-[calc(100dvh-2rem)]">
          {errorState.key === selectedId ? (
            <p
              className="rounded-xl border border-[#303a3e] p-6 text-center text-muted"
              role="alert"
            >
              {errorState.message}
            </p>
          ) : selected?.id !== selectedId ? (
            <p
              className="rounded-xl border border-[#303a3e] p-6 text-center text-muted"
              role="status"
            >
              Loading Collabspace...
            </p>
          ) : (
            <>
              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <header className="shrink-0 border-b border-[#293236] bg-page max-[760px]:pt-[env(safe-area-inset-top)]">
                {/* Space name and conversation controls */}
                <div className="flex min-h-[52px] items-center gap-2 px-3 pt-2 min-[761px]:px-4 min-[761px]:pt-3">
                  <button
                    className="grid size-11 shrink-0 place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-[#20292d] hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    type="button"
                    onClick={onBack}
                    aria-label="Back to Collabspaces"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="size-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>
                  <div className="min-w-0 flex-1">
                    <h1 className="m-0 truncate text-base font-semibold tracking-normal text-ink">
                      {selected.name}
                    </h1>
                  </div>
                  <button
                    className={`ml-auto grid size-10 shrink-0 place-items-center rounded-full outline-none hover:bg-[#20292d] hover:text-ink focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#48C97B] ${isDrawerOpen ? "bg-[#20292d] text-[#68D996]" : "text-muted"}`}
                    type="button"
                    title="Collabspace details"
                    aria-label="Collabspace details"
                    aria-expanded={isDrawerOpen}
                    aria-controls="collabspace-drawer"
                    onClick={() =>
                      setCollabspaceDrawerOpen(!isDrawerOpen)
                    }
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3.5" y="4" width="17" height="16" rx="2" />
                      <path d="M15 4v16" />
                    </svg>
                  </button>
                </div>
                {/* Row 2: underline tabs (Chat, Tasks) */}
                <div
                  className="flex"
                  role="tablist"
                  aria-label="Collabspace sections"
                >
                  {[
                    {
                      key: "chat",
                      label: "Chat",
                      id: "collabspace-chat-tab",
                    },
                    {
                      key: "taskboard",
                      label: "Tasks",
                      id: "collabspace-taskboard-tab",
                    },
                  ].map(({ key, label, id }) => (
                    <button
                      key={key}
                      id={id}
                      type="button"
                      role="tab"
                      tabIndex={selectedTab === key ? 0 : -1}
                      aria-selected={selectedTab === key}
                      className={`flex-1 border-0 bg-transparent py-3 text-center text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${selectedTab === key ? "border-b-2 border-accent text-accent" : "border-b-2 border-transparent text-muted hover:text-ink"}`}
                      onClick={() =>
                        setTabSelection({
                          collabspaceId: selected.id,
                          tab: key,
                        })
                      }
                      onKeyDown={(event) => {
                        const keys = ["chat", "taskboard"];
                        const currentIndex = keys.indexOf(key);
                        const nextIndex =
                          event.key === "ArrowRight"
                            ? (currentIndex + 1) % keys.length
                            : event.key === "ArrowLeft"
                              ? (currentIndex - 1 + keys.length) % keys.length
                              : event.key === "Home"
                                ? 0
                                : event.key === "End"
                                  ? keys.length - 1
                                  : -1;
                        if (nextIndex < 0) return;
                        event.preventDefault();
                        const nextKey = keys[nextIndex];
                        event.currentTarget
                          .closest('[role="tablist"]')
                          ?.querySelector(`[id="collabspace-${nextKey}-tab"]`)
                          ?.focus();
                        setTabSelection({
                          collabspaceId: selected.id,
                          tab: nextKey,
                        });
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </header>

              <div className="flex min-h-0 flex-1 flex-col">
                {selectedTab === "chat" ? (
                  <section
                    className="flex min-h-0 flex-1 flex-col"
                    id="collabspace-chat-panel"
                    role="tabpanel"
                    aria-labelledby="collabspace-chat-tab"
                  >
                    <CollabspaceGroupChat
                      key={selected.id}
                      collabspaceId={selected.id}
                      userId={user?.id}
                      onUnreadCountChange={handleUnreadCountChange}
                    />
                  </section>
                ) : selectedTab === "taskboard" ? (
                  <section
                    className="min-h-0 flex-1 overflow-y-auto max-[760px]:pb-[calc(env(safe-area-inset-bottom)+16px)]"
                    id="collabspace-taskboard-panel"
                    role="tabpanel"
                    aria-labelledby="collabspace-taskboard-tab"
                  >
                    <CollabspaceTaskboard
                      key={selected.id}
                      collabspaceId={selected.id}
                      isDrawerOpen={isDrawerOpen}
                      role={
                        selected.memberships.find(
                          (membership) => membership.user.id === user?.id,
                        )?.role
                      }
                      userId={user?.id}
                    />
                  </section>
                ) : null}
              </div>
              </div>
              <CollabspaceDrawer
                key={`${selected.id}-${isDrawerOpen ? "open" : "closed"}`}
                open={isDrawerOpen}
                onClose={closeDrawer}
                selected={selected}
                user={user}
                memberActionPending={memberActionPending}
                memberActionError={memberActionError}
                onMemberAction={handleMemberAction}
                onRename={handleRenameCollabspace}
                onMute={handleMuteCollabspace}
                onDelete={handleDeleteCollabspace}
                onLeave={handleLeaveCollabspace}
                isSavingName={isSavingName}
                renameError={settingsError}
                muteError={muteError}
                deleteError={deleteCollabspaceError}
                isUpdatingMute={isUpdatingMute}
                isDeletingCollabspace={isDeletingCollabspace}
              />
            </>
          )}
        </div>
      ) : (
        <div className="mx-auto min-h-[calc(100dvh-4rem)] w-full max-w-[1200px]">
          {isCreateOpen && (
            <div
              className={modalBackdropClass}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isCreating) {
                  setIsCreateOpen(false);
                  setCreateError("");
                }
              }}
            >
              <form
                ref={createDialogRef}
                className={`${modalWidePanelClass} ${modalBodyClass} grid gap-4`}
                onSubmit={handleCreateCollabspace}
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-collabspace-title"
              >
                <h2
                  className="m-0 text-lg font-semibold"
                  id="create-collabspace-title"
                >
                  Create a Collabspace
                </h2>
                <div className="flex flex-wrap items-end gap-3">
                  <label
                    className="grid min-w-[220px] flex-1 gap-2 text-sm font-semibold"
                    htmlFor="new-collabspace-name"
                  >
                    Name
                    <input
                      className="min-h-12 w-full rounded-xl border border-[#354044] bg-[#141A16] px-4 text-base text-ink outline-none placeholder:text-[#87979c] focus:border-[#48C97B]"
                      id="new-collabspace-name"
                      maxLength={100}
                      name="name"
                      onChange={(event) =>
                        setNewCollabspaceName(event.target.value)
                      }
                      placeholder="For example, Study Planner team"
                      required
                      value={newCollabspaceName}
                    />
                  </label>
                  <div className="flex shrink-0 gap-3">
                    <button
                      className="min-h-11 rounded-xl border border-[#354044] bg-transparent px-4 font-semibold text-ink hover:bg-[#20292d]"
                      type="button"
                      disabled={isCreating}
                      onClick={() => {
                        setIsCreateOpen(false);
                        setCreateError("");
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      className="min-h-10 rounded-lg border-0 bg-button px-5 text-sm font-semibold text-[#f4fff7] hover:bg-button-hover disabled:cursor-not-allowed disabled:opacity-50"
                      type="submit"
                      disabled={isCreating || !newCollabspaceName.trim()}
                    >
                      {isCreating ? "Creating…" : "Create"}
                    </button>
                  </div>
                </div>
                {createError && (
                  <p className="m-0 text-sm text-[#ffb6be]" role="alert">
                    {createError}
                  </p>
                )}
              </form>
            </div>
          )}
          <section
            className="mx-auto mt-2 w-full max-w-none"
            aria-label="Collabspaces"
          >
            <h1 className="sr-only">Collabspaces</h1>
            <div className="mb-6">
              <div className="flex items-center gap-3">
                {!isLoading && !errorState.key && collabspaces.length > 0 ? (
                  <label className="relative min-w-0 flex-1 max-w-[360px]">
                    <span className="sr-only">Search spaces</span>
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-[#748486]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-4-4" />
                    </svg>
                    <input
                      className="h-11 w-full rounded-xl border border-[#29332f] bg-composer pl-10 pr-10 text-sm text-ink placeholder:text-[#788588] focus:border-[#48C97B] focus:outline-none focus:ring-2 focus:ring-[#48C97B]/20"
                      type="search"
                      aria-label="Search spaces"
                      value={collabspaceQuery}
                      onChange={(event) =>
                        setCollabspaceQuery(event.target.value)
                      }
                      placeholder="Search spaces"
                    />
                    {collabspaceQuery && (
                      <button
                        className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md border-0 bg-transparent text-muted hover:bg-white/5 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                        type="button"
                        onClick={() => setCollabspaceQuery("")}
                        aria-label="Clear space search"
                      >
                        <span aria-hidden="true">x</span>
                      </button>
                    )}
                  </label>
                ) : null}
                {!isLoading && !errorState.key && collabspaces.length > 0 && (
                  <div
                    className="flex h-11 items-center gap-1 rounded-xl border border-[#29332f] bg-[#101713] p-1"
                    role="group"
                    aria-label="Collabspace layout"
                  >
                    {[
                      { view: "grid", label: "Grid view" },
                      { view: "list", label: "List view" },
                    ].map(({ view, label }) => (
                      <button
                        key={view}
                        className={`grid size-9 place-items-center rounded-lg border-0 transition ${collabspaceView === view ? "bg-[#182820] text-[#55d188]" : "bg-transparent text-[#768b81] hover:text-[#dce9e1]"}`}
                        type="button"
                        aria-label={label}
                        aria-pressed={collabspaceView === view}
                        onClick={() => setCollabspaceView(view)}
                      >
                        {view === "grid" ? (
                          <svg
                            aria-hidden="true"
                            className="size-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="4" y="4" width="6" height="6" rx="1" />
                            <rect x="14" y="4" width="6" height="6" rx="1" />
                            <rect x="4" y="14" width="6" height="6" rx="1" />
                            <rect x="14" y="14" width="6" height="6" rx="1" />
                          </svg>
                        ) : (
                          <svg
                            aria-hidden="true"
                            className="size-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M9 6h11M9 12h11M9 18h11" />
                            <circle
                              cx="4.5"
                              cy="6"
                              r=".7"
                              fill="currentColor"
                            />
                            <circle
                              cx="4.5"
                              cy="12"
                              r=".7"
                              fill="currentColor"
                            />
                            <circle
                              cx="4.5"
                              cy="18"
                              r=".7"
                              fill="currentColor"
                            />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  className="ml-auto flex h-11 shrink-0 items-center gap-2 rounded-xl border-0 bg-button px-4 text-sm font-semibold text-[#f4fff7] transition hover:bg-button-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus max-[760px]:px-3"
                  type="button"
                  onClick={() => {
                    setCreateError("");
                    setIsCreateOpen(true);
                  }}
                >
                  <svg
                    aria-hidden="true"
                    className="size-[18px]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span className="max-[760px]:sr-only">
                    Create collabspace
                  </span>
                  <span className="hidden max-[760px]:inline max-[380px]:hidden">
                    Create
                  </span>
                </button>
              </div>
            </div>
            {errorState.key === "list" ? (
              <p
                className="m-0 rounded-2xl border border-[#303a3e] p-6 text-center text-muted"
                role="alert"
              >
                {errorState.message}
              </p>
            ) : isLoading ? (
              <p
                className="m-0 rounded-2xl border border-[#21332b] bg-[#101512] p-6 text-center text-muted"
                role="status"
              >
                Loading Collabspaces...
              </p>
            ) : collabspaces.length ? (
              <>
                {filteredCollabspaces.length ? (
                  collabspaceView === "grid" ? (
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                      {filteredCollabspaces.map((collabspace) => (
                        <CollabspaceCard
                          key={collabspace.id}
                          collabspace={collabspace}
                          onOpen={onOpen}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {filteredCollabspaces.map((collabspace) => (
                        <CollabspaceItem
                          key={collabspace.id}
                          collabspace={collabspace}
                          onOpen={onOpen}
                        />
                      ))}
                    </div>
                  )
                ) : (
                  <p className="m-0 py-5 text-sm text-muted" role="status">
                    No collabspaces match &quot;{collabspaceQuery.trim()}&quot;.
                  </p>
                )}
              </>
            ) : (
              <p className="m-0 rounded-2xl border border-[#21332b] bg-[#101512] p-6 text-center text-muted">
                You are not a member of any Collabspaces yet. Create a
                Collabspace to get started.
              </p>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
