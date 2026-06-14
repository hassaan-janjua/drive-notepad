import React from 'react'

function MenuBar({
  onNewTab,
  onOpenFile,
  onRefreshFiles,
  onSaveFile,
  onSaveAll,
  onCloseTab,
  onThemeChange,
  activeLanguage,
  onLanguageChange,
  onCreateFolder,
  onGoUpFolder,
  onGoRootFolder,
  canGoUp,
  canGoRoot,
  canRefresh,
  onSignIn,
  onSignOut,
  isSignedIn,
  statusText
}) {
  return (
    <div className="menu-bar">
      <div className="menu-group">
        <button onClick={onNewTab}>New Tab</button>
        <button onClick={onOpenFile}>Open...</button>
        <button onClick={onSaveFile}>Save</button>
        <button onClick={onSaveAll}>Save All</button>
        <button onClick={onCloseTab}>Close</button>
      </div>
      <div className="menu-group">
        <button onClick={onGoRootFolder} disabled={!canGoRoot || !isSignedIn}>Root</button>
        <button onClick={onGoUpFolder} disabled={!canGoUp || !isSignedIn}>Up</button>
        <button onClick={onCreateFolder} disabled={!isSignedIn}>New Folder</button>
        <button onClick={onRefreshFiles} disabled={!canRefresh}>Refresh</button>
        <button onClick={onSignIn} disabled={isSignedIn}>Sign in</button>
        <button onClick={onSignOut} disabled={!isSignedIn}>Logout</button>
        <button onClick={onThemeChange}>Theme</button>
        <select value={activeLanguage} onChange={(e) => onLanguageChange(e.target.value)} aria-label="Language">
          <option value="plaintext">Plain Text</option>
          <option value="javascript">JavaScript</option>
          <option value="typescript">TypeScript</option>
          <option value="python">Python</option>
          <option value="html">HTML</option>
          <option value="css">CSS</option>
          <option value="json">JSON</option>
          <option value="cpp">C / C++</option>
          <option value="rust">Rust</option>
          <option value="arm">ARM Assembly</option>
        </select>
        <span className="status-text">{statusText}</span>
      </div>
    </div>
  )
}

export default MenuBar
