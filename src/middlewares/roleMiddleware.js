/**
 * Restringe o acesso da rota aos perfis RBAC informados.
 */
export function requireRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.user || !rolesPermitidos.includes(req.user.perfilRbac)) {
      return res.status(403).json({
        erro: `Acesso negado. Perfis permitidos: ${rolesPermitidos.join(", ")}.`,
      });
    }
    return next();
  };
}
