import React, { useMemo, useRef } from 'react'
import Editor from '@monaco-editor/react'

function EditorPanel({ tabs, activeTabId, onTabSelect, onTabChange, onTabClose, onUpdateStatus, activeLanguage, theme }) {
  const editorRef = useRef(null)
  const monacoRef = useRef(null)

  const activeTab = useMemo(() => tabs.find((tab) => tab.id === activeTabId), [tabs, activeTabId])

  const handleEditorMount = (editor, monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco

    editor.onDidChangeCursorPosition((event) => {
      onUpdateStatus(event.position.lineNumber, event.position.column)
    })

    // Register simple Rust language support if not present
    const known = monaco.languages.getLanguages().map((l) => l.id)
    if (!known.includes('rust')) {
      monaco.languages.register({ id: 'rust' })
      monaco.languages.setMonarchTokensProvider('rust', {
        tokenizer: {
          root: [
            [/[ \t\r\n]+/, ''],
            [/\/\/.*$/, 'comment'],
            [/\/\*/, { token: 'comment', next: '@comment' }],
            [/\b(fn|let|mut|pub|enum|struct|impl|trait|use|mod|crate|async|await|match|if|else|loop|while|for|in|return|const|static|unsafe|extern|as|where|type)\b/, 'keyword'],
            [/\b0x[0-9a-fA-F]+\b/, 'number.hex'],
            [/\b[0-9]+\b/, 'number'],
            [/"([^"\\]|\\.)*"/, 'string'],
            [/[{}()\[\]]/, '@brackets'],
            [/;|,/, 'delimiter'],
            [/[+\-*/%=&|<>!^~:]+/, 'operator'],
            [/[a-zA-Z_][\w]*/, 'identifier']
          ],
          comment: [
            [/[^\/*]+/, 'comment'],
            [/\*\//, { token: 'comment', next: '@pop' }],
            /[\/*]/, 'comment'
          ]
        }
      })
      monaco.languages.setLanguageConfiguration('rust', {
        comments: { lineComment: '//', blockComment: ['/*', '*/'] },
        brackets: [['{', '}'], ['[', ']'], ['(', ')']]
      })
    }

    // Register a simple ARM assembly language provider
    if (!known.includes('arm')) {
      monaco.languages.register({ id: 'arm' })
      monaco.languages.setMonarchTokensProvider('arm', {
        tokenizer: {
          root: [
            [/[^;\S]+/, ''],
            [/;.*$/, 'comment'],
            [/(\b(MOV|LDR|STR|ADD|SUB|B|BL|BX|CMP|AND|ORR|EOR|LSL|LSR|ASR|NOP|PUSH|POP|STM|LDM)\b)/i, 'keyword'],
            [/\b(r1[0-5]|r[0-9]|sp|lr|pc)\b/i, 'variable'],
            [/0x[0-9A-Fa-f]+/, 'number.hex'],
            [/\d+/, 'number'],
            [/[,:()\[\]]/, 'delimiter'],
            [/[+\-*/=]/, 'operator'],
            [/[a-zA-Z_.][\w]*/, 'identifier']
          ]
        }
      })
      monaco.languages.setLanguageConfiguration('arm', { comments: { lineComment: ';' } })
    }
  }

  const handleEditorChange = (value) => {
    if (!activeTab) return
    onTabChange(activeTab.id, value || '')
  }

  const editorOptions = {
    minimap: { enabled: false },
    fontSize: 14,
    scrollBeyondLastLine: false,
    automaticLayout: true,
    wordWrap: 'on',
    renderWhitespace: 'boundary',
    glyphMargin: true,
    lineNumbersMinChars: 3,
    fontFamily: 'Consolas, "Courier New", monospace',
    tabSize: 4,
    detectIndentation: false,
    smoothScrolling: true
  }

  const activeTheme = theme || 'vs-light'

  return (
    <div className="editor-panel">
      <div className="tab-strip">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-button ${tab.id === activeTabId ? 'active' : ''}`}
            onClick={() => onTabSelect(tab.id)}
          >
            {tab.name}{tab.dirty ? ' *' : ''}
            <span className="tab-close" onClick={(event) => { event.stopPropagation(); onTabClose(tab.id) }}>×</span>
          </button>
        ))}
      </div>
      <div className="editor-container">
        {activeTab ? (
          <Editor
            key={activeTab.id}
            height="100%"
            language={activeTab.language}
            value={activeTab.content}
            options={editorOptions}
            theme={activeTheme}
            onMount={handleEditorMount}
            onChange={handleEditorChange}
          />
        ) : (
          <div className="empty-editor">Open a file or create a new tab to begin editing.</div>
        )}
      </div>
    </div>
  )
}

export default EditorPanel
