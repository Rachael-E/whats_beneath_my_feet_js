import { useEffect, useRef, useState } from 'react'
import {
  ArcType,
  Cartesian3,
  Cartographic,
  Color,
  ConstantPositionProperty,
  ConstantProperty,
  Credit,
  Ellipsoid,
  Entity,
  OpenStreetMapImageryProvider,
  Viewer,
} from 'cesium'
import 'cesium/Build/Cesium/Widgets/widgets.css'
import type { GeoPoint } from './geodesy'

type GlobeProps = {
  origin: GeoPoint | null
  destination: GeoPoint | null
}

function cartesian(point: GeoPoint) {
  return Cartesian3.fromDegrees(point.lon, point.lat)
}

function overviewHeight(viewer: Viewer) {
  const { clientWidth, clientHeight } = viewer.container
  return 20_000_000 * Math.max(1, clientWidth / Math.max(clientHeight, 1) / 2)
}

function focusOnCities(viewer: Viewer, origin: GeoPoint | null, destination: GeoPoint | null) {
  const first = origin ?? destination
  if (!first) return

  const direction = Cartesian3.normalize(cartesian(first), new Cartesian3())
  if (origin && destination) {
    const second = Cartesian3.normalize(cartesian(destination), new Cartesian3())
    const midpoint = Cartesian3.add(direction, second, new Cartesian3())
    if (Cartesian3.magnitudeSquared(midpoint) > 0.01) {
      Cartesian3.normalize(midpoint, direction)
    }
  }
  const surfacePoint = Cartesian3.multiplyByScalar(direction, Ellipsoid.WGS84.maximumRadius, new Cartesian3())
  const focus = Cartographic.fromCartesian(surfacePoint)
  viewer.camera.flyTo({
    destination: Cartesian3.fromRadians(focus.longitude, focus.latitude, overviewHeight(viewer)),
    duration: 1,
  })
}

export default function Globe({ origin, destination }: GlobeProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<{
    viewer: Viewer
    originMarker: Entity
    destinationMarker: Entity
    line: Entity
  } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!hostRef.current) return
    let viewer: Viewer
    try {
      viewer = new Viewer(hostRef.current, {
        animation: false,
        baseLayer: false,
        baseLayerPicker: false,
        fullscreenButton: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        navigationHelpButton: false,
        sceneModePicker: false,
        selectionIndicator: false,
        timeline: false,
        skyBox: false,
        scene3DOnly: true,
        requestRenderMode: true,
      })
    } catch (reason) {
      console.error('Unable to initialize the Cesium globe:', reason)
      // Viewer construction can fail synchronously when WebGL is unavailable.
      // oxlint-disable-next-line react/set-state-in-effect
      setError('The globe could not be initialized. Check that WebGL is available in your browser.')
      return
    }

    viewer.camera.setView({ destination: Cartesian3.fromDegrees(0, 0, overviewHeight(viewer)) })
    const imagery = new OpenStreetMapImageryProvider({
      url: 'https://tile.openstreetmap.org/',
      maximumLevel: 19,
      credit: new Credit(
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
        true,
      ),
    })
    const removeImageryErrorListener = imagery.errorEvent.addEventListener((reason: unknown) => {
      console.error('Unable to load OpenStreetMap tiles:', reason)
      setError('Some map tiles could not be loaded. Check your connection and try again.')
    })
    viewer.imageryLayers.addImageryProvider(imagery)

    const originMarker = viewer.entities.add({
      name: 'Starting city',
      show: false,
      point: { pixelSize: 12, color: Color.DODGERBLUE, outlineColor: Color.WHITE, outlineWidth: 2 },
    })
    const destinationMarker = viewer.entities.add({
      name: 'Other city',
      show: false,
      point: { pixelSize: 12, color: Color.CORAL, outlineColor: Color.WHITE, outlineWidth: 2 },
    })
    const line = viewer.entities.add({
      show: false,
      polyline: { positions: [], width: 2, material: Color.CORAL, arcType: ArcType.NONE },
    })
    viewerRef.current = { viewer, originMarker, destinationMarker, line }

    return () => {
      viewerRef.current = null
      removeImageryErrorListener()
      viewer.destroy()
    }
  }, [])

  useEffect(() => {
    const refs = viewerRef.current
    if (!refs) return

    refs.originMarker.show = origin !== null
    refs.destinationMarker.show = destination !== null
    refs.line.show = origin !== null && destination !== null
    if (origin) refs.originMarker.position = new ConstantPositionProperty(cartesian(origin))
    if (destination) refs.destinationMarker.position = new ConstantPositionProperty(cartesian(destination))
    if (origin && destination && refs.line.polyline) {
      refs.line.polyline.positions = new ConstantProperty([cartesian(origin), cartesian(destination)])
    }
    focusOnCities(refs.viewer, origin, destination)
    refs.viewer.scene.requestRender()
  }, [origin, destination])

  return (
    <div className="globe" aria-label="Interactive Earth globe showing selected cities">
      <div className="cesium-host" ref={hostRef} />
      {error && <p className="globe-error" role="alert">{error}</p>}
    </div>
  )
}
