import { useState, useEffect, useRef } from 'react'
import { announcementsSource } from '../utils/announcements'
import { useLiveSource } from '../utils/useLiveSource'
import { loadSeenSet, saveSeenSet } from '../utils/persistedSet'
import { PatrickContext } from './patrickContextCore'

const ANNOUNCEMENTS_STORAGE_KEY = 'announcements'

export function PatrickProvider({ children }) {
  const [open, setOpen] = useState(false)
  const [externalMessage, setExternalMessage] = useState(null)
  const [notification, setNotification] = useState(null)
  const announcementsState = useLiveSource(announcementsSource)
  const seenPatrickIds = useRef(loadSeenSet(ANNOUNCEMENTS_STORAGE_KEY))

  function triggerPatrick(message) {
    setExternalMessage(message)
    setNotification({ text: message })
  }

  function clearExternalMessage() {
    setExternalMessage(null)
  }

  function clearNotification() {
    setNotification(null)
  }

  // Patrick liest neue Ankündigungen vor, sobald ein Abruf durch ist
  useEffect(() => announcementsSource.subscribe(() => {
    for (const ann of announcementsSource.getState().data) {
      if (ann.patrick && !seenPatrickIds.current.has(ann.id)) {
        seenPatrickIds.current.add(ann.id)
        saveSeenSet(ANNOUNCEMENTS_STORAGE_KEY, seenPatrickIds.current)
        triggerPatrick(ann.patrick)
      }
    }
  }), [])

  return (
    <PatrickContext.Provider value={{ open, setOpen, externalMessage, clearExternalMessage, triggerPatrick, notification, clearNotification, announcementsState }}>
      {children}
    </PatrickContext.Provider>
  )
}
