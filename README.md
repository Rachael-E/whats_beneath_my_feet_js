# Through the Earth

A mobile-first globe for comparing two cities. Enter a starting city and another city, resolve them with an explicit search, then view their coordinates and markers on a CesiumJS globe. CesiumJS also supplies WGS84 coordinate conversions and distance calculations.

Drag the globe to rotate it. Use the mouse wheel or a two-finger pinch to zoom. Selecting a city recentres the view.

## Pointing through Earth

For two selected cities, Cesium converts their WGS84 positions to Earth-centred coordinates and transforms their difference into the starting city's local east-north-up frame. The app displays the true-north bearing and angle below the local horizontal for the straight chord through Earth, not a surface route. No direction is shown for identical locations; at a directly downward target, the bearing is undefined.

The optional phone guide uses browser orientation events, not GPS. It requires HTTPS (or localhost), permission where requested, and a phone held in portrait. Hold the phone flat, point its top edge to **true north** using a trusted reference, and press **Set north**. Then point the top edge toward the target and tilt it downward. This manual calibration aligns the sensor's reference with true north; it does not calculate magnetic declination. Sensor readings can drift or be disturbed, and the guide is approximate. Browser support varies; if unavailable, the calculated bearing and angle remain visible. The direction is valid at the selected starting city, not automatically at the user's actual location.

## Map tiles and privacy

The globe loads standard street-map tiles directly from OpenStreetMap as the user navigates. These tiles show more detail at higher zoom levels; they are not satellite imagery. No API key is required.

The OpenStreetMap Foundation receives the user's IP address and tile requests, which reveal the approximate areas and zoom levels viewed. Requests use HTTPS, but are visible to the service receiving them. Review the [OSMF privacy policy](https://osmfoundation.org/wiki/Privacy_Policy) and consider whether this is suitable for the app's users. The information panel also discloses this to users.

The public tile service is best-effort and subject to the [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/). The app displays attribution on the globe, uses the standard HTTPS URL and browser caching, and does not provide bulk downloading or offline prefetching. For higher traffic, use a suitable tile provider or a separately hosted tileset.

## City lookup

The app uses the public Nominatim search endpoint. Requests are only made after the user submits the two-city form; there is no GPS or reverse geocoding, and orientation readings do not trigger searches. Results are cached in memory for the page session, duplicate concurrent queries are coalesced, and requests from one browser tab are spaced at least 1.1 seconds apart.

Nominatim's public service is capacity-limited. Its [usage policy](https://operations.osmfoundation.org/policies/nominatim/) sets a maximum of one request per second across the whole application, expects identifying requests and visible attribution, and strongly discourages periodic lookups. A static GitHub Pages app cannot enforce a global rate limit across all visitors. This setup is therefore for low/moderate traffic; for a larger public audience, use a geocoding provider designed for application traffic or add a server-side proxy with shared rate limiting and caching.

Search text is sent directly to Nominatim over HTTPS. No API key is required. The UI displays OpenStreetMap attribution and links to its [copyright and license information](https://www.openstreetmap.org/copyright).

## Local development

Node.js 24 and npm are recommended.

```sh
npm install
npm run dev
```

## Validation

```sh
npm test
npm run lint
npm run build
npm run preview
```

## Deployment

1. Create a GitHub repository and push `main`.
2. In GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The included workflow builds and deploys on every push to `main`.
4. The public URL will be `https://<owner>.github.io/<repository>/`.

No Cesium ion token or other key is required; the viewer uses OpenStreetMap tiles, the WGS84 ellipsoid, and Cesium's local geometry APIs, not hosted Cesium services. The Vite configuration serves and copies Cesium's assets and workers under the configured GitHub Pages base path.
