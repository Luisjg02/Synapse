from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.config import settings

security = HTTPBearer()

def get_current_actor(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    """
    Verifica las credenciales Bearer token contra la API_KEY o API_KEY_ADMIN del sistema.
    """
    token = credentials.credentials
    if token == settings.API_KEY_ADMIN:
        return "admin"
    elif token == settings.API_KEY:
        return "user"
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales de API inválidas o inexistentes."
        )

def require_admin(role: str = Depends(get_current_actor)) -> str:
    """
    Verifica que el token provisto pertenezca al rol de Administrador.
    """
    if role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Operación rechazada: se requieren permisos de Administrador."
        )
    return role
