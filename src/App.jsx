import { useEffect, useMemo, useRef, useState } from 'react'
import EditorPanel from './components/EditorPanel'
import MenuBar from './components/MenuBar'
import StatusBar from './components/StatusBar'
import {
  driveFetch,
  driveJson,
  queryDrive,
  createDriveFolder as apiCreateDriveFolder,
  findOrCreateFolder as apiFindOrCreateFolder
} from './googleDrive'
import {
  ensureGoogleAuthClient,
  requestGoogleAccess as oauthRequestGoogleAccess
} from './googleOAuth'

const untitledBase = 'Untitled'
const GOOGLE_CLIENT_ID = '76386521475-f9o8i6d0jvraln7c1qca8h7o80013f6q.apps.googleusercontent.com'
const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.metadata.readonly'

function App() {
  const [tabs, setTabs] = useState([
    {
      id: 1,
      name: `${untitledBase}1`,
      content: '',
      language: 'plaintext',
      dirty: false,
      driveId: null
    }
  ])
  const [activeTabId, setActiveTabId] = useState(1)
  const [theme, setTheme] = useState('vs-light')
  const [status, setStatus] = useState({ line: 1, column: 1, encoding: 'UTF-8', eol: 'LF' })
  const [showFiles, setShowFiles] = useState(true)
  const [fileListWidth, setFileListWidth] = useState(240)

  const [accessToken, setAccessToken] = useState(null)
  const [googleReady, setGoogleReady] = useState(false)
  const [driveFolderId, setDriveFolderId] = useState(null)
  const [currentFolderId, setCurrentFolderId] = useState(null)
  const [currentFolderPath, setCurrentFolderPath] = useState(['Notepad'])
  const [currentFolderTrail, setCurrentFolderTrail] = useState([])
  const [driveItems, setDriveItems] = useState([])
  const [driveLoading, setDriveLoading] = useState(false)

  const nextTabId = useRef(2)
  const isResizingRef = useRef(false)
  const startXRef = useRef(0)
  const startWidthRef = useRef(0)
  const resizerRef = useRef(null)
  const pointerIdRef = useRef(null)

  const activeTab = useMemo(() => tabs.find((tab) => tab.id === activeTabId), [tabs, activeTabId])
  const isSignedIn = Boolean(accessToken)
  const isDebug = import.meta.env.DEV

  const authLog = (step, data) => {
    if (import.meta.env.DEV) {
      console.log(`[AuthTrace] ${step}`, data || '')
    }
  }

  useEffect(() => {
    ensureGoogleAuthClient({ clientId: GOOGLE_CLIENT_ID, scope: GOOGLE_SCOPE, isDebug })
      .then(() => setGoogleReady(true))
      .catch((err) => {
        if (isDebug) {
          console.error(err)
        }
      })
  }, [])

  const requestGoogleAccess = async ({ prompt = '' } = {}) => {
    authLog('requestGoogleAccess start', { accessToken, prompt })
    try {
      const token = await oauthRequestGoogleAccess({
        prompt,
        accessToken,
        clientId: GOOGLE_CLIENT_ID,
        scope: GOOGLE_SCOPE,
        isDebug
      })
      setAccessToken(token)
      return token
    } catch (err) {
      authLog('requestGoogleAccess failed', err)
      if (isDebug) console.error('requestGoogleAccess failed', err)
      throw err
    }
  }

  const normalizeDriveFolderPath = (path) => {
    if (!Array.isArray(path) || path.length === 0) {
      return ['Notepad']
    }
    if (path[0] !== 'Notepad') {
      return ['Notepad', ...path]
    }
    return path
  }

  const loadDriveFolder = async (folderId, path, trail, tokenParam) => {
    const token = tokenParam || accessToken
    authLog('loadDriveFolder start', { folderId, path, trail })
    setDriveLoading(true)

    try {
      const items = await queryDrive(token, `'${folderId}' in parents and trashed=false`)
      items.sort((a, b) => {
        if (a.mimeType === b.mimeType) return a.name.localeCompare(b.name)
        return a.mimeType === 'application/vnd.google-apps.folder' ? -1 : 1
      })

      const normalizedPath = normalizeDriveFolderPath(path)
      setDriveItems(items)
      setCurrentFolderId(folderId)
      setCurrentFolderPath(normalizedPath)
      setCurrentFolderTrail(trail)
      return items
    } catch (err) {
      if (isDebug) console.error('loadDriveFolder failed', { folderId, path, trail }, err)
      throw err
    } finally {
      setDriveLoading(false)
    }
  }

  const ensureNotepadFolder = async (tokenParam) => {
    authLog('ensureNotepadFolder start', { driveFolderId })
    try {
      const token = tokenParam || (await requestGoogleAccess())

      if (driveFolderId) {
        authLog('ensureNotepadFolder already have driveFolderId', { driveFolderId })
        return driveFolderId
      }

      const folderId = await apiFindOrCreateFolder(token, 'Notepad', 'root')
      authLog('ensureNotepadFolder created or found folder', { folderId })
      setDriveFolderId(folderId)
      return folderId
    } catch (err) {
      authLog('ensureNotepadFolder failed', err)
      if (isDebug) console.error('ensureNotepadFolder failed', err)
      throw err
    }
  }

  const signIn = async () => {
    authLog('signIn start')
    const token = await requestGoogleAccess({ prompt: 'consent' })
    const folderId = await ensureNotepadFolder(token)
    authLog('signIn ensured notepad folder', { folderId })
    await loadDriveFolder(folderId, ['Notepad'], [{ id: folderId, name: 'Notepad' }], token)
    authLog('signIn complete')
    return token
  }

  const signOut = () => {
    setAccessToken(null)
    setDriveFolderId(null)
    setCurrentFolderId(null)
    setCurrentFolderPath(['Notepad'])
    setCurrentFolderTrail([])
    setDriveItems([])
  }

  const createNewTab = () => {
    const newTab = {
      id: nextTabId.current,
      name: `${untitledBase}${nextTabId.current}`,
      content: '',
      language: 'plaintext',
      dirty: false,
      driveId: null
    }
    nextTabId.current += 1
    setTabs((prevTabs) => [...prevTabs, newTab])
    setActiveTabId(newTab.id)
  }

  const updateTabContent = (tabId, content) => {
    setTabs((prevTabs) => prevTabs.map((tab) =>
      tab.id === tabId ? { ...tab, content, dirty: tab.content !== content } : tab
    ))
  }

  const closeTab = (tabId) => {
    setTabs((prevTabs) => {
      const remaining = prevTabs.filter((tab) => tab.id !== tabId)
      if (remaining.length === 0) {
        const nextId = nextTabId.current++
        const emptyTab = { id: nextId, name: `${untitledBase}${nextId}`, content: '', language: 'plaintext', dirty: false, driveId: null }
        setActiveTabId(emptyTab.id)
        return [emptyTab]
      }
      if (activeTabId === tabId) {
        setActiveTabId(remaining[0].id)
      }
      return remaining
    })
  }

  const languageFromName = (name) => {
    const parts = name.split('.')
    const extension = parts.length > 1 ? parts.pop().toLowerCase() : ''
    switch (extension) {
      case 'js':
      case 'jsx':
        return 'javascript'
      case 'ts':
      case 'tsx':
        return 'typescript'
      case 'py':
        return 'python'
      case 'c':
      case 'cpp':
      case 'h':
      case 'hpp':
        return 'cpp'
      case 'rs':
        return 'rust'
      case 's':
      case 'asm':
        return 'arm'
      case 'html':
      case 'htm':
        return 'html'
      case 'css':
        return 'css'
      case 'json':
        return 'json'
      default:
        return 'plaintext'
    }
  }

  const isDefaultFilename = (name) => name.startsWith(untitledBase)

  const getSuggestedFilename = (tab) => {
    const extensionMap = {
      javascript: '.js',
      typescript: '.ts',
      python: '.py',
      html: '.html',
      css: '.css',
      json: '.json',
      cpp: '.cpp',
      rust: '.rs',
      arm: '.s'
    }
    const ext = extensionMap[tab.language] || '.txt'
    return tab.name.startsWith(untitledBase) ? `${tab.name}${ext}` : tab.name
  }

  const promptForFilename = (tab) => {
    const suggested = getSuggestedFilename(tab)
    const fileName = window.prompt('Enter a name to save this file as:', suggested)
    if (!fileName) return null
    return fileName.trim()
  }

  const saveFile = async (tab) => {
    const token = await signIn()
    const folderId = currentFolderId || (await ensureNotepadFolder(token))
    let fileName = tab.name

    if (isDefaultFilename(tab.name)) {
      const requestedName = promptForFilename(tab)
      if (!requestedName) {
        return
      }
      fileName = requestedName
    }

    if (tab.driveId) {
      const boundary = '-------314159265358979323846'
      const delimiter = `\r\n--${boundary}\r\n`
      const closeDelimiter = `\r\n--${boundary}--`
      const metadata = { name: fileName }
      const body = new Blob([
        delimiter,
        'Content-Type: application/json; charset=UTF-8\r\n\r\n',
        JSON.stringify(metadata),
        delimiter,
        'Content-Type: text/plain\r\n\r\n',
        tab.content,
        closeDelimiter
      ])

      const response = await driveFetch(token, `https://www.googleapis.com/upload/drive/v3/files/${tab.driveId}?uploadType=multipart`, {
        method: 'PATCH',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body
      })
      const updated = await response.json()
      setTabs((prevTabs) => prevTabs.map((item) =>
        item.id === tab.id ? { ...item, name: updated.name, dirty: false } : item
      ))
    } else {
      const metadata = { name: fileName, parents: [folderId] }
      const formData = new FormData()
      formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }))
      formData.append('file', new Blob([tab.content], { type: 'text/plain' }))

      const created = await driveJson(token, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        body: formData
      })

      setTabs((prevTabs) => prevTabs.map((item) =>
        item.id === tab.id ? { ...item, driveId: created.id, name: created.name, dirty: false } : item
      ))
    }

    const trail = currentFolderTrail || [{ id: folderId, name: currentFolderPath?.[0] || 'Notepad' }]
    await loadDriveFolder(folderId, currentFolderPath, trail)
  }

  const saveAll = async () => {
    for (const tab of tabs) {
      await saveFile(tab)
    }
  }

  useEffect(() => {
    const onKeyDown = (e) => {
      const key = (e.key || '').toLowerCase()
      const isSave = key === 's' && (e.ctrlKey || e.metaKey)
      if (!isSave) return
      e.preventDefault()
      if (activeTab) {
        saveFile(activeTab).catch((err) => {
          if (isDebug) console.error('Ctrl+S save failed', err)
        })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeTab, saveFile, isDebug])

  const openDrive = async () => {
    const token = await signIn()
    await ensureNotepadFolder(token)
  }

  const refreshFiles = async () => {
    await openDrive()
  }

  const openDriveItem = async (item) => {
    if (item.mimeType === 'application/vnd.google-apps.folder') {
      const trail = (currentFolderTrail && currentFolderTrail.length > 0)
        ? currentFolderTrail
        : [{ id: currentFolderId, name: currentFolderPath?.[0] || 'Notepad' }]
      await loadDriveFolder(item.id, [...currentFolderPath, item.name], [...trail, { id: item.id, name: item.name }])
      return
    }

    const existingTab = tabs.find((tab) => tab.driveId === item.id)
    if (existingTab) {
      setActiveTabId(existingTab.id)
      return
    }

    const fileResponse = await driveFetch(accessToken, `https://www.googleapis.com/drive/v3/files/${item.id}?alt=media`)
    const content = await fileResponse.text()
    const newTab = {
      id: nextTabId.current,
      name: item.name,
      content,
      language: languageFromName(item.name),
      dirty: false,
      driveId: item.id
    }
    nextTabId.current += 1
    setTabs((prevTabs) => [...prevTabs, newTab])
    setActiveTabId(newTab.id)
  }

  const goUpFolder = async () => {
    const trail = (currentFolderTrail && currentFolderTrail.length > 0)
      ? currentFolderTrail
      : [{ id: currentFolderId, name: currentFolderPath?.[0] || 'Notepad' }]
    if (trail.length <= 1) return
    const parentTrail = trail.slice(0, -1)
    const parent = parentTrail[parentTrail.length - 1]
    if (!parent) return
    await loadDriveFolder(parent.id, parentTrail.map((item) => item.name), parentTrail)
  }

  const goRootFolder = async () => {
    const trail = (currentFolderTrail && currentFolderTrail.length > 0)
      ? currentFolderTrail
      : [{ id: currentFolderId, name: currentFolderPath?.[0] || 'Notepad' }]
    if (trail.length <= 1) return
    const root = trail[0]
    if (!root) return
    await loadDriveFolder(root.id, [root.name], [root])
  }

  const createDriveFolderItem = async () => {
    let folderId = currentFolderId
    let token = accessToken
    if (!folderId) {
      token = await signIn()
      folderId = await ensureNotepadFolder(token)
    }
    const folderName = window.prompt('Folder name')?.trim()
    if (!folderName) return
    await apiCreateDriveFolder(token, folderName, folderId)
    const folderPath = (currentFolderPath && currentFolderPath.length > 0) ? currentFolderPath : ['Notepad']
    const trail = currentFolderTrail || [{ id: folderId, name: folderPath[0] || 'Notepad' }]
    await loadDriveFolder(folderId, folderPath, trail)
  }

  const changeLanguage = (language) => {
    if (!activeTab) return
    setTabs((prevTabs) => prevTabs.map((tab) =>
      tab.id === activeTab.id ? { ...tab, language } : tab
    ))
  }

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'vs-light' ? 'vs-dark' : 'vs-light'))
  }

  const startResize = (e) => {
    isResizingRef.current = true
    const clientX = e.clientX ?? (e.nativeEvent && e.nativeEvent.clientX) ?? 0
    startXRef.current = clientX
    startWidthRef.current = fileListWidth
    window.addEventListener('pointermove', doResize)
    window.addEventListener('pointerup', stopResize)
    try {
      const pid = e.pointerId ?? e.nativeEvent?.pointerId
      pointerIdRef.current = pid
      if (resizerRef.current && pid && resizerRef.current.setPointerCapture) {
        resizerRef.current.setPointerCapture(pid)
      }
    } catch (err) {
      // ignore
    }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    e.preventDefault()
  }

  const doResize = (e) => {
    if (!isResizingRef.current) return
    const clientX = e.clientX ?? (e.nativeEvent && e.nativeEvent.clientX) ?? 0
    const dx = clientX - startXRef.current
    const newWidth = Math.max(120, Math.min(800, startWidthRef.current + dx))
    setFileListWidth(newWidth)
  }

  const stopResize = () => {
    isResizingRef.current = false
    window.removeEventListener('pointermove', doResize)
    window.removeEventListener('pointerup', stopResize)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    try {
      const pid = pointerIdRef.current
      pointerIdRef.current = null
      if (resizerRef.current && pid && resizerRef.current.releasePointerCapture) {
        resizerRef.current.releasePointerCapture(pid)
      }
    } catch (err) {
      // ignore
    }
  }

  const handleStatusUpdate = (line, column) => {
    setStatus((prevStatus) => ({ ...prevStatus, line, column }))
  }

  return (
    <div className="app-shell">
      <MenuBar
        onNewTab={createNewTab}
        onOpenFile={openDrive}
        onRefreshFiles={refreshFiles}
        onSignIn={openDrive}
        onSaveFile={() => activeTab && saveFile(activeTab)}
        onSaveAll={saveAll}
        onCloseTab={() => activeTab && closeTab(activeTab.id)}
        onThemeChange={toggleTheme}
        activeLanguage={activeTab?.language || 'plaintext'}
        onLanguageChange={changeLanguage}
        onGoRootFolder={goRootFolder}
        onGoUpFolder={goUpFolder}
        canGoUp={(currentFolderTrail || []).length > 1}
        canGoRoot={(currentFolderTrail || []).length > 1}
        canRefresh={Boolean(isSignedIn && currentFolderId)}
        onCreateFolder={createDriveFolderItem}
        onSignOut={signOut}
        isSignedIn={isSignedIn}
        statusText={driveLoading ? 'Loading drive...' : ''}
      />

      <div className="main-content">
        {showFiles && (
          <aside className="file-list" style={{ width: `${fileListWidth}px` }}>
            <div className="file-list-header">
              <button className="drive-back" onClick={goUpFolder} disabled={(currentFolderTrail || []).length <= 1}>← Up</button>
              <div>{(currentFolderPath || ['Notepad']).join(' / ')}</div>
              <div>{driveLoading ? 'Refreshing…' : ''}</div>
            </div>
            <ul>
              {driveItems.length === 0 && (
                <li className="file-item">No Drive files in this folder.</li>
              )}
              {driveItems.map((item) => (
                <li key={item.id} className="file-item" onClick={() => openDriveItem(item)}>
                  <span className="file-name">{item.mimeType === 'application/vnd.google-apps.folder' ? '📁 ' : '📄 '}{item.name}</span>
                </li>
              ))}
            </ul>
            <div ref={resizerRef} className="resizer" onPointerDown={startResize} />
          </aside>
        )}

        <div className="editor-area">
          <EditorPanel
            tabs={tabs}
            activeTabId={activeTabId}
            onTabSelect={setActiveTabId}
            onTabChange={updateTabContent}
            onTabClose={closeTab}
            onUpdateStatus={handleStatusUpdate}
            activeLanguage={activeTab?.language || 'plaintext'}
            theme={theme}
          />
          <StatusBar
            line={status.line}
            column={status.column}
            language={activeTab?.language || 'plaintext'}
            encoding={status.encoding}
            eol={status.eol}
            dirty={activeTab?.dirty || false}
          />
        </div>
      </div>
    </div>
  )
}

export default App
