import { Check, ListTodo, Plus, Trash2 } from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '@/components/ui/Button'
import { useFocus } from '@/features/focus/FocusProvider'
import { formatFocusDuration } from '@/features/focus/focus-logic'
import { useI18n } from '@/lib/i18n'
import { useStorageSlice } from '@/lib/storage'
import {
  MAX_NOTE_LENGTH,
  MAX_TODO_TEXT_LENGTH,
  MAX_TODOS,
  makeTodo,
  NOTES_KEY,
  NOTES_TABS,
  type NotesTab,
  normalizeNotes,
} from './notes-store'

const TAB_IDS: Record<NotesTab, { tab: string; panel: string }> = {
  notes: { tab: 'notes-tab-notes', panel: 'notes-panel-notes' },
  todos: { tab: 'notes-tab-todos', panel: 'notes-panel-todos' },
}

export function NotesCard() {
  const { t, dir, lang } = useI18n()
  const focusState = useFocus().state
  const notesSlice = useStorageSlice(NOTES_KEY, normalizeNotes)
  const { activeTab, note, todos } = notesSlice.value
  const [draft, setDraft] = useState('')
  const tabRefs = useRef<Record<NotesTab, HTMLButtonElement | null>>({ notes: null, todos: null })
  const listRef = useRef<HTMLUListElement>(null)
  const previousCount = useRef(todos.length)

  useEffect(() => {
    if (todos.length > previousCount.current && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
    previousCount.current = todos.length
  }, [todos.length])

  const atLimit = todos.length >= MAX_TODOS

  const setActiveTab = (tab: NotesTab) => {
    if (tab === activeTab) return
    notesSlice.setValue((previous) => ({ ...previous, activeTab: tab }))
  }

  const handleTabKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    let nextTab: NotesTab | undefined
    if (event.key === 'Home') {
      nextTab = NOTES_TABS[0]
    } else if (event.key === 'End') {
      nextTab = NOTES_TABS[NOTES_TABS.length - 1]
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const direction = (event.key === 'ArrowRight' ? 1 : -1) * (dir === 'rtl' ? -1 : 1)
      const index = NOTES_TABS.indexOf(activeTab)
      nextTab = NOTES_TABS[(index + direction + NOTES_TABS.length) % NOTES_TABS.length]
    }
    if (!nextTab) return
    event.preventDefault()
    setActiveTab(nextTab)
    tabRefs.current[nextTab]?.focus()
  }

  const updateNote = (value: string) => {
    notesSlice.setValue((previous) => ({ ...previous, note: value.slice(0, MAX_NOTE_LENGTH) }))
  }

  const addTodo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (atLimit) return
    const todo = makeTodo(draft)
    if (!todo) return
    notesSlice.setValue((previous) => {
      if (previous.todos.length >= MAX_TODOS) return previous
      return { ...previous, todos: [...previous.todos, todo] }
    })
    setDraft('')
  }

  const toggleTodo = (id: string) => {
    notesSlice.setValue((previous) => ({
      ...previous,
      todos: previous.todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)),
    }))
  }

  const removeTodo = (id: string) => {
    notesSlice.setValue((previous) => ({
      ...previous,
      todos: previous.todos.filter((todo) => todo.id !== id),
    }))
  }

  return (
    <section className="glass-card widget-card notes-card">
      <div className="widget-head">
        <h2 className="widget-title">{t('widget.notes.title')}</h2>
        <div
          className="notes-tabs"
          role="tablist"
          aria-label={t('notes.tabsAria')}
          onKeyDown={handleTabKeys}
        >
          {NOTES_TABS.map((tab) => (
            <button
              key={tab}
              ref={(element) => {
                tabRefs.current[tab] = element
              }}
              id={TAB_IDS[tab].tab}
              type="button"
              role="tab"
              className="notes-tab"
              aria-selected={activeTab === tab}
              aria-controls={TAB_IDS[tab].panel}
              tabIndex={activeTab === tab ? 0 : -1}
              onClick={() => setActiveTab(tab)}
            >
              {t(tab === 'notes' ? 'notes.tab.notes' : 'notes.tab.todos')}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'notes' ? (
        <div
          className="notes-panel"
          id={TAB_IDS.notes.panel}
          role="tabpanel"
          aria-labelledby={TAB_IDS.notes.tab}
        >
          <label className="notes-label" htmlFor="notes-textarea">
            {t('notes.noteLabel')}
          </label>
          <textarea
            id="notes-textarea"
            className="notes-textarea scroll-thin"
            value={note}
            onChange={(event) => updateNote(event.target.value)}
            placeholder={t('notes.notePlaceholder')}
            maxLength={MAX_NOTE_LENGTH}
            spellCheck
          />
        </div>
      ) : (
        <div
          className="notes-panel"
          id={TAB_IDS.todos.panel}
          role="tabpanel"
          aria-labelledby={TAB_IDS.todos.tab}
        >
          <form className="notes-todo-form" onSubmit={addTodo}>
            <label className="notes-label" htmlFor="notes-todo-input">
              {t('notes.todoLabel')}
            </label>
            <div className="notes-todo-row">
              <input
                id="notes-todo-input"
                className="input notes-todo-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t('notes.todoPlaceholder')}
                maxLength={MAX_TODO_TEXT_LENGTH}
                autoComplete="off"
                disabled={atLimit}
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="notes-add-btn"
                disabled={atLimit || draft.trim().length === 0}
              >
                <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
                {t('notes.addTodo')}
              </Button>
            </div>
          </form>
          {atLimit ? (
            <p className="notes-limit" role="status">
              {t('notes.todoLimit')}
            </p>
          ) : null}
          {todos.length === 0 ? (
            <div className="notes-todo-empty">
              <ListTodo size={20} strokeWidth={1.6} aria-hidden="true" />
              <span>{t('notes.todosEmpty')}</span>
            </div>
          ) : (
            <ul
              ref={listRef}
              className="notes-todo-list scroll-thin"
              aria-label={t('notes.todoListAria')}
            >
              {todos.map((todo) => (
                <li
                  key={todo.id}
                  className="notes-todo-item"
                  data-done={todo.done ? 'true' : undefined}
                >
                  <label className="notes-todo-toggle">
                    <input
                      type="checkbox"
                      className="sr-only notes-todo-check"
                      checked={todo.done}
                      onChange={() => toggleTodo(todo.id)}
                    />
                    <span className="notes-todo-box" aria-hidden="true">
                      {todo.done ? <Check size={12} strokeWidth={2.8} /> : null}
                    </span>
                    <span className="notes-todo-text">{todo.text}</span>
                  </label>
                  {(focusState.stats.tasks[todo.id]?.focusSeconds ?? 0) >= 60 ? (
                    <span className="notes-todo-focus">
                      {formatFocusDuration(
                        focusState.stats.tasks[todo.id]?.focusSeconds ?? 0,
                        lang,
                      )}
                    </span>
                  ) : null}
                  <IconButton
                    label={t('notes.deleteTodoAria', { text: todo.text })}
                    className="notes-todo-delete"
                    onClick={() => removeTodo(todo.id)}
                  >
                    <Trash2 size={14} strokeWidth={1.9} aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
