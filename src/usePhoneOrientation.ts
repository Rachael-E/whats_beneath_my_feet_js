import { useEffect, useRef, useState } from 'react'
import { phoneDirection, sensorCompassHeading, type PhoneDirection } from './orientation'

type Reading = PhoneDirection & { alpha: number; beta: number; gamma: number | null; compass: number | null; landscape: boolean }
type SensorStatus = 'idle' | 'waiting' | 'ready' | 'error'

function isLandscape(): boolean {
  const type = window.screen.orientation?.type
  if (type) return type.startsWith('landscape')
  return Math.abs(Number(window.orientation ?? 0)) === 90
}

export function usePhoneOrientation() {
  const [status, setStatus] = useState<SensorStatus>('idle')
  const [message, setMessage] = useState('')
  const [reading, setReading] = useState<Reading | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const mountedRef = useRef(false)
  const generationRef = useRef(0)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      generationRef.current += 1
      cleanupRef.current?.()
    }
  }, [])

  const start = async () => {
    const generation = ++generationRef.current
    cleanupRef.current?.()
    cleanupRef.current = null
    setReading(null)
    setMessage('')

    if (!window.isSecureContext || typeof DeviceOrientationEvent === 'undefined') {
      setStatus('error')
      setMessage('Orientation sensors require HTTPS or localhost and a supported device.')
      return
    }
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'hidden') return
      generationRef.current += 1
      cleanupRef.current?.()
      cleanupRef.current = null
      setReading(null)
      setStatus('error')
      setMessage('Phone guidance stopped while this page was hidden. Select Retry phone guidance to continue.')
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    cleanupRef.current = () => document.removeEventListener('visibilitychange', onVisibilityChange)
    if (document.visibilityState === 'hidden') {
      onVisibilityChange()
      return
    }
    setStatus('waiting')
    try {
      const api = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<PermissionState>
      }
      if (api.requestPermission && await api.requestPermission() !== 'granted') {
        if (mountedRef.current && generation === generationRef.current) {
          cleanupRef.current?.()
          cleanupRef.current = null
          setStatus('error')
          setMessage('Orientation permission was denied. Allow motion access in your browser settings.')
        }
        return
      }
    } catch (error) {
      console.error('Unable to request orientation permission:', error)
      if (mountedRef.current && generation === generationRef.current) {
        cleanupRef.current?.()
        cleanupRef.current = null
        setStatus('error')
        setMessage('Could not request orientation permission. Check your browser settings.')
      }
      return
    }
    if (!mountedRef.current || generation !== generationRef.current) return

    let activeEvent: string | null = null
    let lastUpdate = -Infinity
    let compassReading: { heading: number; time: number } | null = null
    const timer = window.setTimeout(() => {
      cleanupRef.current?.()
      cleanupRef.current = null
      setStatus('error')
      setMessage('No orientation readings received. Check browser permissions or try a phone.')
    }, 5000)
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha === null || event.beta === null || !Number.isFinite(event.alpha) || !Number.isFinite(event.beta)) return
      const now = performance.now()
      const compass = sensorCompassHeading(event)
      if (compass !== null) compassReading = { heading: compass, time: now }
      if (activeEvent && activeEvent !== event.type) return
      activeEvent = event.type
      window.clearTimeout(timer)
      if (now - lastUpdate < 100) return
      lastUpdate = now
      setStatus('ready')
      setMessage('')
      const gamma = event.gamma !== null && Number.isFinite(event.gamma) ? event.gamma : null
      const flat = gamma !== null
        && Math.cos(event.beta * Math.PI / 180) * Math.cos(gamma * Math.PI / 180) >= Math.cos(15 * Math.PI / 180)
      setReading({
        ...phoneDirection(event.alpha, event.beta),
        alpha: event.alpha,
        beta: event.beta,
        gamma,
        compass: flat && compassReading && now - compassReading.time < 1500 ? compassReading.heading : null,
        landscape: isLandscape(),
      })
    }
    window.addEventListener('deviceorientation', onOrientation)
    window.addEventListener('deviceorientationabsolute', onOrientation)
    cleanupRef.current = () => {
      window.clearTimeout(timer)
      window.removeEventListener('deviceorientation', onOrientation)
      window.removeEventListener('deviceorientationabsolute', onOrientation)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }

  const stop = () => {
    generationRef.current += 1
    cleanupRef.current?.()
    cleanupRef.current = null
    setStatus('idle')
    setReading(null)
    setMessage('')
  }

  return { status, message, reading, start, stop }
}
