import hmac
import hashlib
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from app.config import settings

class HMACSignatureMiddleware(BaseHTTPMiddleware):
    """
    Enforces HMAC-SHA256 signature verification for incoming webhooks 
    from meeting APIs (Zoom, Meet, Teams).
    
    Verifies the request body against the signature provided in the 'X-Gaba-Signature' header.
    """
    async def dispatch(self, request: Request, call_next):
        if request.url.path.startswith("/api/v1/webhooks/"):
            if request.method == "OPTIONS":
                return await call_next(request)
            signature = request.headers.get("X-Synapse-Signature")
            if not signature:
                return JSONResponse(
                    status_code=401,
                    content={"error": "Falla de validación de firma: falta el encabezado 'X-Synapse-Signature'."}
                )
            
            # Extract request body bytes
            body = await request.body()
            
            # Compute expected signature
            secret_bytes = settings.WEBHOOK_SECRET.encode("utf-8")
            computed_hmac = hmac.new(secret_bytes, body, hashlib.sha256).hexdigest()
            
            # Constant-time comparison to prevent timing attacks
            if not hmac.compare_digest(signature, computed_hmac):
                return JSONResponse(
                    status_code=403,
                    content={"error": "Falla de validación de firma: discrepancia de firma de payload no autorizada."}
                )
            
            # Reset request body stream so endpoint handlers can read it
            async def receive():
                return {"type": "http.request", "body": body}
            request._receive = receive
            
        return await call_next(request)
