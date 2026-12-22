"""S3-compatible object storage client for MinIO."""

from __future__ import annotations

from typing import TYPE_CHECKING

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

if TYPE_CHECKING:
    from mypy_boto3_s3.client import S3Client as BotoS3Client


class S3StorageClient:
    """Thin wrapper around boto3 S3 client targeting MinIO."""

    def __init__(
        self,
        endpoint_url: str,
        access_key: str,
        secret_key: str,
        region_name: str,
        bucket: str,
    ) -> None:
        """Initialize the S3-compatible client."""
        self.bucket = bucket
        self._client: BotoS3Client = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            region_name=region_name,
            config=Config(signature_version="s3v4"),
        )

    def put_object(self, object_key: str, body: bytes, content_type: str) -> None:
        """Upload a binary object with its content type."""
        self._client.put_object(
            Bucket=self.bucket,
            Key=object_key,
            Body=body,
            ContentType=content_type,
        )

    def delete_object(self, object_key: str) -> None:
        """Delete an object by key."""
        self._client.delete_object(Bucket=self.bucket, Key=object_key)

    def object_exists(self, object_key: str) -> bool:
        """Return True when the object exists in the configured bucket."""
        try:
            self._client.head_object(Bucket=self.bucket, Key=object_key)
        except ClientError:
            return False
        return True
