import React from 'react'

function StatusBar({ line, column, language, encoding, eol, dirty }) {
  return (
    <div className="status-bar">
      <span>{dirty ? '●' : '○'} {language.toUpperCase()}</span>
      <span>Ln {line}, Col {column}</span>
      <span>{encoding}</span>
      <span>{eol}</span>
    </div>
  )
}

export default StatusBar
