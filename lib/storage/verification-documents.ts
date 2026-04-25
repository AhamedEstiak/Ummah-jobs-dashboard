import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const allowedExtensions = new Set(["pdf", "jpg", "jpeg", "png"]);

const verificationKeyPrefix = "employer-verification";

type PresignedVerificationUpload = {
  uploadUrl: string;
  fileUrl: string;
  objectKey: string;
};

let s3ClientSingleton: S3Client | null = null;

function requireStorageConfig(name: "S3_BUCKET" | "S3_ACCESS_KEY" | "S3_SECRET_KEY"): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required for verification uploads.`);
  }
  return value;
}

function getS3Client(): S3Client {
  if (s3ClientSingleton) return s3ClientSingleton;

  const endpoint = process.env.S3_ENDPOINT?.trim();
  const accessKeyId = requireStorageConfig("S3_ACCESS_KEY");
  const secretAccessKey = requireStorageConfig("S3_SECRET_KEY");
  const region = process.env.S3_REGION?.trim() || "auto";

  s3ClientSingleton = new S3Client({
    region,
    ...(endpoint ? { endpoint } : {}),
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE?.trim() === "true",
    credentials: { accessKeyId, secretAccessKey },
  });

  return s3ClientSingleton;
}

function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export function getVerificationMaxUploadBytes(): number {
  const fromEnv = Number(process.env.VERIFICATION_UPLOAD_MAX_BYTES ?? 10 * 1024 * 1024);
  if (!Number.isFinite(fromEnv) || fromEnv <= 0) return 10 * 1024 * 1024;
  return Math.floor(fromEnv);
}

export function getVerificationUrlAllowlistHosts(): Set<string> {
  const hosts = new Set<string>();
  const csv = process.env.VERIFICATION_ALLOWED_DOCUMENT_HOSTS ?? process.env.S3_PUBLIC_HOST ?? "";
  for (const token of csv.split(",")) {
    const cleaned = token.trim().toLowerCase();
    if (cleaned) hosts.add(cleaned);
  }
  return hosts;
}

export function verifyVerificationFileName(fileName: string): { baseName: string; extension: string } | null {
  const trimmed = fileName.trim();
  if (!trimmed) return null;
  const sanitized = sanitizeFileName(trimmed);
  const dot = sanitized.lastIndexOf(".");
  if (dot < 1 || dot === sanitized.length - 1) return null;
  const extension = sanitized.slice(dot + 1).toLowerCase();
  if (!allowedExtensions.has(extension)) return null;
  const baseName = sanitized.slice(0, dot);
  if (!baseName) return null;
  return { baseName, extension };
}

function buildFileUrl(objectKey: string): string {
  const publicBase = process.env.S3_PUBLIC_BASE_URL?.trim();
  if (publicBase) {
    return `${publicBase.replace(/\/$/, "")}/${objectKey}`;
  }

  const endpoint = process.env.S3_ENDPOINT?.trim();
  const bucket = requireStorageConfig("S3_BUCKET");
  if (!endpoint) {
    return `https://${bucket}.s3.amazonaws.com/${objectKey}`;
  }
  const normalized = endpoint.replace(/\/$/, "");
  return `${normalized}/${bucket}/${objectKey}`;
}

export function isAllowedVerificationDocumentUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const allowedHosts = getVerificationUrlAllowlistHosts();
    if (allowedHosts.size > 0) {
      return allowedHosts.has(parsed.host.toLowerCase());
    }
    const publicBase = process.env.S3_PUBLIC_BASE_URL?.trim();
    if (!publicBase) {
      return process.env.NODE_ENV !== "production";
    }
    const base = new URL(publicBase);
    return base.host.toLowerCase() === parsed.host.toLowerCase();
  } catch {
    return false;
  }
}

export async function createPresignedVerificationUpload(input: {
  userId: string;
  fileName: string;
  contentType: string;
}): Promise<PresignedVerificationUpload> {
  const bucket = requireStorageConfig("S3_BUCKET");
  const parsedName = verifyVerificationFileName(input.fileName);
  if (!parsedName) {
    throw new Error("Unsupported file name or extension.");
  }

  const objectKey = `${verificationKeyPrefix}/${input.userId}/${Date.now()}-${crypto.randomUUID()}.${parsedName.extension}`;
  const expiresIn = Math.min(
    3600,
    Math.max(60, Number(process.env.VERIFICATION_PRESIGN_TTL_SEC ?? 600)),
  );

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: input.contentType,
    Metadata: { purpose: "employer_verification" },
  });

  const uploadUrl = await getSignedUrl(getS3Client(), command, { expiresIn });
  const fileUrl = buildFileUrl(objectKey);

  return {
    uploadUrl,
    fileUrl,
    objectKey,
  };
}
