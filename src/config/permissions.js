/**
 * Rôles et accès par module. Source unique pour la sidebar et les pages.
 * Le RLS de la base applique les mêmes règles : masquer un lien ne protège rien.
 */
export const ROLES = {
  admin: "Administrateur",
  operations: "Responsable opérationnel",
  rh: "Responsable RH",
}

const ALL = ["admin", "operations", "rh"]

/** Rôles autorisés à ouvrir chaque module. */
export const moduleAccess = {
  "/tableau-de-bord": ALL,
  "/personnel": ALL,
  "/clients": ALL,
  "/sites": ALL,
  "/equipes": ALL,
  "/affectations": ALL,
  "/alertes": ["admin", "operations"],
  "/rapports-controle": ["admin", "operations"],
  "/incidents": ["admin", "operations"],
  "/devis": ["admin", "operations"],
  "/courriers": ["admin", "operations"],
  "/mails": ["admin"],
  "/utilisateurs": ["admin"],
  "/parametres": ALL,
  "/design-system": ["admin"],
}

/** Rôles autorisés à créer ou modifier dans chaque module. */
export const moduleWrite = {
  "/personnel": ["admin", "rh"],
  "/clients": ["admin", "operations"],
  "/sites": ["admin", "operations"],
  "/equipes": ["admin", "operations"],
  "/affectations": ["admin", "operations"],
  "/alertes": ["admin", "operations"],
  "/rapports-controle": ["admin", "operations"],
  "/incidents": ["admin", "operations"],
  "/devis": ["admin", "operations"],
  "/courriers": ["admin", "operations"],
  "/mails": ["admin"],
  "/utilisateurs": ["admin"],
  "/parametres": ["admin"],
}

export function canAccess(role, href) {
  return Boolean(role && moduleAccess[href]?.includes(role))
}

export function canWrite(role, href) {
  return Boolean(role && moduleWrite[href]?.includes(role))
}
