import L from 'leaflet'
export type CustomCircleMarkerOptions = L.CircleMarkerOptions & { localityId?: number }

export const createMapMarkerOptions = (lid?: number): CustomCircleMarkerOptions => {
  return {
    localityId: lid,
    radius: 8,
    color: '#000000',
    fillColor: '#676767',
    fillOpacity: 0.8,
  }
}
