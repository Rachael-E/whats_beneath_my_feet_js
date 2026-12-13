# Through the Earth

A mobile-first globe for comparing two locations. Choose two built-in cities to show their markers on a CesiumJS globe. CesiumJS also supplies WGS84 coordinate conversions and distance calculations.

Drag the globe to rotate it. Use the mouse wheel or a two-finger pinch to zoom. Changing a location updates the globe and recentres the view. The city list can be changed in `src/locations.ts`; its approximate city reference coordinates are based on [Wikipedia](https://en.wikipedia.org/).

## Code structure

The app is small enough to keep its source files together in `src/`. Related tests live beside the code they check; a larger app could group files into feature folders such as `globe/` and `pointing/` as those features grow.

- `main.tsx` starts React; `App.tsx` owns the selected cities and assembles the page.
- `locations.ts` contains the built-in city data. `geodesy.ts` uses Cesium to turn two coordinates into a distance, bearing and downward angle.
- `Globe.tsx` owns the Cesium viewer and cleans it up when removed. `DirectionSummary.tsx` displays the calculated direction independently of the phone sensors.
- `PointingGuide.tsx` displays the phone guidance. `usePhoneOrientation.ts` is a React hook that handles permission, sensor events and cleanup. `orientation.ts` contains the calculations used to interpret a reading.
- `AimingGlobe.tsx` draws the schematic; `aiming.ts` contains its projection calculations. `index.css` contains the page styles. `public/` holds files served directly, including the Earth texture.
- `*.test.ts` files contain automated tests. The sensor lifecycle tests use a simulated DOM, not a physical phone.

Data flows from the selected city IDs in `App.tsx`, through `directionThroughEarth`, into the map and direction displays. While guidance is active, the orientation hook supplies phone readings to `PointingGuide`; it does not change the selected cities or request GPS. Keeping calculations separate from React components makes them easier to test without a browser.

TypeScript adds checks to JavaScript before it runs. For example, `GeoPoint` describes the latitude and longitude a function expects, and `EarthDirection | null` means a direction may be unavailable. `import type` imports such a description only; it does not add runtime code. Strict checking is enabled in the TypeScript configurations. React components render the interface, while hooks such as `useState`, `useRef` and `useEffect` manage changing data, references and cleanup.

Vite builds the app and copies Cesium's runtime assets; `vite.config.ts` also sets the GitHub Pages base path. Update that path if deploying under a different repository name. GitHub Actions runs tests, lint and the build before deployment.

## Pointing through Earth

For two selected locations, Cesium converts their WGS84 positions to Earth-centred coordinates and transforms their difference into the starting location's local east-north-up frame. The app displays the true-north bearing and angle below the local horizontal for the straight chord through Earth, not a surface route. No direction is shown for identical locations; at a directly downward target, the bearing is undefined.

The optional phone guide uses browser orientation events, not GPS. It requires HTTPS (or localhost), permission where requested, and a phone held in portrait. After choosing two locations, tap **Point toward destination** on the globe to enter the pointing view and request access where required. Changing a selected city updates the active pointing view. Select **Back to map** to stop guidance and return to the interactive globe. Guidance also stops when the page is hidden; on returning, select **Retry phone guidance** and calibrate again. iPhone Safari may remember a previous permission choice and not show another prompt; the app cannot force the browser to prompt again. Hold the phone flat, point its top edge to **true north** using a trusted reference, and press **Set north**. Then point the top edge toward the target and tilt it downward. This manual calibration aligns the sensor's reference with true north; it does not calculate magnetic declination. Sensor readings can drift or be disturbed, and the guide is approximate. Browser support varies; if unavailable, the calculated bearing and angle remain visible. The direction is valid at the selected starting location, not automatically at the user's actual location.

When a compatible sensor supplies an absolute compass heading, the guide displays an approximate sensor compass while the phone is flat. This may indicate magnetic rather than true north and must not be used as an assumed true-north reference. If no absolute heading is available, use another trusted reference to calibrate. Once calibrated, the compass tracks the phone's top edge and the transparent aiming globe follows the phone's rotation as viewed along that edge. The blue start is always drawn in front of the outlined orange destination as a visual aid, not as a representation of which point is physically closer to the viewer. Aim until the markers overlap; if pointing in the opposite direction, the guide says to point the other way. The globe is a spherical illustration based on the calculated bearing and downward angle, not a geographic map or exact ellipsoid. It needs complete orientation readings, including roll; text guidance can still work without roll.

## Privacy and external services

The globe uses a locally hosted Earth image. It does not request OpenStreetMap tiles and does not gain map detail when zooming. The app has no geocoding service or autocomplete: built-in city coordinates work without external lookups.

The app does not request GPS access. Coordinates, orientation readings, transformations and through-Earth calculations stay in the browser; the app does not send them to a service or save movement histories. It does not include analytics, advertising or third-party telemetry.

The hosting provider still receives requests for the application files and the user's IP address. For GitHub Pages, see the [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). HTTPS protects data in transit but does not prevent the receiving service from seeing request information.

If external mapping or geocoding is added later, its provider can receive users' IP addresses and the requested map areas or place names. Disclose the provider and its privacy policy before use. OpenStreetMap services have separate [tile](https://operations.osmfoundation.org/policies/tiles/) and [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) usage policies and require appropriate attribution. Public Nominatim's limit is one request per second across the whole application; a static browser-only app cannot enforce that limit across visitors. Use a properly rate-limited shared service or a suitable alternative rather than calling it directly.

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

No Cesium ion token or other key is required; the viewer uses a local Earth image, the WGS84 ellipsoid, and Cesium's local geometry APIs, not hosted Cesium services. The Vite configuration serves and copies Cesium's assets and workers under the configured GitHub Pages base path.
