/**
 * Correspondance entre les statuts métier et les variantes de badge.
 * Vert = actif / succès, Orange = attention, Rouge = critique / erreur,
 * Gris = inactif / neutre, Bleu = information / en cours.
 */
export const statusVariants = {
  // Employés, clients, sites, équipes, utilisateurs
  actif: { label: "Actif", variant: "success" },
  inactif: { label: "Inactif", variant: "neutral" },
  archive: { label: "Archivé", variant: "neutral" },
  desactive: { label: "Désactivé", variant: "neutral" },

  // Affectations
  en_cours: { label: "En cours", variant: "default" },
  programmee: { label: "Programmée", variant: "outline" },
  terminee: { label: "Terminée", variant: "neutral" },

  // Incidents : statut
  nouveau: { label: "Nouveau", variant: "default" },
  incident_en_cours: { label: "En cours", variant: "warning" },
  resolu: { label: "Résolu", variant: "success" },
  cloture: { label: "Clôturé", variant: "neutral" },

  // Incidents : gravité
  faible: { label: "Faible", variant: "neutral" },
  moyen: { label: "Moyen", variant: "default" },
  eleve: { label: "Élevé", variant: "warning" },
  critique: { label: "Critique", variant: "destructive" },

  // Alertes des clients
  nouvelle: { label: "Nouvelle", variant: "destructive" },
  prise_en_charge: { label: "Prise en charge", variant: "warning" },
  resolue: { label: "Résolue", variant: "success" },
  fausse_alerte: { label: "Fausse alerte", variant: "neutral" },

  // Devis
  brouillon: { label: "Brouillon", variant: "neutral" },
  envoye: { label: "Envoyé", variant: "default" },
  accepte: { label: "Accepté", variant: "success" },
  refuse: { label: "Refusé", variant: "destructive" },
  expire: { label: "Expiré", variant: "warning" },

  // Rapports de contrôle : présence
  present: { label: "Présent", variant: "success" },
  absent: { label: "Absent", variant: "destructive" },
  en_retard: { label: "En retard", variant: "warning" },
}
