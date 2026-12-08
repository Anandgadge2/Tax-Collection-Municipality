import { getCloudinaryLoaderUrl, uploadToCloudinary } from "./cloudinary";
import { gcpBucket } from "./gcp-bucket";

export type StorageProvider = "cloudinary" | "gcp";

export function getActiveStorageProvider(): StorageProvider {
  return process.env.STORAGE_PROVIDER === "gcp" ? "gcp" : "cloudinary";
}

export interface UnifiedUploadResponse {
  provider: StorageProvider;
  assetKey: string;
  url: string;
  bytes: number;
  simulated?: boolean;
}

export async function uploadMunicipalAsset(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  overrideProvider?: StorageProvider
): Promise<UnifiedUploadResponse> {
  const provider = overrideProvider ?? getActiveStorageProvider();

  if (provider === "gcp") {
    const key = `municipal-docs/${Date.now()}-${fileName.replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    )}`;
    const res = await gcpBucket.uploadBuffer(fileBuffer, key, mimeType);
    return {
      provider: "gcp",
      assetKey: res.objectKey,
      url: res.loaderUrl,
      bytes: res.bytes,
      simulated: res.simulated,
    };
  }

  const res = await uploadToCloudinary(fileBuffer, fileName, mimeType);
  return {
    provider: "cloudinary",
    assetKey: res.publicId,
    url: res.secureUrl,
    bytes: res.bytes,
    simulated: res.simulated,
  };
}

export function resolveAssetLoaderUrl(
  assetKey: string,
  provider: StorageProvider = getActiveStorageProvider()
): string {
  if (provider === "gcp") {
    return gcpBucket.createV4SignedReadUrl(assetKey);
  }
  return getCloudinaryLoaderUrl(assetKey);
}
