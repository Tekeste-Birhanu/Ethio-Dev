import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, X, MoreVertical } from "lucide-react";
import { Button, ConfirmDialog, modalBodyClass, modalCompactPanelClass, modalSheetBackdropClass, modalWidePanelClass, modalBackdropClass } from "../components/ui.jsx";
import { useDialogA11y } from "../hooks/useDialogA11y.js";

const columns = [
  { id: "TODO", label: "To do", color: "bg-[#71817a]" },
  { id: "IN_PROGRESS", label: "In progress", color: "bg-[#e5b94f]" },
  { id: "DONE", label: "Done", color: "bg-[#45d695]" },
];

function formatDueDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function TaskCard({ task, onOpen, canMove, onTaskDragStart, onDragEnd, isMoving }) {
  const dueDate = formatDueDate(task.dueAt);

  return (
    <article
      className={`rounded-xl border border-[#293236] bg-[#101512] ${canMove ? "cursor-grab active:cursor-grabbing" : ""} ${isMoving ? "opacity-60" : ""}`}
      draggable={canMove && !isMoving}
      onDragStart={(event) => onTaskDragStart(event, task)}
      onDragEnd={onDragEnd}
    >
      <button className="grid w-full gap-3 rounded-xl border-0 bg-transparent p-4 text-left hover:bg-[#192125] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" type="button" onClick={() => onOpen(task)}>
        <h3 className="m-0 break-words text-sm font-semibold leading-5 text-ink">{task.title}</h3>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted">
          <span className="truncate">{task.assignee?.name ?? "Unassigned"}</span>
          {dueDate && <time dateTime={task.dueAt}>{dueDate}</time>}
        </div>
      </button>
    </article>
  );
}

function TaskColumn({ column, tasks, onOpenTask, onCreateTask, onMoveTask, onTaskDragStart, onTaskDragEnd, canMoveTask, draggedTaskId, dropTargetStatus, setDropTargetStatus, movingTaskId }) {
  return (
    <section
      className={`task-column grid min-w-0 content-start gap-3 rounded-xl border border-[#20352b] bg-[rgb(12_20_16_/_72%)] p-3 transition-colors md:min-h-[360px] ${dropTargetStatus === column.id ? "border-[#45BD76] bg-[#14221f]" : "hover:border-[#2d493b]"}`}
      data-empty={tasks.length === 0}
      aria-label={`${column.label} tasks`}
      onDragOver={(event) => {
        if (!draggedTaskId) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setDropTargetStatus(column.id);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDropTargetStatus("");
      }}
      onDrop={(event) => {
        event.preventDefault();
        const taskId = event.dataTransfer.getData("text/plain") || draggedTaskId;
        setDropTargetStatus("");
        if (taskId) onMoveTask(taskId, column.id);
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="task-column-heading m-0 flex items-center gap-2 text-sm font-semibold text-ink"><span className={`size-2 rounded-full ${column.color}`} aria-hidden="true" />{column.label}<span className="text-xs font-normal text-muted">{tasks.length}</span></h3>
        {onCreateTask && <button className="grid size-7 place-items-center rounded-lg border border-[#354044] bg-transparent text-accent hover:bg-[#192125] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent" type="button" aria-label={`Add task to ${column.label}`} title="Add task" onClick={() => onCreateTask(column.id)}><Plus aria-hidden="true" className="size-3.5" /></button>}
      </div>
      {tasks.length ? (
        <div className="grid content-start gap-2">
          {tasks.map((task) => <TaskCard key={task.id} task={task} onOpen={onOpenTask} canMove={canMoveTask(task)} onTaskDragStart={onTaskDragStart} onDragEnd={onTaskDragEnd} isMoving={movingTaskId === task.id} />)}
        </div>
      ) : (
        <div className="task-empty"><p className="m-0 rounded-xl border border-dashed border-[#293236] px-4 py-5 text-center text-sm text-muted">No tasks</p>{onCreateTask && <button className="task-empty-add" type="button" onClick={() => onCreateTask(column.id)}><Plus aria-hidden="true" size={16} /> Add task</button>}</div>
      )}
    </section>
  );
}

function TaskSelect({ id, label, value, options, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((option) => option.value === value);

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setIsOpen(false);
        if (event.key === "ArrowDown") {
          event.preventDefault();
          setIsOpen(true);
        }
      }}
    >
      <button
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={label}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-[#354044] bg-[#141A16] px-3 text-left text-base text-ink outline-none transition-colors hover:border-[#536166] focus-visible:border-[#48C97B] focus-visible:outline-none"
        id={id}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="truncate">{selectedOption?.label ?? "Select an option"}</span>
        <span aria-hidden="true" className="size-2 shrink-0 rotate-45 border-b-2 border-r-2 border-current" />
      </button>
      {isOpen && (
        <div
          aria-label={label}
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-lg border border-[#303a3e] bg-[#151C18] p-1 shadow-xl"
          role="listbox"
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                aria-selected={isSelected}
                className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#48C97B] ${isSelected ? "bg-[#20372a] text-[#48C97B]" : "bg-transparent text-[#e5ece8] hover:bg-[#20292d]"}`}
                key={option.value || "empty"}
                role="option"
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function getDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDateFromValue(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return getDateValue(date) === value ? date : null;
}

function TaskDatePicker({ id, value, onChange, focusScopeId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => getDateFromValue(value) ?? new Date());
  const [focusedDate, setFocusedDate] = useState(() => getDateValue(getDateFromValue(value) ?? new Date()));
  const [popupPosition, setPopupPosition] = useState(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const dayButtonRefs = useRef(new Map());
  const shouldFocusDateRef = useRef(false);
  const selectedDate = getDateFromValue(value);
  const monthStart = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(monthStart);
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const leadingDays = monthStart.getDay();
  const rowCount = Math.ceil((leadingDays + daysInMonth) / 7);

  function focusDate(date) {
    const dateValue = getDateValue(date);
    setFocusedDate(dateValue);
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    shouldFocusDateRef.current = true;
  }

  function shiftMonth(offset) {
    const baseDate = getDateFromValue(focusedDate) ?? new Date();
    const targetMonth = new Date(baseDate.getFullYear(), baseDate.getMonth() + offset, 1);
    const targetDay = Math.min(
      baseDate.getDate(),
      new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate(),
    );
    focusDate(new Date(targetMonth.getFullYear(), targetMonth.getMonth(), targetDay));
  }

  function updatePopupPosition() {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const popupWidth = 288;
    const popupHeight = 348;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - popupWidth - 8));
    const top = rect.bottom + popupHeight + 8 <= window.innerHeight
      ? rect.bottom + 4
      : Math.max(8, rect.top - popupHeight - 4);
    setPopupPosition({ top, left });
  }

  function closePicker(restoreFocus = false) {
    setIsOpen(false);
    setPopupPosition(null);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }

  function openPicker() {
    const initialDate = getDateFromValue(value) ?? new Date();
    setVisibleMonth(initialDate);
    setFocusedDate(getDateValue(initialDate));
    shouldFocusDateRef.current = true;
    updatePopupPosition();
    setIsOpen(true);
  }

  useEffect(() => {
    if (!isOpen || !shouldFocusDateRef.current) return;
    dayButtonRefs.current.get(focusedDate)?.focus();
    shouldFocusDateRef.current = false;
  }, [focusedDate, isOpen, visibleMonth]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsidePress = (event) => {
      if (
        !triggerRef.current?.contains(event.target) &&
        !popupRef.current?.contains(event.target)
      )
        closePicker();
    };
    window.addEventListener("resize", updatePopupPosition);
    window.addEventListener("scroll", updatePopupPosition, true);
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => {
      window.removeEventListener("resize", updatePopupPosition);
      window.removeEventListener("scroll", updatePopupPosition, true);
      document.removeEventListener("pointerdown", closeOnOutsidePress);
    };
  }, [isOpen]);

  return (
    <div className="relative">
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Due date"
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-[#354044] bg-[#141A16] px-3 text-left text-base text-ink outline-none transition-colors hover:border-[#536166] focus-visible:border-[#48C97B] focus-visible:outline-none"
        id={id}
        ref={triggerRef}
        type="button"
        onClick={() => (isOpen ? closePicker() : openPicker())}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            closePicker();
          }
        }}
      >
        <span className="truncate">{selectedDate ? formatDueDate(value) : "No due date"}</span>
        <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-muted" strokeWidth={1.8} />
      </button>
      {isOpen && popupPosition && createPortal(
        <div ref={popupRef} data-dialog-focus-scope={focusScopeId} className="fixed z-[100] w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-[#303a3e] bg-[#151C18] p-3 shadow-xl" role="dialog" aria-label="Choose due date" style={popupPosition} onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); closePicker(true); } }}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <button className="grid size-8 place-items-center rounded-lg border-0 bg-transparent text-muted hover:bg-[#20292d] hover:text-ink" type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <strong className="text-sm text-ink">{monthLabel}</strong>
            <button className="grid size-8 place-items-center rounded-lg border-0 bg-transparent text-muted hover:bg-[#20292d] hover:text-ink" type="button" aria-label="Next month" onClick={() => shiftMonth(1)}>
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div className="grid gap-1 text-center text-xs" role="grid" aria-label={monthLabel}>
            <div className="grid grid-cols-7" role="row">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span className="py-1 text-muted" key={day} role="columnheader" aria-label={day}>{day}</span>)}
            </div>
            {Array.from({ length: rowCount }, (_, rowIndex) => (
              <div className="grid grid-cols-7 gap-1" key={`week-${rowIndex}`} role="row">
                {Array.from({ length: 7 }, (_, columnIndex) => {
                  const dayNumber = rowIndex * 7 + columnIndex - leadingDays + 1;
                  if (dayNumber < 1 || dayNumber > daysInMonth) {
                    return <span aria-hidden="true" key={`empty-${columnIndex}`} role="gridcell" />;
                  }
                  const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), dayNumber);
                  const dateValue = getDateValue(date);
                  const isSelected = dateValue === value;
                  const isToday = dateValue === getDateValue(new Date());
                  return (
                    <button
                      aria-label={new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(date)}
                      aria-selected={isSelected}
                      className={`grid size-8 place-items-center rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#48C97B] ${isSelected ? "bg-button text-[#f4fff7]" : isToday ? "border border-[#3d7155] text-accent hover:bg-[#1b302c]" : "text-[#d9e1e2] hover:bg-[#20292d]"}`}
                      key={dateValue}
                      ref={(element) => {
                        if (element) dayButtonRefs.current.set(dateValue, element);
                        else dayButtonRefs.current.delete(dateValue);
                      }}
                      role="gridcell"
                      tabIndex={dateValue === focusedDate ? 0 : -1}
                      type="button"
                      onKeyDown={(event) => {
                        let nextDate = null;
                        if (event.key === "ArrowLeft") nextDate = new Date(date.getFullYear(), date.getMonth(), dayNumber - 1);
                        else if (event.key === "ArrowRight") nextDate = new Date(date.getFullYear(), date.getMonth(), dayNumber + 1);
                        else if (event.key === "ArrowUp") nextDate = new Date(date.getFullYear(), date.getMonth(), dayNumber - 7);
                        else if (event.key === "ArrowDown") nextDate = new Date(date.getFullYear(), date.getMonth(), dayNumber + 7);
                        else if (event.key === "Home") nextDate = new Date(date.getFullYear(), date.getMonth(), dayNumber - date.getDay());
                        else if (event.key === "End") nextDate = new Date(date.getFullYear(), date.getMonth(), dayNumber + (6 - date.getDay()));
                        else if (event.key === "PageUp" || event.key === "PageDown") {
                          const monthOffset = event.key === "PageUp" ? -1 : 1;
                          const targetMonth = new Date(date.getFullYear(), date.getMonth() + monthOffset, 1);
                          const targetDay = Math.min(dayNumber, new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0).getDate());
                          nextDate = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), targetDay);
                        }
                        if (!nextDate) return;
                        event.preventDefault();
                        focusDate(nextDate);
                      }}
                      onClick={() => {
                        onChange(dateValue);
                        closePicker(true);
                      }}
                    >
                      {dayNumber}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between border-t border-[#293236] pt-3 text-sm">
            <button className="rounded-md px-2 py-1 text-muted hover:bg-[#20292d] hover:text-ink" type="button" onClick={() => focusDate(new Date())}>Today</button>
            <button className="rounded-md px-2 py-1 text-muted hover:bg-[#20292d] hover:text-ink" type="button" onClick={() => { onChange(""); closePicker(true); }}>Clear</button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

export default function CollabspaceTaskboard({
  collabspaceId,
  role,
  userId,
  isDrawerOpen = false,
}) {
  const [milestones, setMilestones] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("TODO");
  const [selectedTask, setSelectedTask] = useState(null);
  const [draft, setDraft] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState("");
  const [dropTargetStatus, setDropTargetStatus] = useState("");
  const [movingTaskId, setMovingTaskId] = useState("");
  const [loadError, setLoadError] = useState({ collabspaceId: "", message: "" });
  const [loadRetry, setLoadRetry] = useState(0);
  const [actionError, setActionError] = useState("");
  const [milestoneDraft, setMilestoneDraft] = useState(null);
  const [isSavingMilestone, setIsSavingMilestone] = useState(false);
  const isMobileActionSheet = useMobileActionSheet();
  const [openMilestoneMenuId, setOpenMilestoneMenuId] = useState("");
  const [milestoneMenuPosition, setMilestoneMenuPosition] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const milestoneMenuRef = useRef(null);
  const taskDialogRef = useRef(null);
  const milestoneDialogRef = useRef(null);
  const canManage = ["OWNER", "ADMIN"].includes(role);

  useDialogA11y(taskDialogRef, {
    open: Boolean(selectedTask && draft),
    onClose: () => {
      if (!isSaving) {
        setSelectedTask(null);
        setDraft(null);
        setActionError("");
      }
    },
  });
  useDialogA11y(milestoneDialogRef, {
    open: Boolean(milestoneDraft),
    onClose: () => {
      if (!isSavingMilestone) {
        setMilestoneDraft(null);
        setActionError("");
      }
    },
  });

  const applyTaskUpdate = useCallback((task) => {
    setMilestones((current) => current.map((milestone) => {
      const tasks = milestone.tasks.filter((currentTask) => currentTask.id !== task.id);
      if (milestone.id !== task.milestoneId) return tasks.length === milestone.tasks.length ? milestone : { ...milestone, tasks };
      return { ...milestone, tasks: [...tasks, task].sort((first, second) => first.position - second.position) };
    }));
    setSelectedTask((current) => current?.id === task.id ? task : current);
  }, []);

  const applyTaskCreated = useCallback((task) => {
    setMilestones((current) => current.map((milestone) => milestone.id === task.milestoneId
      ? { ...milestone, tasks: milestone.tasks.some((item) => item.id === task.id) ? milestone.tasks : [...milestone.tasks, task].sort((first, second) => first.position - second.position) }
      : milestone));
  }, []);

  const applyMilestoneCreated = useCallback((milestone, shouldSelect = false) => {
    setMilestones((current) => current.some((item) => item.id === milestone.id)
      ? current
      : [...current, { ...milestone, tasks: [] }].sort((first, second) => first.position - second.position));
    if (shouldSelect) {
      setSelectedMilestoneId(milestone.id);
      setSelectedStatus("TODO");
    }
  }, []);

  const applyMilestoneUpdated = useCallback((milestone) => {
    setMilestones((current) => current.map((item) => item.id === milestone.id ? { ...item, name: milestone.name, position: milestone.position } : item));
  }, []);

  const applyMilestoneDeleted = useCallback((milestoneId) => {
    setMilestones((current) => current.filter((item) => item.id !== milestoneId));
    setSelectedMilestoneId((selectedId) => selectedId === milestoneId ? "" : selectedId);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTaskboard() {
      try {
        const response = await fetch(`/api/collabspaces/${encodeURIComponent(collabspaceId)}/taskboard`, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? "Could not load this taskboard.");
        const nextMilestones = result.milestones ?? [];
        setLoadError({ collabspaceId: "", message: "" });
        setMilestones(nextMilestones);
        setMembers(result.members ?? []);
        setSelectedMilestoneId((currentId) => nextMilestones.some((milestone) => milestone.id === currentId) ? currentId : nextMilestones[0]?.id ?? "");
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setLoadError({
            collabspaceId,
            message: loadError.message || "Could not reach the server. Try again.",
          });
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    loadTaskboard();
    return () => controller.abort();
  }, [collabspaceId, loadRetry]);

  useEffect(() => {
    let disposed = false;
    let retryTimer;
    let retryDelay = 500;
    let socket;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(`${protocol}//${window.location.host}/api/chat/socket`);
      socket.addEventListener("open", () => { retryDelay = 500; });
      socket.addEventListener("message", (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.workspaceId !== collabspaceId) return;
          if (payload.type === "task.updated") applyTaskUpdate(payload.task);
          if (payload.type === "task.created") applyTaskCreated(payload.task);
          if (payload.type === "milestone.created") applyMilestoneCreated(payload.milestone);
          if (payload.type === "milestone.updated") applyMilestoneUpdated(payload.milestone);
          if (payload.type === "milestone.deleted") applyMilestoneDeleted(payload.milestoneId);
        } catch {
          // Ignore unrelated or malformed socket events.
        }
      });
      socket.addEventListener("close", () => {
        if (disposed) return;
        retryTimer = window.setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 8000);
      });
      socket.addEventListener("error", () => socket.close());
    };

    connect();
    return () => {
      disposed = true;
      window.clearTimeout(retryTimer);
      socket?.close();
    };
  }, [applyMilestoneCreated, applyMilestoneDeleted, applyMilestoneUpdated, applyTaskCreated, applyTaskUpdate, collabspaceId]);

  useEffect(() => {
    if (!openMilestoneMenuId) return undefined;
    const closeMenu = (event) => {
      if (!milestoneMenuRef.current?.contains(event.target) && !event.target.closest?.("[data-milestone-menu], .action-sheet")) {
        setOpenMilestoneMenuId("");
        setMilestoneMenuPosition(null);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpenMilestoneMenuId("");
        setMilestoneMenuPosition(null);
      }
    };
    const closeOnViewportChange = (event) => {
      if (event.type === "scroll" && event.target.closest?.(".action-sheet")) return;
      setOpenMilestoneMenuId("");
      setMilestoneMenuPosition(null);
    };
    document.addEventListener("pointerdown", closeMenu);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("scroll", closeOnViewportChange, true);
    window.addEventListener("resize", closeOnViewportChange);
    return () => {
      document.removeEventListener("pointerdown", closeMenu);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("scroll", closeOnViewportChange, true);
      window.removeEventListener("resize", closeOnViewportChange);
    };
  }, [openMilestoneMenuId]);

  const selectedMilestone = milestones.find((milestone) => milestone.id === selectedMilestoneId) ?? milestones[0];

  function openTask(task) {
    setActionError("");
    setSelectedTask(task);
    setDraft({
      title: task.title,
      description: task.description ?? "",
      assigneeId: task.assignee?.id ?? "",
      milestoneId: task.milestoneId,
      dueAt: task.dueAt ? new Date(task.dueAt).toISOString().slice(0, 10) : "",
      status: task.status,
    });
  }

  function openNewTask(status) {
    if (!canManage || !selectedMilestone) return;
    setActionError("");
    setSelectedTask({ id: "", milestoneId: selectedMilestone.id, status });
    setDraft({ title: "", description: "", assigneeId: "", dueAt: "", status });
  }

  function closeTask() {
    if (isSaving) return;
    setSelectedTask(null);
    setDraft(null);
    setActionError("");
  }

  async function saveTask(event) {
    event.preventDefault();
    if (!selectedTask || !draft || isSaving) return;
    setIsSaving(true);
    setActionError("");
    const payload = canManage
      ? { ...draft, description: draft.description.trim() || null, assigneeId: draft.assigneeId || null, dueAt: draft.dueAt || null }
      : { status: draft.status };
    if (canManage && selectedTask.id) payload.milestoneId = draft.milestoneId;
    try {
      const isNewTask = !selectedTask.id;
      const taskUrl = isNewTask
        ? `/api/collabspaces/${encodeURIComponent(collabspaceId)}/milestones/${encodeURIComponent(selectedTask.milestoneId)}/tasks`
        : `/api/collabspaces/${encodeURIComponent(collabspaceId)}/tasks/${encodeURIComponent(selectedTask.id)}`;
      const response = await fetch(taskUrl, {
        method: isNewTask ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not update this task.");
      if (isNewTask) applyTaskCreated(result.task);
      else applyTaskUpdate(result.task);
      setSelectedTask(null);
      setDraft(null);
    } catch (saveError) {
      setActionError(saveError.message || "Could not reach the server. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  function canMoveTask(task) {
    return canManage || task.assignee?.id === userId;
  }

  function startTaskDrag(event, task) {
    if (!canMoveTask(task)) {
      event.preventDefault();
      return;
    }
    setDraggedTaskId(task.id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", task.id);
  }

  async function moveTask(taskId, status) {
    const task = selectedMilestone?.tasks.find((item) => item.id === taskId);
    if (!task || !canMoveTask(task) || task.status === status || movingTaskId) {
      setDraggedTaskId("");
      return;
    }
    setActionError("");
    setMovingTaskId(taskId);
    try {
      const response = await fetch(`/api/collabspaces/${encodeURIComponent(collabspaceId)}/tasks/${encodeURIComponent(taskId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not move this task.");
      applyTaskUpdate(result.task);
    } catch (moveError) {
      setActionError(moveError.message || "Could not reach the server. Try again.");
    } finally {
      setDraggedTaskId("");
      setMovingTaskId("");
      setDropTargetStatus("");
    }
  }

  function openMilestoneDialog(milestone = null) {
    setActionError("");
    setMilestoneDraft({ id: milestone?.id ?? "", name: milestone?.name ?? "" });
    setOpenMilestoneMenuId("");
    setMilestoneMenuPosition(null);
  }

  function closeMilestoneDialog() {
    if (isSavingMilestone) return;
    setMilestoneDraft(null);
    setActionError("");
  }

  async function saveMilestone(event) {
    event.preventDefault();
    if (!milestoneDraft || isSavingMilestone) return;
    setIsSavingMilestone(true);
    setActionError("");
    const isNewMilestone = !milestoneDraft.id;
    try {
      const response = await fetch(isNewMilestone
        ? `/api/collabspaces/${encodeURIComponent(collabspaceId)}/milestones`
        : `/api/collabspaces/${encodeURIComponent(collabspaceId)}/milestones/${encodeURIComponent(milestoneDraft.id)}`, {
        method: isNewMilestone ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: milestoneDraft.name }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Could not save this milestone.");
      if (isNewMilestone) applyMilestoneCreated(result.milestone, true);
      else applyMilestoneUpdated(result.milestone);
      setMilestoneDraft(null);
    } catch (saveError) {
      setActionError(saveError.message || "Could not reach the server. Try again.");
    } finally {
      setIsSavingMilestone(false);
    }
  }

  function requestMilestoneDelete(milestone) {
    setOpenMilestoneMenuId("");
    setMilestoneMenuPosition(null);
    setActionError("");
    const taskCount = milestone.tasks.length;
    setConfirmation({
      title: `Delete “${milestone.name}”?`,
      description: taskCount > 0
        ? `This will permanently delete the milestone and all ${taskCount} ${taskCount === 1 ? "task" : "tasks"} in it. This action cannot be undone.`
        : "This will permanently delete the milestone. This action cannot be undone.",
      confirmLabel: taskCount > 0 ? "Delete milestone and tasks" : "Delete milestone",
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/collabspaces/${encodeURIComponent(collabspaceId)}/milestones/${encodeURIComponent(milestone.id)}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ expectedTaskCount: taskCount }),
          });
          const result = response.status === 204 ? {} : await response.json();
          if (!response.ok) {
            if (response.status === 409) {
                let boardRefreshed = false;
              try {
                const refreshResponse = await fetch(`/api/collabspaces/${encodeURIComponent(collabspaceId)}/taskboard`);
                const refreshed = await refreshResponse.json();
                if (refreshResponse.ok) {
                  const nextMilestones = refreshed.milestones ?? [];
                  setMilestones(nextMilestones);
                  setMembers(refreshed.members ?? []);
                  setSelectedMilestoneId((currentId) => nextMilestones.some((item) => item.id === currentId) ? currentId : nextMilestones[0]?.id ?? "");
                    boardRefreshed = true;
                }
              } catch {
                // Keep the existing board if refreshing after a concurrent update fails.
              }
                throw new Error(boardRefreshed
                  ? "The taskboard changed. Review the updated milestone and confirm deletion again."
                  : "The taskboard changed. Refresh it before confirming deletion again.");
            }
            throw new Error(result.error?.message ?? "Could not delete this milestone.");
          }
          const next = milestones.filter((item) => item.id !== milestone.id);
          setMilestones(next);
          setSelectedMilestoneId((current) => current === milestone.id ? next[0]?.id ?? "" : current);
        } catch (deleteError) {
          setActionError(deleteError.message || "Could not reach the server. Try again.");
        }
      },
    });
  }

  if (isLoading) {
    return <p className="rounded-xl border border-[#293236] p-6 text-center text-muted" role="status">Loading taskboard…</p>;
  }

  if (loadError.collabspaceId === collabspaceId && loadError.message) {
    return (
      <div className="grid justify-items-center gap-4 rounded-xl border border-[#85434b] p-5 text-center text-sm text-[#ffb6be]" role="alert">
        <p className="m-0">{loadError.message}</p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setLoadError({ collabspaceId: "", message: "" });
            setIsLoading(true);
            setLoadRetry((attempt) => attempt + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className={`mt-2 grid min-w-0 overflow-hidden rounded-2xl bg-transparent ${isDrawerOpen ? "" : "xl:grid-cols-[220px_minmax(0,1fr)] xl:items-stretch"}`}>
      <aside className={`grid min-w-0 content-start gap-3 border-b border-[#203029] p-4 md:p-5 ${isDrawerOpen ? "" : "xl:border-b-0 xl:border-r xl:p-5"}`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="m-0 text-sm font-semibold text-ink">Milestones</h2>
          {canManage && !isDrawerOpen && <button className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#293f34] bg-transparent text-accent hover:bg-[#19251f]" type="button" aria-label="Add milestone" title="Add milestone" onClick={() => openMilestoneDialog()}><Plus aria-hidden="true" className="size-4" /></button>}
        </div>
        <nav className={`flex min-w-0 gap-2 overflow-x-auto pb-2 ${isDrawerOpen ? "" : "xl:grid xl:grid-cols-[minmax(0,1fr)] xl:gap-1 xl:overflow-visible xl:pb-0"}`} aria-label="Milestones" ref={milestoneMenuRef}>
          {canManage && isDrawerOpen && <button className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#293f34] bg-transparent text-accent hover:bg-[#19251f]" type="button" aria-label="Add milestone" title="Add milestone" onClick={() => openMilestoneDialog()}><Plus aria-hidden="true" className="size-4" /></button>}
          {milestones.map((milestone) => {
            const isSelected = milestone.id === selectedMilestoneId || (!selectedMilestoneId && milestone.id === selectedMilestone?.id);
            return (
              <div
                className={`taskboard-milestone relative flex w-auto max-w-[min(320px,80vw)] min-w-0 shrink-0 items-center rounded-lg ${isSelected ? "bg-[#1b302c] text-accent" : ""}`}
                key={milestone.id}
                title={milestone.name}
              >
                <button
                  className={`flex min-h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-l-lg px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${isSelected ? "bg-[#1b302c] text-accent" : "bg-transparent text-muted hover:bg-[#192125] hover:text-ink"}`}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => { setSelectedMilestoneId(milestone.id); setSelectedStatus("TODO"); setOpenMilestoneMenuId(""); }}
                >
                  <span className="min-w-0 break-words text-left">{milestone.name}</span>
                </button>
                {canManage && <button className={`grid size-10 shrink-0 place-items-center rounded-r-lg border-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${isSelected ? "bg-[#1b302c] text-accent" : "bg-transparent text-muted hover:bg-[#192125] hover:text-ink"}`} type="button" aria-label={`Actions for ${milestone.name}`} aria-haspopup="menu" aria-expanded={openMilestoneMenuId === milestone.id} aria-controls={`milestone-menu-${milestone.id}`} onClick={(event) => {
                  if (openMilestoneMenuId === milestone.id) {
                    setOpenMilestoneMenuId("");
                    setMilestoneMenuPosition(null);
                    return;
                  }
                  const rect = event.currentTarget.getBoundingClientRect();
                  setOpenMilestoneMenuId(milestone.id);
                  setMilestoneMenuPosition({ top: Math.min(rect.bottom + 4, window.innerHeight - 96), left: Math.max(8, Math.min(rect.right - 176, window.innerWidth - 184)) });
                }}><MoreVertical aria-hidden="true" className="size-5" /></button>}
              </div>
            );
          })}
        </nav>
      </aside>
      <div className="grid min-w-0 content-start gap-4 p-4 md:p-5 xl:pr-0">
      {openMilestoneMenuId && isMobileActionSheet && <ActionSheet open title="Milestone actions" onClose={() => { setOpenMilestoneMenuId(""); setMilestoneMenuPosition(null); }}>
        <button type="button" onClick={() => openMilestoneDialog(milestones.find((milestone) => milestone.id === openMilestoneMenuId))}>Rename</button>
        <button type="button" data-destructive="true" onClick={() => {
          const milestone = milestones.find((item) => item.id === openMilestoneMenuId);
          setOpenMilestoneMenuId(""); setMilestoneMenuPosition(null);
          if (milestone) requestMilestoneDelete(milestone);
        }}>Delete</button>
      </ActionSheet>}
      {openMilestoneMenuId && !isMobileActionSheet && milestoneMenuPosition && createPortal(
        <div className="fixed z-[90] grid min-w-44 rounded-xl border border-[#303a3e] bg-[#172024] p-1 shadow-xl" data-milestone-menu id={`milestone-menu-${openMilestoneMenuId}`} role="menu" style={milestoneMenuPosition}>
          <button className="min-h-10 rounded-lg border-0 bg-transparent px-3 text-left text-sm text-ink hover:bg-[#20292d]" type="button" role="menuitem" onClick={() => openMilestoneDialog(milestones.find((milestone) => milestone.id === openMilestoneMenuId))}>Rename</button>
          <button className="min-h-10 rounded-lg border-0 bg-transparent px-3 text-left text-sm text-[#ff9aa5] hover:bg-[#302124]" type="button" role="menuitem" onClick={() => {
            const milestone = milestones.find((item) => item.id === openMilestoneMenuId);
            if (milestone) requestMilestoneDelete(milestone);
          }}>Delete</button>
        </div>,
        document.body,
      )}

      {actionError && !selectedTask && !milestoneDraft && <p className="m-0 text-sm text-[#ffb6be]" role="alert">{actionError}</p>}
      {movingTaskId && <p className="m-0 text-sm text-muted" role="status">Moving task...</p>}

      {milestones.length === 0 && (
        <div className="grid justify-items-center gap-3 rounded-xl border border-[#293236] p-6 text-center text-muted">
          <p className="m-0">No milestones yet.</p>
        </div>
      )}

      {selectedMilestone && (
        <section className="grid min-w-0 gap-4" aria-label={`${selectedMilestone.name} tasks`}>
          <div className="flex gap-2 overflow-x-auto border-b border-[#293236] md:hidden" role="group" aria-label="Filter tasks by status">
            {columns.map((column) => (
              <button
                key={column.id}
                className={`min-h-10 shrink-0 border-b-2 px-3 text-sm font-semibold ${selectedStatus === column.id ? "border-[#45BD76] text-accent" : "border-transparent text-muted"}`}
                type="button"
                aria-pressed={selectedStatus === column.id}
                onClick={() => setSelectedStatus(column.id)}
              >
                {column.label} <span className="ml-1 text-xs">{selectedMilestone.tasks.filter((task) => task.status === column.id).length}</span>
              </button>
            ))}
          </div>

          <div className="taskboard-columns-scroll min-w-0 overflow-x-auto pr-6 pb-2">
            <div className="grid min-w-0 gap-5 md:min-w-[700px] md:grid-cols-[repeat(3,minmax(220px,1fr))]">
              {columns.map((column) => {
                const tasks = selectedMilestone.tasks.filter((task) => task.status === column.id);
                return (
                  <div key={column.id} className={`${selectedStatus === column.id ? "" : "hidden md:block"}`}>
                    <TaskColumn column={column} tasks={tasks} onOpenTask={openTask} onCreateTask={canManage ? openNewTask : null} onMoveTask={moveTask} onTaskDragStart={startTaskDrag} onTaskDragEnd={() => { setDropTargetStatus(""); setDraggedTaskId(""); }} canMoveTask={canMoveTask} draggedTaskId={draggedTaskId} dropTargetStatus={dropTargetStatus} setDropTargetStatus={setDropTargetStatus} movingTaskId={movingTaskId} />
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
      </div>

      {selectedTask && draft && (
        <div className={modalSheetBackdropClass} onMouseDown={(event) => { if (event.target === event.currentTarget) closeTask(); }}>
          <form id="task-details-dialog" ref={taskDialogRef} className={`${modalWidePanelClass} ${modalBodyClass} grid content-start gap-4 max-[600px]:h-dvh max-[600px]:max-h-dvh max-[600px]:w-full max-[600px]:rounded-none max-[600px]:border-0`} onSubmit={saveTask} role="dialog" aria-modal="true" aria-labelledby="task-details-title">
            <div>
              <h2 className="m-0 text-lg font-semibold text-ink" id="task-details-title">{!selectedTask.id ? "Add task" : canManage ? "Edit task" : "Task details"}</h2>
            </div>

            {canManage ? (
              <>
                <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="task-title">Title
                  <input className="min-h-11 rounded-lg border border-[#354044] bg-[#141A16] px-3 text-base outline-none focus:border-[#48C97B]" id="task-title" maxLength={200} required value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="task-description">Details
                  <textarea className="min-h-[72px] resize-y rounded-lg border border-[#354044] bg-[#141A16] p-3 text-base outline-none focus:border-[#48C97B]" id="task-description" maxLength={5000} value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} />
                </label>
                <div className={`grid gap-3 sm:grid-cols-2 ${selectedTask.id ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
                  <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="task-assignee">Assignee
                    <TaskSelect
                      id="task-assignee"
                      label="Assignee"
                      value={draft.assigneeId}
                      options={[
                        { value: "", label: "Unassigned" },
                        ...members.map((member) => ({ value: member.id, label: `${member.name}${member.id === userId ? " (you)" : ""}` })),
                      ]}
                      onChange={(assigneeId) => setDraft((current) => ({ ...current, assigneeId }))}
                    />
                  </label>
                  {selectedTask.id && <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="task-milestone">Milestone
                    <TaskSelect
                      id="task-milestone"
                      label="Milestone"
                      value={draft.milestoneId}
                      options={milestones.map((milestone) => ({ value: milestone.id, label: milestone.name }))}
                      onChange={(milestoneId) => setDraft((current) => ({ ...current, milestoneId }))}
                    />
                  </label>}
                  <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="task-due-date">Due date
                    <TaskDatePicker
                      id="task-due-date"
                      focusScopeId="task-details-dialog"
                      value={draft.dueAt}
                      onChange={(dueAt) => setDraft((current) => ({ ...current, dueAt }))}
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="task-status">Status
                    <TaskSelect
                      id="task-status"
                      label="Status"
                      value={draft.status}
                      options={columns.map((column) => ({ value: column.id, label: column.label }))}
                      onChange={(status) => setDraft((current) => ({ ...current, status }))}
                    />
                  </label>
                </div>
              </>
            ) : (
              <div className="grid gap-3 rounded-xl border border-[#293236] bg-[#141A16] p-4">
                <h3 className="m-0 break-words font-semibold text-ink">{selectedTask.title}</h3>
                <p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-ink">{selectedTask.description || "No details."}</p>
                <p className="m-0 text-sm text-muted">Assigned to {selectedTask.assignee?.name ?? "no one"}{selectedTask.dueAt ? ` · Due ${formatDueDate(selectedTask.dueAt)}` : ""}</p>
              </div>
            )}

            {!canManage && selectedTask.assignee?.id === userId && (
              <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="task-status">Status
                <TaskSelect
                  id="task-status"
                  label="Status"
                  value={draft.status}
                  options={columns.map((column) => ({ value: column.id, label: column.label }))}
                  onChange={(status) => setDraft((current) => ({ ...current, status }))}
                />
              </label>
            )}

            {actionError && <p className="m-0 text-sm text-[#ffb6be]" role="alert">{actionError}</p>}
            <div className="flex justify-end gap-2 border-t border-[#293236] pt-4">
              <button className="min-h-10 rounded-lg border border-[#354044] bg-transparent px-4 text-sm font-semibold text-ink hover:bg-[#20292d]" type="button" onClick={closeTask} disabled={isSaving}>{canManage || selectedTask.assignee?.id === userId ? "Cancel" : "Close"}</button>
              {(canManage || selectedTask.assignee?.id === userId) && <button className="min-h-10 rounded-lg border-0 bg-button px-4 text-sm font-semibold text-[#f4fff7] hover:bg-button-hover disabled:opacity-60" type="submit" disabled={isSaving}>{isSaving ? "Saving…" : "Save changes"}</button>}
            </div>
          </form>
        </div>
      )}

      {milestoneDraft && (
        <div className={modalBackdropClass} onMouseDown={(event) => { if (event.target === event.currentTarget) closeMilestoneDialog(); }}>
          <form ref={milestoneDialogRef} className={`${modalCompactPanelClass} ${modalBodyClass} grid content-start gap-4`} onSubmit={saveMilestone} role="dialog" aria-modal="true" aria-labelledby="milestone-dialog-title">
            <div className="flex items-start justify-between gap-4">
              <h2 className="m-0 text-lg font-semibold text-ink" id="milestone-dialog-title">{milestoneDraft.id ? "Rename milestone" : "Add milestone"}</h2>
              <button className="grid size-9 shrink-0 place-items-center rounded-lg border-0 bg-transparent text-muted hover:bg-[#20292d] hover:text-ink" type="button" aria-label="Close milestone dialog" disabled={isSavingMilestone} onClick={closeMilestoneDialog}><X aria-hidden="true" className="size-5" /></button>
            </div>
            <label className="grid gap-2 text-sm font-semibold text-ink" htmlFor="milestone-name">Milestone name
              <input autoFocus className="min-h-11 rounded-lg border border-[#354044] bg-[#141A16] px-3 text-base outline-none focus:border-[#48C97B]" id="milestone-name" maxLength={100} required value={milestoneDraft.name} onChange={(event) => setMilestoneDraft((current) => ({ ...current, name: event.target.value }))} />
            </label>
            {actionError && <p className="m-0 text-sm text-[#ffb6be]" role="alert">{actionError}</p>}
            <div className="flex justify-end gap-2 border-t border-[#293236] pt-4">
              <button className="min-h-10 rounded-lg border border-[#354044] bg-transparent px-4 text-sm font-semibold text-ink hover:bg-[#20292d]" type="button" disabled={isSavingMilestone} onClick={closeMilestoneDialog}>Cancel</button>
              <button className="min-h-10 rounded-lg border-0 bg-button px-4 text-sm font-semibold text-[#f4fff7] hover:bg-button-hover disabled:opacity-60" type="submit" disabled={isSavingMilestone}>{isSavingMilestone ? "Saving…" : "Save milestone"}</button>
            </div>
          </form>
        </div>
      )}
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </div>
  );
}
