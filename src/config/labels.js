/** Libellés français des valeurs stockées en base. */

export const JOB_FUNCTIONS = {
  agent_securite: "Agent de sécurité",
  chef_poste: "Chef de poste",
  superviseur: "Superviseur",
  controleur: "Contrôleur",
  chauffeur: "Chauffeur",
  administratif: "Administratif",
  autre: "Autre",
}

export const GENDERS = { homme: "Homme", femme: "Femme" }

export const EMPLOYEE_STATUSES = {
  actif: "Actif",
  inactif: "Inactif",
  archive: "Archivé",
}

export const RECORD_STATUSES = { actif: "Actif", inactif: "Inactif" }

export const CLIENT_TYPES = {
  entreprise: "Entreprise",
  particulier: "Particulier",
}

export const ASSIGNMENT_STATUSES = {
  en_cours: "En cours",
  programmee: "Programmée",
  terminee: "Terminée",
}

export const PRESENCE = {
  present: "Présent",
  absent: "Absent",
  en_retard: "En retard",
}

export const INCIDENT_CATEGORIES = {
  absence: "Absence",
  retard: "Retard",
  intrusion: "Intrusion",
  vol: "Vol",
  degradation: "Dégradation",
  incendie: "Incendie",
  conflit: "Conflit",
  autre: "Autre",
}

export const INCIDENT_SEVERITIES = {
  faible: "Faible",
  moyen: "Moyen",
  eleve: "Élevé",
  critique: "Critique",
}

export const INCIDENT_STATUSES = {
  nouveau: "Nouveau",
  en_cours: "En cours",
  resolu: "Résolu",
  cloture: "Clôturé",
}

/** Transitions autorisées (identiques au trigger SQL). */
export const INCIDENT_TRANSITIONS = {
  nouveau: ["en_cours", "resolu", "cloture"],
  en_cours: ["resolu", "cloture"],
  resolu: ["en_cours", "cloture"],
  cloture: [],
}

export const ALERT_STATUSES = {
  nouvelle: "Nouvelle",
  prise_en_charge: "Prise en charge",
  resolue: "Résolue",
  fausse_alerte: "Fausse alerte",
}

/** Transitions autorisées (identiques au trigger SQL). */
export const ALERT_TRANSITIONS = {
  nouvelle: ["prise_en_charge", "resolue", "fausse_alerte"],
  prise_en_charge: ["resolue", "fausse_alerte"],
  resolue: ["prise_en_charge"],
  fausse_alerte: ["prise_en_charge"],
}

/** Statuts des alertes encore à traiter (carte en direct). */
export const OPEN_ALERT_STATUSES = ["nouvelle", "prise_en_charge"]

export const WEEK_DAYS = {
  1: "Lun",
  2: "Mar",
  3: "Mer",
  4: "Jeu",
  5: "Ven",
  6: "Sam",
  7: "Dim",
}

/** Convertit un dictionnaire de libellés en options de liste. */
export function toOptions(labels) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }))
}

/** Régions du Niger (listes déroulantes clients et sites). */
export const REGIONS = {
  Agadez: "Agadez",
  Diffa: "Diffa",
  Dosso: "Dosso",
  Maradi: "Maradi",
  Niamey: "Niamey",
  Tahoua: "Tahoua",
  Tillabéri: "Tillabéri",
  Zinder: "Zinder",
}

export const QUOTE_STATUSES = {
  brouillon: "Brouillon",
  envoye: "Envoyé",
  accepte: "Accepté",
  refuse: "Refusé",
  expire: "Expiré",
}

/** Changements de statut autorisés (mêmes règles que la base). */
export const QUOTE_TRANSITIONS = {
  brouillon: ["envoye"],
  envoye: ["accepte", "refuse", "expire", "brouillon"],
  expire: ["brouillon"],
  accepte: [],
  refuse: [],
}

export const VAT_RATE = 19
