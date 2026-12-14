"""Protección de las rutas de administración con el login de Cloudflare Access (@sei.org)."""
import hmac
import logging

import jwt
from fastapi import Header, HTTPException, Request

from . import config

log = logging.getLogger("ace.security")
_jwks = jwt.PyJWKClient(f"https://{config.CF_ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs", cache_keys=True)


def client_ip(request: Request) -> str:
    """IP real del usuario detrás de Cloudflare (para el límite de consultas)."""
    return (request.headers.get("cf-connecting-ip")
            or request.headers.get("x-forwarded-for", "").split(",")[0].strip()
            or (request.client.host if request.client else "unknown"))


def require_admin(request: Request,
                  cf_access_jwt_assertion: str | None = Header(default=None),
                  x_admin_test_key: str | None = Header(default=None)) -> str:
    """Devuelve el correo del revisor. Solo cuentas @sei.org verificadas por Cloudflare Access."""
    if config.ADMIN_TEST_KEY and x_admin_test_key and hmac.compare_digest(x_admin_test_key, config.ADMIN_TEST_KEY):
        return "admin-test@sei.org"
    email = _verified_email(cf_access_jwt_assertion)
    if not email.endswith("@" + config.ADMIN_EMAIL_DOMAIN):
        raise HTTPException(status_code=403, detail="Not allowed")
    return email


def _verified_email(token: str | None, audience: str | None = None, quiet: bool = False) -> str:
    """Correo de un JWT de Cloudflare Access verificado (firma, audiencia y emisor).
    Sin audiencia indicada se usa la de /admin (CF_ACCESS_AUD), como siempre."""
    audience = audience or config.CF_ACCESS_AUD
    if not token or not audience:
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        key = _jwks.get_signing_key_from_jwt(token).key
        claims = jwt.decode(token, key, algorithms=["RS256"], audience=audience,
                            issuer=f"https://{config.CF_ACCESS_TEAM_DOMAIN}")
    except Exception as e:
        if not quiet:
            log.warning("JWT de Cloudflare Access rechazado: %s", type(e).__name__)
        raise HTTPException(status_code=401, detail="Invalid session")
    email = str(claims.get("email", "")).strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=401, detail="Invalid session")
    return email


def require_user(request: Request,
                 cf_access_jwt_assertion: str | None = Header(default=None),
                 x_admin_test_key: str | None = Header(default=None),
                 x_test_user: str | None = Header(default=None)) -> str:
    """Usuario registrado (Climate VaR): correo verificado por Cloudflare Access (SEI staff o usuario aprobado)."""
    if config.ADMIN_TEST_KEY and x_admin_test_key and hmac.compare_digest(x_admin_test_key, config.ADMIN_TEST_KEY):
        return (x_test_user or "user-test@sei.org").strip().lower()   # solo pruebas con curl
    # 1) Sesión de la aplicación "ACE usuarios": Cloudflare ya filtró quién entra (SEI staff y usuarios aprobados)
    if config.CF_ACCESS_AUD_USERS:
        try:
            return _verified_email(cf_access_jwt_assertion, config.CF_ACCESS_AUD_USERS, quiet=True)
        except HTTPException:
            pass
    # 2) Sesión de /admin (como antes de separar las aplicaciones): solo los dominios permitidos
    email = _verified_email(cf_access_jwt_assertion)
    if email.rsplit("@", 1)[1] not in config.CVAR_USER_DOMAINS:
        raise HTTPException(status_code=403, detail="Not allowed")
    return email


def is_staff(email: str) -> bool:
    """Personal de SEI: el único que ve la gobernanza de la IA (la administración la protege require_admin)."""
    return email.lower().endswith("@" + config.ADMIN_EMAIL_DOMAIN)


def clave_usuario(request: Request) -> str:
    """Clave del límite de cálculos de los usuarios con sesión: su correo (sin verificar aquí; la ruta lo verifica).
    Las consultas llegan por el Worker de la página, así que la IP no distingue a un usuario de otro."""
    token = request.headers.get("cf-access-jwt-assertion")
    if token:
        try:
            email = str(jwt.decode(token, options={"verify_signature": False}).get("email", "")).lower()
            if email:
                return "u:" + email
        except Exception:  # noqa: BLE001
            pass
    return client_ip(request)
