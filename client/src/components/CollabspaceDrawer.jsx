import { useEffect, useRef, useState } from "react";
import { Drawer, DrawerAction, DrawerAvatar } from "./drawer.jsx";

function RoleBadge({ role }) {
  const labels = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" };
  return (
    <span className="shrink-0 rounded-lg bg-message px-2.5 py-1 text-xs text-muted">
      {labels[role] ?? "Member"}
    </span>
  );
}

function InviteUsersDialog({ open, onClose, selected, user }) {
  const [query, setQuery] = useState("");
  const [developers, setDevelopers] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [pendingUserId, setPendingUserId] = useState("");
  const [invitedUserIds, setInvitedUserIds] = useState(() => new Set());
  const inputRef = useRef(null);
  const normalizedQuery = query.trim().replace(/^@/, "").trim();

  useEffect(() => {
    if (!open || normalizedQuery.length < 2) return undefined;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError("");
      try {
        const response = await fetch(
          `/api/profiles?q=${encodeURIComponent(normalizedQuery)}`,
          { signal: controller.signal },
        );
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error?.message ?? "Could not search developers.",
          );
        const activeIds = new Set(
          selected.memberships.map((membership) => membership.user.id),
        );
        setDevelopers(
          (result.profiles ?? []).filter(
            (profile) => profile.id !== user?.id && !activeIds.has(profile.id),
          ),
        );
      } catch (error) {
        if (error.name !== "AbortError")
          setSearchError(error.message || "Could not search developers.");
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [normalizedQuery, open, selected.memberships, user?.id]);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !pendingUserId) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, open, pendingUserId]);

  async function inviteDeveloper(developer) {
    if (pendingUserId) return;
    setPendingUserId(developer.id);
    setInviteError("");
    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientId: developer.id,
          type: "COLLABSPACE_INVITATION",
          workspaceId: selected.id,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not send the invitation.",
        );
      setInvitedUserIds((current) => new Set(current).add(developer.id));
    } catch (error) {
      setInviteError(error.message || "Could not reach the server. Try again.");
    } finally {
      setPendingUserId("");
    }
  }

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-center bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pendingUserId) onClose();
      }}
    >
      <section
        className="grid max-h-[min(80dvh,38rem)] w-full max-w-lg gap-4 overflow-y-auto rounded-2xl border border-border bg-surface p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="collabspace-invite-title"
      >
        <header className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-base font-medium" id="collabspace-invite-title">
            Invite users
          </h2>
          <button
            className="grid size-9 place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-message hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            type="button"
            disabled={Boolean(pendingUserId)}
            onClick={onClose}
            aria-label="Close invite dialog"
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <label className="grid gap-2 text-sm text-muted" htmlFor="collabspace-invite-search">
          Search by name or @username
        </label>
        <input
          ref={inputRef}
          id="collabspace-invite-search"
          className="min-h-11 rounded-xl border border-border bg-composer px-3 text-sm text-ink outline-none focus:border-focus focus:ring-2 focus:ring-focus/20"
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setInviteError("");
          }}
          placeholder="Name or @username"
        />
        {inviteError && <p className="m-0 text-sm text-[#ffb6be]" role="alert">{inviteError}</p>}
        {normalizedQuery.length < 2 ? (
          <p className="m-0 text-sm text-muted">Enter at least 2 characters to search.</p>
        ) : isSearching ? (
          <p className="m-0 text-sm text-muted" role="status">Searching developers…</p>
        ) : searchError ? (
          <p className="m-0 text-sm text-[#ffb6be]" role="alert">{searchError}</p>
        ) : developers.length === 0 ? (
          <p className="m-0 text-sm text-muted" role="status">No developers found.</p>
        ) : (
          <ul className="m-0 grid list-none gap-2 p-0" aria-label="Developer search results">
            {developers.map((developer) => (
              <li className="flex min-w-0 items-center gap-3 rounded-xl border border-border px-3 py-2" key={developer.id}>
                <DrawerAvatar name={developer.name} size="size-9" textSize="text-sm" />
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate text-sm font-medium">{developer.name}</span>
                  <span className="truncate text-xs text-muted">@{developer.username}</span>
                </span>
                <button
                  className="min-h-9 rounded-lg border border-border bg-transparent px-3 text-sm text-ink hover:bg-message disabled:opacity-50"
                  type="button"
                  disabled={Boolean(pendingUserId) || invitedUserIds.has(developer.id)}
                  onClick={() => inviteDeveloper(developer)}
                >
                  {pendingUserId === developer.id ? "Sending…" : invitedUserIds.has(developer.id) ? "Sent" : "Invite"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CollabspaceMembersView({
  selected,
  user,
  memberActionPending,
  memberActionError,
  handleMemberAction,
}) {
  const [query, setQuery] = useState("");
  const ownMembership = selected.memberships.find(
    (membership) => membership.user.id === user?.id,
  );
  const isOwner = ownMembership?.role === "OWNER";
  const isAdmin = ownMembership?.role === "ADMIN";
  const normalizedQuery = query.trim().replace(/^@/, "").toLocaleLowerCase();
  const visibleMemberships = selected.memberships.filter((membership) => {
    const name = membership.user.name.toLocaleLowerCase();
    const username = (membership.user.username ?? "").toLocaleLowerCase();
    return name.includes(normalizedQuery) || username.includes(normalizedQuery);
  });

  return (
    <section className="flex min-h-0 flex-1 flex-col" aria-label="Collabspace members">
      {memberActionError && (
        <p className="m-0 px-4 pb-3 text-sm text-[#ffb6be]" role="alert">
          {memberActionError}
        </p>
      )}
      <div className="shrink-0 px-4 pb-4">
        <label className="relative block">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
            <circle cx="10.8" cy="10.8" r="6.3" />
            <path d="m16 16 4 4" />
          </svg>
          <input
            className="min-h-11 w-full rounded-xl border border-border bg-composer py-2 pl-10 pr-3 text-sm text-ink outline-none placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus/20"
            type="search"
            aria-label="Search members"
            placeholder="Search members"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {visibleMemberships.length === 0 ? (
          <p className="m-0 px-4 py-6 text-center text-sm text-muted" role="status">
            No members match your search
          </p>
        ) : (
          <ul className="m-0 grid list-none p-0">
            {visibleMemberships.map((membership) => {
              const isSelf = membership.user.id === user?.id;
              const canManageRole =
                !isSelf &&
                membership.role !== "OWNER" &&
                (isOwner || (isAdmin && membership.role === "MEMBER"));
              const canRemove =
                !isSelf &&
                membership.role !== "OWNER" &&
                (isOwner || (isAdmin && membership.role === "MEMBER"));
              return (
                <li className="grid min-h-14 grid-cols-[minmax(0,1fr)_72px_36px] items-center gap-2 border-b border-border px-4 py-2 last:border-0" key={membership.id}>
                  <a
                    className="flex min-w-0 items-center gap-3 rounded-lg text-ink no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                    href={`/profile/${encodeURIComponent(membership.user.username)}`}
                  >
                    <DrawerAvatar name={membership.user.name} size="size-10" textSize="text-sm" />
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="truncate text-sm font-medium">{membership.user.name}</span>
                      <span className="truncate text-xs text-muted">@{membership.user.username}</span>
                    </span>
                  </a>
                  <span className="flex w-[72px] justify-center"><RoleBadge role={membership.role} /></span>
                  {(canManageRole || canRemove) && (
                    <details className="relative grid size-9 place-items-center">
                      <summary
                        className="grid size-9 cursor-pointer list-none place-items-center rounded-full text-muted hover:bg-message hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                        aria-label={`Actions for ${membership.user.name}`}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
                          <circle cx="5" cy="12" r="1.7" />
                          <circle cx="12" cy="12" r="1.7" />
                          <circle cx="19" cy="12" r="1.7" />
                        </svg>
                      </summary>
                      <div className="absolute right-0 top-full z-40 mt-1 grid min-w-48 overflow-hidden rounded-xl border border-border bg-surface p-1">
                        {canManageRole && membership.role === "MEMBER" && (
                          <button className="rounded-lg border-0 bg-transparent px-3 py-2 text-left text-sm text-ink hover:bg-message disabled:opacity-50" type="button" disabled={memberActionPending} onClick={() => handleMemberAction(membership.user.id, "role", "ADMIN")}>Make admin</button>
                        )}
                        {canManageRole && membership.role === "ADMIN" && (
                          <button className="rounded-lg border-0 bg-transparent px-3 py-2 text-left text-sm text-ink hover:bg-message disabled:opacity-50" type="button" disabled={memberActionPending} onClick={() => handleMemberAction(membership.user.id, "role", "MEMBER")}>Remove admin role</button>
                        )}
                        {canRemove && (
                          <button className="rounded-lg border-0 bg-transparent px-3 py-2 text-left text-sm text-[#ff9ba3] hover:bg-message disabled:opacity-50" type="button" disabled={memberActionPending} onClick={() => handleMemberAction(membership.user.id, "access")}>Remove member</button>
                        )}
                      </div>
                    </details>
                  )}
                  {!canManageRole && !canRemove && <span aria-hidden="true" className="size-9" />}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function CollabspaceDrawer({
  open,
  selected,
  user,
  isSavingName,
  isUpdatingMute,
  memberActionPending,
  isDeletingCollabspace,
  renameError,
  muteError,
  deleteError,
  memberActionError,
  onClose,
  onRename,
  onMute,
  onMemberAction,
  onDelete,
  onLeave,
}) {
  const [page, setPage] = useState("main");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(selected.name);
  const cancelBlurRef = useRef(false);
  const ownMembership = selected.memberships.find(
    (membership) => membership.user.id === user?.id,
  );
  const canEdit = ["OWNER", "ADMIN"].includes(ownMembership?.role);
  const isOwner = ownMembership?.role === "OWNER";
  const isAdmin = ownMembership?.role === "ADMIN";
  const members = selected.memberships;

  async function saveName() {
    const trimmed = nameDraft.trim();
    if (trimmed === selected.name) {
      setNameDraft(selected.name);
      setIsEditingName(false);
      return true;
    }
    if (!trimmed || trimmed.length > 100) return false;
    const saved = await onRename(trimmed);
    if (saved) setIsEditingName(false);
    return saved;
  }

  const memberHeader = (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <button
        className="grid size-9 shrink-0 place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-message hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        type="button"
        aria-label="Back to Collabspace details"
        onClick={() => setPage("main")}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
    </div>
  );

  return (
    <>
      <Drawer
        id="collabspace-drawer"
        open={open}
        label={`${selected.name} details`}
        closeLabel="Close Collabspace drawer"
        onClose={onClose}
        className="w-[380px] max-w-[380px]"
        headerContent={page === "members" ? memberHeader : null}
      >
        {page === "main" ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <div className="grid justify-items-center gap-3 px-5 pb-6 text-center">
              <DrawerAvatar name={selected.name} />
              {isEditingName ? (
                <input
                  autoFocus
                  className="w-full max-w-[18rem] rounded-xl border border-border bg-composer px-3 py-2 text-center text-base text-ink outline-none focus:border-focus focus:ring-2 focus:ring-focus/20"
                  aria-label="Collabspace name"
                  maxLength={100}
                  value={nameDraft}
                  disabled={isSavingName}
                  onChange={(event) => setNameDraft(event.target.value)}
                  onBlur={() => {
                    if (cancelBlurRef.current) {
                      cancelBlurRef.current = false;
                      return;
                    }
                    void saveName();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    } else if (event.key === "Escape") {
                      event.stopPropagation();
                      cancelBlurRef.current = true;
                      setNameDraft(selected.name);
                      setIsEditingName(false);
                      event.currentTarget.blur();
                    }
                  }}
                />
              ) : canEdit ? (
                <button
                  className="max-w-full truncate rounded-lg border-0 bg-transparent px-2 py-1 text-lg font-semibold text-ink transition-colors hover:bg-message focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  type="button"
                  onClick={() => {
                    setNameDraft(selected.name);
                    setIsEditingName(true);
                  }}
                  aria-label={`Rename ${selected.name}`}
                >
                  {selected.name}
                </button>
              ) : (
                <h2 className="m-0 max-w-full truncate text-lg font-semibold text-ink">{selected.name}</h2>
              )}
              {renameError && <p className="m-0 text-sm text-[#ffb6be]" role="alert">{renameError}</p>}
            </div>

            <div className="grid grid-cols-2 gap-2 px-4">
              <DrawerAction
                type="button"
                disabled={isUpdatingMute}
                onClick={onMute}
                icon={
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5 text-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                    <path d="M10 21h4" />
                    {selected.isMuted && <path d="m4 4 16 16" />}
                  </svg>
                }
              >
                {isUpdatingMute ? "Updating…" : selected.isMuted ? "Unmute" : "Mute"}
              </DrawerAction>
              {(isOwner || isAdmin) && (
                <DrawerAction
                  type="button"
                  onClick={() => setIsInviteOpen(true)}
                  icon={<svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 text-muted" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6m-3-3h6" /></svg>}
                >
                  Invite users
                </DrawerAction>
              )}
              <button
                className="col-span-2 flex min-h-16 items-center gap-3 rounded-xl border border-border bg-transparent px-3 text-left text-sm text-ink transition-colors hover:bg-message focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                type="button"
                onClick={() => setPage("members")}
              >
                <span className="flex min-w-0 flex-1 items-center pl-2">
                  {members.slice(0, 3).map((membership, index) => (
                    <DrawerAvatar
                      key={membership.id}
                      name={membership.user.name}
                      size="size-10"
                      textSize="text-xs"
                      className={`border-2 border-surface ${index ? "-ml-2" : ""}`}
                    />
                  ))}
                </span>
                <span className="whitespace-nowrap text-muted">
                  {members.length} {members.length === 1 ? "member" : "members"}
                </span>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 text-muted" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
              </button>
            </div>
            {muteError && <p className="m-0 px-4 pt-3 text-sm text-[#ffb6be]" role="alert">{muteError}</p>}

            <div className="mt-auto px-4 pb-4 pt-6">
              <div className="mb-3 border-t border-border" />
              <button
                className="w-full bg-transparent px-2 py-2 text-left text-sm text-[#ff9ba3] hover:text-[#ffc1c6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60"
                type="button"
                disabled={isDeletingCollabspace || memberActionPending}
                onClick={isOwner ? onDelete : onLeave}
              >
                {isDeletingCollabspace
                  ? "Deleting…"
                  : memberActionPending
                    ? "Leaving…"
                    : isOwner
                      ? "Delete collabspace"
                      : "Leave collabspace"}
              </button>
              {deleteError && <p className="m-0 px-2 pt-2 text-sm text-[#ffb6be]" role="alert">{deleteError}</p>}
            </div>
          </div>
        ) : (
          <CollabspaceMembersView
            selected={selected}
            user={user}
            memberActionPending={memberActionPending}
            memberActionError={memberActionError}
            handleMemberAction={onMemberAction}
          />
        )}
      </Drawer>
      <InviteUsersDialog
        key={isInviteOpen ? "open" : "closed"}
        open={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        selected={selected}
        user={user}
      />
    </>
  );
}
