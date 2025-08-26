import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  fetchNotes,
  fetchNotesByLesson,
  createNote as apiCreateNote,
  updateNote as apiUpdateNote,
  deleteNote as apiDeleteNote,
  type CreateNotebookEntryRequest,
} from "../api/actions";
import { RteProvider } from "../components/rte/RteContext";
import RteToolbar from "../components/rte/RteToolbar";
import RteEditor from "../components/rte/RteEditor";

// Simple types for demo/local state
type Note = {
  id: string;
  title: string;
  content: string;
  deleted?: boolean;
  tags?: string[];
  children?: Note[];
};

const initialNotes: Note[] = [
  {
    id: "root-1",
    title: "MCAT",
    content: "",
    tags: [],
    children: [
      { id: "n-untitled", title: "Untitled", content: "", tags: [] },
      {
        id: "n-getting-started",
        title: "Getting Started",
        content: "",
        tags: [],
        children: [
          {
            id: "n-adding-content",
            title: "Adding Content",
            content: "",
            tags: [],
            children: [
              { id: "n-personalize", title: "Personalizing My Notes", content: "", tags: [] },
              { id: "n-search", title: "Searching My Notes", content: "", tags: [] },
            ],
          },
        ],
      },
      { id: "n-example", title: "Example Page: Skeletal Musc...", content: "", tags: [] },
      { id: "n-behavioral", title: "Behavioral Sciences", content: "", tags: [] },
      { id: "n-bio", title: "Biochemistry", content: "", tags: [] },
      { id: "n-biology", title: "Biology", content: "", tags: [] },
      { id: "n-genchem", title: "General Chemistry", content: "", tags: [] },
      { id: "n-orgchem", title: "Organic Chemistry", content: "", tags: [] },
      { id: "n-physics", title: "Physics", content: "", tags: [] },
      { id: "n-cars", title: "Critical Analysis & Reasoning...", content: "", tags: [] },
    ],
  },
];

// Robust ID generator to avoid collisions in StrictMode fast clicks
const makeId = () =>
  (globalThis.crypto && 'randomUUID' in globalThis.crypto
    ? (globalThis.crypto as any).randomUUID()
    : `n-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`) as string;

function flattenNotes(notes: Note[]): Note[] {
  const out: Note[] = [];
  const walk = (ns: Note[]) => {
    ns.forEach((n) => {
      out.push(n);
      if (n.children) walk(n.children);
    });
  };
  walk(notes);
  return out;
}

const isTempId = (id: string) => id.startsWith('n-') || id.startsWith('root-');

export default function NotebookPage() {
  const location = useLocation();
  const search = new URLSearchParams(location.search);
  const [lessonIdParam] = useState<string>(search.get('lessonId') || '');
  const [userIdParam] = useState<string>(search.get('userId') || '');
  const backendEnabled = !!(lessonIdParam && userIdParam);
  const [tree, setTree] = useState<Note[]>(initialNotes);
  const [selectedId, setSelectedId] = useState<string>(() =>
    flattenNotes(initialNotes)[1]?.id || initialNotes[0].id
  );
  const [query, setQuery] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  // Saved snapshots keyed by note id
  const [saved, setSaved] = useState<Record<string, { title: string; content: string; tags: string[] }>>(() => {
    const entries = flattenNotes(initialNotes).map((n) => [n.id, { title: n.title, content: n.content, tags: n.tags || [] }]) as [
      string,
      { title: string; content: string; tags: string[] }
    ][];
    return Object.fromEntries(entries);
  });
  const allNotes = useMemo(() => flattenNotes(tree), [tree]);
  const selected = allNotes.find((n) => n.id === selectedId) || allNotes[0];
  const selectedSaved = saved[selected?.id || ""];
  const isDirty = !!selected && (!!selectedSaved
    ? (selected.title !== selectedSaved.title || selected.content !== selectedSaved.content || JSON.stringify(selected.tags || []) !== JSON.stringify(selectedSaved.tags || []))
    : true);
  const [backendLoadSuccess, setBackendLoadSuccess] = useState(false);

  useEffect(() => {
    setTagDraft("");
  }, [selectedId]);

  // Always attempt to load notes from backend on mount (lesson-specific if lessonId exists; otherwise personal notes)
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const list = lessonIdParam
          ? await fetchNotesByLesson(lessonIdParam)
          : await fetchNotes();
        if (ignore) return;
        if (list && list.length) {
          const children: Note[] = list.map((n) => ({
            id: n.id,
            title: n.title || 'Untitled',
            content: n.content || '',
            tags: [],
          }));
          const newTree: Note[] = [{ ...initialNotes[0], children }];
          setTree(newTree);
          const entries = flattenNotes(newTree).map((n) => [n.id, { title: n.title, content: n.content, tags: n.tags || [] }]) as [
            string,
            { title: string; content: string; tags: string[] }
          ][];
          setSaved(Object.fromEntries(entries));
          const firstChild = children[0]?.id;
          if (firstChild) setSelectedId(firstChild);
          setBackendLoadSuccess(true);
        }
      } catch {
        // ignore; fallback to local storage below
      }
    })();
    return () => { ignore = true; };
  }, [lessonIdParam]);

  // LocalStorage persistence when backend not enabled or backend had no data
  useEffect(() => {
    if (backendEnabled || backendLoadSuccess) return;
    try {
      const raw = localStorage.getItem('notebook.notes.v1');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { tree?: Note[] } | Note[];
      const restored: Note[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as any).tree)
          ? (parsed as any).tree
          : initialNotes;
      if (restored && restored.length) {
        setTree(restored);
        const entries = flattenNotes(restored).map((n) => [n.id, { title: n.title, content: n.content, tags: n.tags || [] }]) as [
          string,
          { title: string; content: string; tags: string[] }
        ][];
        setSaved(Object.fromEntries(entries));
        const firstChild = restored[0].children?.[0]?.id;
        if (firstChild) setSelectedId(firstChild);
      }
    } catch {
      // ignore parse errors
    }
  }, [backendEnabled, backendLoadSuccess]);

  // Auto-save to localStorage when backend is not enabled
  useEffect(() => {
    if (backendEnabled) return;
    try {
      localStorage.setItem('notebook.notes.v1', JSON.stringify({ tree }));
    } catch {}
  }, [backendEnabled, tree, saved]);

  // Toast state with simple enter/exit animation controls
  const [toast, setToast] = useState<{ text: string; visible: boolean; entering: boolean; closing: boolean }>({ text: "", visible: false, entering: false, closing: false });
  const showToast = (text: string) => {
    // mount toast hidden, then trigger enter for slide-in
    setToast({ text, visible: true, entering: false, closing: false });
    window.clearTimeout((showToast as any)._t);
    window.clearTimeout((showToast as any)._exitT);
    // trigger enter transition next tick
    setTimeout(() => setToast((t) => ({ ...t, entering: true })), 20);
    // auto hide after 4s
    (showToast as any)._t = window.setTimeout(() => startClose(), 4000);
  };

  const startClose = () => {
    setToast((t) => ({ ...t, closing: true, entering: false }));
    (showToast as any)._exitT = window.setTimeout(() => setToast((t) => ({ ...t, visible: false, closing: false })), 300);
  };

  // Delete confirmation modal state
  const [confirm, setConfirm] = useState<null | { id: string; title: string }>(null);

  // Filters popover state
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showDeleted, setShowDeleted] = useState(false);

  const updateSelected = (fields: Partial<Note>) => {
    const update = (ns: Note[]): Note[] =>
      ns.map((n) => {
        if (n.id === selectedId) return { ...n, ...fields };
        if (n.children) return { ...n, children: update(n.children) };
        return n;
      });
    setTree((prev) => update(prev));
  };

  const createNote = async () => {
    console.debug('[Notebook] createNote clicked');
    const tempId = makeId();
    const newNote: Note = { id: tempId, title: "Untitled", content: "", tags: [] };
    // Ensure note will be visible even if user had an active search filter
    if (query.trim()) setQuery("");
    setTree((prev) => {
      // Ensure root exists
      if (!prev || prev.length === 0) {
        console.debug('[Notebook] createNote: tree empty, initializing root');
        const root: Note = { ...initialNotes[0], children: [newNote] };
        return [root];
      }
      // Insert into first root's children
      return prev.map((n, i) => (i === 0 ? { ...n, children: [newNote, ...(n.children || [])] } : n));
    });
    setSaved((prev) => ({ ...prev, [tempId]: { title: newNote.title, content: newNote.content, tags: [] } }));
    setSelectedId(tempId);
    showToast('Note created');

    // Try to persist immediately on backend (IDs optional)
    try {
      const payload: CreateNotebookEntryRequest = {
        title: newNote.title,
        content: newNote.content,
        ...(userIdParam ? { userId: userIdParam } : {}),
        ...(lessonIdParam ? { lessonId: lessonIdParam } : {}),
      };
      const created = await apiCreateNote(payload);
        // Replace temp id with created id throughout tree
        const replace = (ns: Note[]): Note[] =>
          ns.map((n) => {
            const id = n.id === tempId ? created.id : n.id;
            const children = n.children ? replace(n.children) : undefined;
            return { ...n, id, children } as Note;
          });
        setTree((prev) => replace(prev));
        setSaved((prev) => {
          const { [tempId]: snap, ...rest } = prev;
          return { ...rest, [created.id]: snap ?? { title: newNote.title, content: newNote.content, tags: [] } };
        });
        setSelectedId(created.id);
        // already showed toast above; keep silent here
    } catch (e) {
      console.debug('[Notebook] createNote backend failed, keeping temp note', e);
      // keep temp note on failure
    }
  };

  const addChildTo = (parentId: string) => {
    const child: Note = { id: makeId(), title: "Untitled", content: "", tags: [] };
    const addChild = (ns: Note[]): Note[] =>
      ns.map((n) => {
        if (n.id === parentId) {
          const children = n.children ? [...n.children] : [];
          children.push(child);
          return { ...n, children };
        }
        if (n.children) return { ...n, children: addChild(n.children) };
        return n;
      });
    setTree((prev) => addChild(prev));
    setSaved((prev) => ({ ...prev, [child.id]: { title: child.title, content: child.content, tags: [] } }));
    setSelectedId(child.id);
  };

  const deleteNote = (noteId: string) => {
    // Helper to find parent and index of node
    const findParent = (ns: Note[], target: string, parent: Note | null = null): { parent: Note | null; index: number } | null => {
      for (let i = 0; i < ns.length; i++) {
        const n = ns[i];
        if (n.id === target) return { parent, index: i };
        if (n.children) {
          const res = findParent(n.children, target, n);
          if (res) return res;
        }
      }
      return null;
    };

    setTree((prev) => {
      // Determine next selection BEFORE marking deleted
      let nextId: string | undefined;
      const info = findParent(prev, noteId, null);
      if (info) {
        const { parent, index } = info;
        if (!parent) {
          // root level
          const left = prev[index - 1]?.id;
          const right = prev[index + 1]?.id;
          nextId = left || right;
        } else {
          const siblings = parent.children || [];
          const left = siblings[index - 1]?.id;
          const right = siblings[index + 1]?.id;
          nextId = left || right || parent.id;
        }
      }

      const markDeleted = (ns: Note[]): Note[] =>
        ns.map((n) => {
          if (n.id === noteId) return { ...n, deleted: true };
          if (n.children) return { ...n, children: markDeleted(n.children) };
          return n;
        });

      const updated = markDeleted(prev);
      // If deleted item is hidden (showDeleted=false), move selection
      if (!showDeleted && selectedId === noteId) {
        const fallback = flattenNotes(updated).find((n) => !n.deleted)?.id;
        setSelectedId(nextId || fallback || "");
      }
      return updated;
    });
    // Keep saved snapshot; could be used for restore later
    if (!isTempId(noteId)) {
      // Fire-and-forget best-effort delete
      (async () => {
        try { await apiDeleteNote(noteId); } catch {}
      })();
    }
  };

  const filteredIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = allNotes.filter((n) => {
      if (!showDeleted && n.deleted) return false;
      if (!q) return true;
      return n.title.toLowerCase().includes(q);
    });
    return new Set(filtered.map((n) => n.id));
  }, [query, allNotes, showDeleted]);

  return (
    <div className="w-full h-full p-6">
      {/* Top spacing to align with header spacing */}
      <div className="flex h-[calc(100vh-92px)] border border-[rgb(var(--border))]/30 rounded-premium overflow-hidden bg-[rgb(var(--bg))]">
        {/* Left: Notes sidebar */}
        <div className="w-80 border-r border-[rgb(var(--border))]/30 bg-[rgb(var(--card))]/60 flex flex-col">
          <div className="p-3 border-b border-[rgb(var(--border))]/30">
            <div className="relative">
              {/* left magnifier icon */}
              <svg className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-[rgb(var(--muted))]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes"
                className="w-full bg-transparent pl-8 pr-14 py-2 text-sm outline-none"
              />
              {/* right info icon */}
              <button className="absolute right-9 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]" title="Info" aria-label="Info">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              </button>
              {/* right sliders icon */}
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]"
                title="Filters"
                aria-label="Filters"
                onClick={() => setFiltersOpen((v) => !v)}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="21" x2="14" y2="21" /><line x1="4" y1="10" x2="10" y2="10" /><line x1="4" y1="4" x2="9" y2="4" />
                  <line x1="15" y1="4" x2="20" y2="4" /><line x1="18" y1="10" x2="20" y2="10" /><line x1="21" y1="21" x2="21" y2="21" />
                  <circle cx="14" cy="10" r="2" /><circle cx="9" cy="4" r="2" /><circle cx="14" cy="21" r="2" />
                </svg>
              </button>
              {/* underline */}
              <div className="absolute left-0 right-0 -bottom-1 h-px bg-[rgb(var(--border))]/50" />

              {/* Filters popover */}
              {filtersOpen && (
                <div className="absolute right-0 top-9 z-20" onClick={(e) => e.stopPropagation()}>
                  <div className="relative bg-white text-gray-700 rounded shadow-lg px-4 py-3 min-w-[220px] border border-gray-200">
                    {/* arrow */}
                    <div className="absolute -top-2 right-4 w-0 h-0 border-l-8 border-r-8 border-b-8 border-l-transparent border-r-transparent border-b-white drop-shadow" />
                    <button
                      className="flex items-center gap-3 w-full text-[15px]"
                      onClick={() => setShowDeleted((v) => !v)}
                    >
                      {/* switch */}
                      <span
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${showDeleted ? 'bg-blue-600' : 'bg-gray-300'}`}
                        role="switch"
                        aria-checked={showDeleted}
                      >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${showDeleted ? 'translate-x-4' : 'translate-x-1'}`} />
                      </span>
                      <span>Show Deleted Notes</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-3 text-sm border-b border-[rgb(var(--border))]/30">
            <div className="font-medium">Create New Note</div>
            <button onClick={createNote} className="text-[rgb(var(--primary))] text-xl leading-none">+</button>
          </div>

          <div className="p-3 overflow-auto space-y-1">
            {tree.map((root) => (
              <NotebookTree
                key={root.id}
                node={root}
                level={0}
                selectedId={selectedId}
                setSelectedId={setSelectedId}
                filter={filteredIds}
                onAddChild={addChildTo}
                onDelete={(id) => {
                  const n = allNotes.find((x) => x.id === id);
                  setConfirm({ id, title: n?.title || 'this note' });
                }}
                showDeleted={showDeleted}
              />
            ))}
          </div>
        </div>

        {/* Right: Editor area */}
        <div className="flex-1 bg-[rgb(var(--surface))] flex flex-col min-h-screen">
          <div className="p-6 flex-1 flex flex-col overflow-auto pb-24">
            <input
              value={selected?.title || ""}
              onChange={(e) => updateSelected({ title: e.target.value })}
              className="w-full text-3xl font-semibold bg-transparent outline-none border-0 focus:ring-0"
              placeholder="Untitled"
            />

            {/* Rich Text Editor */}
            <RteProvider>
              <div className="mt-4 pb-3 border-b border-[rgb(var(--border))]/30">
                <RteToolbar />
              </div>

              <div className="mt-4 flex-1">
                <RteEditor
                  value={selected?.content || ""}
                  onChange={(html) => updateSelected({ content: html })}
                  placeholder="Start typing..."
                />
              </div>
            </RteProvider>

            {/* Tags / footer area */}
            <div className="mt-6 flex items-center justify-between text-sm sticky bottom-0 bg-[rgb(var(--surface))] py-3 border-t border-[rgb(var(--border))]/30 z-10">
              <div className="flex items-center gap-2 flex-1">
                {/* tag icon */}
                <svg className="h-4 w-4 text-[rgb(var(--muted))]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                  <line x1="7" y1="7" x2="7" y2="7"></line>
                </svg>
                {/* chips */}
                <div className="flex items-center gap-2 flex-wrap">
                  {(selected?.tags || []).map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      <span>{t}</span>
                      <button
                        className="text-blue-700/80 hover:text-blue-900"
                        onClick={() => {
                          const tags = (selected?.tags || []).filter((x) => x !== t);
                          updateSelected({ tags });
                        }}
                        aria-label={`Remove tag ${t}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      const tags = selected?.tags || [];
                      if ((e.key === 'Enter' || e.key === ',') && tagDraft.trim()) {
                        e.preventDefault();
                        const v = tagDraft.trim();
                        if (!tags.includes(v)) updateSelected({ tags: [...tags, v] });
                        setTagDraft("");
                      } else if (e.key === 'Backspace' && !tagDraft && tags.length) {
                        updateSelected({ tags: tags.slice(0, -1) });
                      }
                    }}
                    placeholder="Click to add tags"
                    className="min-w-[140px] bg-transparent outline-none text-[rgb(var(--muted))] placeholder-[rgb(var(--muted))]"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                {/* Cancel reverts edits back to last saved snapshot */}
                <button
                  onClick={() => {
                    if (!selected) return;
                    const snap = saved[selected.id];
                    if (!snap) return;
                    updateSelected({ title: snap.title, content: snap.content, tags: [...(snap.tags || [])] });
                  }}
                  className="px-2 py-1 text-[rgb(var(--primary))] hover:underline"
                >
                  Cancel
                </button>
                {/* Save updates snapshot; disabled if not dirty */}
                <button
                  onClick={async () => {
                    if (!selected) return;
                    // Optimistically update local snapshot
                    setSaved((prev) => ({
                      ...prev,
                      [selected.id]: { title: selected.title, content: selected.content, tags: [...(selected.tags || [])] },
                    }));

                    try {
                      if (isTempId(selected.id)) {
                        // Create on server and replace temp id
                        const created = await apiCreateNote({
                          title: selected.title,
                          content: selected.content,
                          ...(userIdParam ? { userId: userIdParam } : {}),
                          ...(lessonIdParam ? { lessonId: lessonIdParam } : {}),
                        });
                          const replace = (ns: Note[]): Note[] =>
                            ns.map((n) => {
                              const id = n.id === selected.id ? created.id : n.id;
                              const children = n.children ? replace(n.children) : undefined;
                              return { ...n, id, children } as Note;
                            });
                          setTree((prev) => replace(prev));
                          setSaved((prev) => {
                            const { [selected.id]: snap, ...rest } = prev;
                            return { ...rest, [created.id]: snap ?? { title: selected.title, content: selected.content, tags: [...(selected.tags || [])] } };
                          });
                          setSelectedId(created.id);
                      } else {
                        await apiUpdateNote(selected.id, {
                          title: selected.title,
                          content: selected.content,
                          ...(userIdParam ? { userId: userIdParam } : {}),
                          ...(lessonIdParam ? { lessonId: lessonIdParam } : {}),
                        });
                      }
                    } catch {
                      // ignore errors, local state already updated
                    }
                    showToast('Saved successfully');
                  }}
                  disabled={!isDirty}
                  className={`px-4 py-1.5 rounded-premium text-white transition-colors ${
                    isDirty
                      ? 'bg-[rgb(var(--primary))] hover:brightness-105'
                      : 'bg-[rgb(var(--muted))]/40 cursor-not-allowed'
                  }`}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete confirmation modal */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* backdrop */}
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirm(null)} />
          {/* dialog */}
          <div className="relative z-10 w-[520px] max-w-[92vw] rounded shadow-xl bg-white text-black">
            {/* header */}
            <div className="flex items-center justify-between bg-red-500 text-white px-4 py-3 rounded-t">
              <div className="text-lg font-semibold">Delete</div>
              <button aria-label="Close" className="text-white/90 hover:text-white text-xl leading-none" onClick={() => setConfirm(null)}>×</button>
            </div>
            {/* body */}
            <div className="px-5 py-4 text-[15px] text-gray-800">
              <p>
                You have selected <b>{confirm.title}</b>.
              </p>
              <p className="mt-1">Are you sure you want to delete this note?</p>
            </div>
            <div className="h-px bg-gray-200" />
            {/* footer */}
            <div className="px-5 py-3 flex items-center justify-end gap-4 bg-gray-50 rounded-b">
              <button className="text-blue-600 hover:text-blue-700" onClick={() => setConfirm(null)}>No</button>
              <button
                className="px-4 py-2 rounded bg-blue-600 text-white shadow hover:bg-blue-700"
                onClick={() => {
                  const id = confirm!.id;
                  setConfirm(null);
                  deleteNote(id);
                  showToast('Note deleted');
                }}
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.visible && (
        <div className={`fixed left-1/2 -translate-x-1/2 bottom-6 z-50 transition-all duration-300 ${toast.entering && !toast.closing ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="bg-[#1da1ff] text-white shadow-[0_2px_8px_rgba(0,0,0,0.2)] rounded-sm px-6 py-3 min-w-[420px] max-w-[640px] flex items-center justify-between border border-[#108de6]" role="status" aria-live="polite">
            <span className="font-medium">{toast.text}</span>
            <button
              aria-label="Close"
              className="text-white/90 hover:text-white ml-4 text-lg leading-none"
              onClick={startClose}
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className="text-center text-xs text-[rgb(var(--muted))] mt-2">Copyright © UWorld. All rights reserved.</div>
    </div>
  );
}

function NotebookTree({
  node,
  level,
  selectedId,
  setSelectedId,
  filter,
  onAddChild,
  onDelete,
  showDeleted,
}: {
  node: Note;
  level: number;
  selectedId: string;
  setSelectedId: (id: string) => void;
  filter: Set<string>;
  onAddChild: (parentId: string) => void;
  onDelete: (id: string) => void;
  showDeleted: boolean;
}) {
  const [open, setOpen] = useState(true);
  const visible = filter.has(node.id);
  const hasChildren = node.children && node.children.length > 0;
  const hasVisibleChildren = !!(node.children && node.children.some((c) => (showDeleted || !c.deleted) && filter.has(c.id)));

  // Hide deleted nodes when toggle is off
  if (!showDeleted && node.deleted) return null;
  if (!visible && !hasChildren) return null;

  return (
    <div>
      <div
        className={`group flex items-center gap-2 rounded cursor-pointer text-sm px-2 py-2 ${
          node.deleted
            ? 'text-gray-400'
            : selectedId === node.id
              ? 'bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))]'
              : 'text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--surface))]'
        }`}
        style={{ paddingLeft: 8 + level * 12 }}
        onClick={() => setSelectedId(node.id)}
      >
        {hasVisibleChildren && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setOpen((v) => !v);
            }}
            className="text-xs w-5 h-5 inline-flex items-center justify-center rounded border border-[rgb(var(--border))]/30"
          >
            {open ? '▾' : '▸'}
          </button>
        )}
        {/* Blue dot + title */}
        <span className="flex items-center gap-2 flex-1">
          <span className={`w-2 h-2 rounded-full ${node.deleted ? 'bg-gray-400' : 'bg-sky-500'}`} />
          <span className={`truncate font-medium ${node.deleted ? 'text-gray-400' : 'text-[rgb(var(--fg))] hover:text-[rgb(var(--primary))]'}`}>{node.title}</span>
        </span>
        {/* Row actions (trash, add) visible on hover */}
        <span className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2 pr-1">
          <button
            title="Delete"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(node.id);
            }}
            className="text-[rgb(var(--muted))] hover:text-red-500"
          >
            🗑
          </button>
          <button
            title="Add"
            onClick={(e) => {
              e.stopPropagation();
              onAddChild(node.id);
            }}
            className="text-[rgb(var(--muted))] hover:text-[rgb(var(--primary))] text-lg leading-none"
          >
            +
          </button>
        </span>
      </div>

      {hasVisibleChildren && open && (
        <div className="mt-1 space-y-0.5">
          {node.children!.map((c) => (
            <NotebookTree
              key={c.id}
              node={c}
              level={level + 1}
              selectedId={selectedId}
              setSelectedId={setSelectedId}
              filter={filter}
              onAddChild={onAddChild}
              onDelete={onDelete}
              showDeleted={showDeleted}
            />
          ))}
        </div>
      )}
    </div>
  );
}
