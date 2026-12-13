import type { GeoPoint } from './geodesy'

export const cities = [
  { id: 'linlithgow', name: 'Linlithgow, Scotland', lat: 55.9791, lon: -3.6105 },
  { id: 'tokyo', name: 'Tokyo, Japan', lat: 35.6897, lon: 139.6922 },
  { id: 'sydney', name: 'Sydney, Australia', lat: -33.8678, lon: 151.2100 },
  { id: 'canberra', name: 'Canberra, Australia', lat: -35.2931, lon: 149.1269 },
  { id: 'melbourne', name: 'Melbourne, Australia', lat: -37.8142, lon: 144.9631 },
  { id: 'brisbane', name: 'Brisbane, Australia', lat: -27.4678, lon: 153.0281 },
  { id: 'perth', name: 'Perth, Australia', lat: -31.9500, lon: 115.8500 },
  { id: 'athens', name: 'Athens, Greece', lat: 37.9842, lon: 23.7281 },
  { id: 'newcastle', name: 'Newcastle upon Tyne, England', lat: 54.9739, lon: -1.6133 },
  { id: 'new-york', name: 'New York, USA', lat: 40.7128, lon: -74.0061 },
  { id: 'trondheim', name: 'Trondheim, Norway', lat: 63.4297, lon: 10.3933 },
  { id: 'london', name: 'London, England', lat: 51.5072, lon: -0.1275 },
  { id: 'cape-town', name: 'Cape Town, South Africa', lat: -33.9253, lon: 18.4239 },
  { id: 'brasilia', name: 'Brasília, Brazil', lat: -15.7939, lon: -47.8828 },
  { id: 'san-francisco', name: 'San Francisco, USA', lat: 37.7775, lon: -122.4164 },
  { id: 'reykjavik', name: 'Reykjavík, Iceland', lat: 64.1458, lon: -21.9425 },
] satisfies (GeoPoint & { id: string; name: string })[]
