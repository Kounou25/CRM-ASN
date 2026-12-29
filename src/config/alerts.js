/** Colonnes lues par la page serveur et par l'actualisation en direct. */
export const ALERT_FIELDS =
  "id, reference, latitude, longitude, accuracy, message, status, triggered_at, acknowledged_at, closed_at, client:clients(id, name, contact_name, phone, address, city)"

/** Position affichée quand aucune alerte n'est ouverte : Niamey. */
export const DEFAULT_MAP_VIEW = { center: [13.5127, 2.1128], zoom: 12 }

/** Itinéraire vers la position de l'alerte. */
export function directionsUrl({ latitude, longitude }) {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
}
