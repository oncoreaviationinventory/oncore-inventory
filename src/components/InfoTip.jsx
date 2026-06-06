import React, { useState, useRef, useCallback } from 'react'
import ReactDOM from 'react-dom'

export default function InfoTip({ text }) {
  const [pos, setPos] = useState(null)
  const iconRef = useRef(null)

  const show = useCallback(() => {
    if (!iconRef.current) return
    const rect = iconRef.current.getBoundingClientRect()
    setPos({
      top: rect.top - 8,          // just above the icon
      left: rect.left + rect.width / 2,  // horizontally centred on icon
    })
  }, [])

  const hide = useCallback(() => setPos(null), [])

  const tooltip = pos ? ReactDOM.createPortal(
    <div style={{
      position: 'fixed',
      top: pos.top,
      left: pos.left,
      transform: 'translate(-50%, -100%)',
      background: '#1E293B',
      color: '#fff',
      fontSize: 12,
      lineHeight: 1.55,
      padding: '8px 12px',
      borderRadius: 7,
      width: 240,
      whiteSpace: 'normal',
      zIndex: 99999,
      pointerEvents: 'none',
      boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
    }}>
      {text}
      {/* Arrow */}
      <div style={{
        position: 'absolute',
        top: '100%',
        left: '50%',
        transform: 'translateX(-50%)',
        border: '5px solid transparent',
        borderTopColor: '#1E293B',
      }} />
    </div>,
    document.body
  ) : null

  return (
    <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', marginLeft: 5, verticalAlign: 'middle' }}>
      <span
        ref={iconRef}
        onMouseEnter={show}
        onMouseLeave={hide}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: pos ? '#2E75B6' : '#CBD5E1',
          color: pos ? '#fff' : '#475569',
          fontSize: 9,
          fontWeight: 700,
          fontStyle: 'italic',
          cursor: 'default',
          flexShrink: 0,
          lineHeight: 1,
          userSelect: 'none',
        }}
      >i</span>
      {tooltip}
    </span>
  )
}
