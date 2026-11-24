"""Base client with centralized error handling for service clients."""

import httpx
from typing import Dict, Any, Optional
from fastapi import HTTPException, Response, status


class BaseClient:
    """Base client providing centralized error handling for service clients."""

    def __init__(self, base_url: str = "", timeout: float = 10.0, service_name: str = "Service"):
        self.base_url = base_url
        self.timeout = timeout
        self.service_name = service_name

    def _make_request(
        self,
        method: str,
        url: str,
        json: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
        cookies: Optional[Dict[str, str]] = None,
        params: Optional[Dict[str, Any]] = None,
        status_4xx_handler: Optional[Dict[int, int]] = None,
        detail_4xx: Optional[Dict[int, str]] = None,
        api_response: Optional[Response] = None,
    ) -> Dict[str, Any]:
        """
        Execute HTTP request with centralized error handling.
        
        Args:
            method: HTTP method (GET, POST, PATCH, etc.)
            url: Full URL for the request
            json: JSON body for the request
            headers: Request headers
            cookies: Request cookies
            params: Query parameters
            status_4xx_handler: Dict mapping response status codes to HTTPException status codes
            detail_4xx: Dict mapping response status codes to custom error details
        
        Returns:
            Parsed JSON response
        """
        try:
            with httpx.Client(timeout=self.timeout) as client:
                upstream_response = client.request(
                    method,
                    url,
                    json=json,
                    headers=headers,
                    cookies=cookies,
                    params=params,
                )

            if api_response is not None:
                for cookie in upstream_response.headers.get_list("set-cookie"):
                    api_response.headers.append("set-cookie", cookie)

            # Handle specific 4xx status codes
            if status_4xx_handler and upstream_response.status_code in status_4xx_handler:
                detail = None
                if detail_4xx and upstream_response.status_code in detail_4xx:
                    detail = detail_4xx[upstream_response.status_code]
                else:
                    try:
                        err_json = upstream_response.json()
                        detail = err_json.get("detail")
                    except Exception:
                        pass
                raise HTTPException(
                    status_code=status_4xx_handler[upstream_response.status_code],
                    detail=detail or f"{self.service_name} error",
                )

            upstream_response.raise_for_status()
            return upstream_response.json()

        except httpx.TimeoutException:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"{self.service_name} timeout",
            )
        except httpx.ConnectError:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"{self.service_name} unavailable",
            )
        except httpx.HTTPStatusError as e:
            detail = None
            if status_4xx_handler and e.response.status_code in status_4xx_handler:
                if detail_4xx and e.response.status_code in detail_4xx:
                    detail = detail_4xx[e.response.status_code]
                else:
                    try:
                        err_json = e.response.json()
                        detail = err_json.get("detail")
                    except Exception:
                        pass
                raise HTTPException(
                    status_code=status_4xx_handler[e.response.status_code],
                    detail=detail or f"{self.service_name} error",
                )
            try:
                err_detail = e.response.json().get("detail")
            except Exception:
                err_detail = None
            raise HTTPException(
                status_code=e.response.status_code if e.response.status_code < 500 else status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=err_detail or f"{self.service_name} error: {e.response.status_code}",
            )
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Failed to process request: {str(e)}",
            )